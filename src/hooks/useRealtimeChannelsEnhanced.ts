import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface OrderUpdatePayload {
  orderId: string;
  type: 'new_order' | 'status_change' | 'assignment' | 'store_response';
  storeId?: string;
  status?: string;
  customer_name?: string;
  order_code?: string;
  data?: any;
}

interface NotificationUpdatePayload {
  recipient_type: 'admin' | 'store' | 'customer';
  message: string;
  order_id?: string;
  store_id?: string;
  notification_type?: string;
  data?: any;
}

interface UseRealtimeChannelsOptions {
  onOrderUpdate?: (payload: OrderUpdatePayload) => void;
  onNotificationUpdate?: (payload: NotificationUpdatePayload) => void;
  enableLogging?: boolean;
  maxRetries?: number;
  retryDelay?: number;
}

interface ChannelStatus {
  orders: 'disconnected' | 'connecting' | 'connected' | 'error' | 'retrying';
  notifications: 'disconnected' | 'connecting' | 'connected' | 'error' | 'retrying';
}

export const useRealtimeChannelsEnhanced = (options: UseRealtimeChannelsOptions = {}) => {
  const { 
    onOrderUpdate, 
    onNotificationUpdate, 
    enableLogging = true,
    maxRetries = 3,
    retryDelay = 2000
  } = options;
  
  const ordersChannelRef = useRef<RealtimeChannel | null>(null);
  const notificationsChannelRef = useRef<RealtimeChannel | null>(null);
  const retryAttemptsRef = useRef<{ orders: number; notifications: number }>({ orders: 0, notifications: 0 });
  const retryTimeoutsRef = useRef<{ orders?: NodeJS.Timeout; notifications?: NodeJS.Timeout }>({});
  
  const [channelStatus, setChannelStatus] = useState<ChannelStatus>({
    orders: 'disconnected',
    notifications: 'disconnected'
  });

  const updateStatus = useCallback((channel: 'orders' | 'notifications', status: ChannelStatus['orders']) => {
    setChannelStatus(prev => ({ ...prev, [channel]: status }));
  }, []);

  const setupOrdersListeners = useCallback((channel: RealtimeChannel) => {
    // Broadcast events
    channel.on('broadcast', { event: 'order_update' }, (payload) => {
      if (enableLogging) {
        console.log('📦 تحديث طلب من orders_channel:', payload);
      }
      if (onOrderUpdate) {
        onOrderUpdate(payload as OrderUpdatePayload);
      }
    });

    // Database changes - INSERT
    channel.on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'orders'
    }, (payload) => {
      if (enableLogging) {
        console.log('📥 طلب جديد تم إنشاؤه:', payload.new);
      }
      
      const newOrder = payload.new as any;
      if (onOrderUpdate) {
        onOrderUpdate({
          orderId: newOrder.id,
          type: 'new_order',
          customer_name: newOrder.customer_name,
          order_code: newOrder.order_code,
          data: newOrder
        });
      }
    });

    // Database changes - UPDATE
    channel.on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'orders'
    }, (payload) => {
      if (enableLogging) {
        console.log('🔄 تحديث طلب:', payload.new);
      }
      
      const newOrder = payload.new as any;
      const oldOrder = payload.old as any;
      
      if (onOrderUpdate) {
        let updateType: OrderUpdatePayload['type'] = 'status_change';
        
        if (newOrder.assigned_store_id !== oldOrder.assigned_store_id) {
          updateType = 'assignment';
        } else if (newOrder.store_response_status !== oldOrder.store_response_status) {
          updateType = 'store_response';
        }
        
        onOrderUpdate({
          orderId: newOrder.id,
          type: updateType,
          storeId: newOrder.assigned_store_id,
          status: newOrder.order_status,
          customer_name: newOrder.customer_name,
          order_code: newOrder.order_code,
          data: newOrder
        });
      }
    });
  }, [onOrderUpdate, enableLogging]);

  const setupNotificationsListeners = useCallback((channel: RealtimeChannel) => {
    // Broadcast events
    channel.on('broadcast', { event: 'notification_update' }, (payload) => {
      if (enableLogging) {
        console.log('🔔 إشعار جديد من notifications_channel:', payload);
      }
      if (onNotificationUpdate) {
        onNotificationUpdate(payload as NotificationUpdatePayload);
      }
    });

    // Database changes - INSERT
    channel.on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'notifications'
    }, (payload) => {
      if (enableLogging) {
        console.log('🔔 إشعار جديد:', payload.new);
      }
      
      const newNotification = payload.new as any;
      if (onNotificationUpdate) {
        onNotificationUpdate({
          recipient_type: newNotification.recipient_type || 'admin',
          message: newNotification.message,
          order_id: newNotification.order_id,
          store_id: newNotification.recipient_type === 'store' ? newNotification.recipient_id : undefined,
          notification_type: newNotification.type,
          data: newNotification
        });
      }
    });

    // Database changes - UPDATE
    channel.on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'notifications'
    }, (payload) => {
      if (enableLogging) {
        console.log('🔄 تحديث إشعار:', payload.new);
      }
      
      const updatedNotification = payload.new as any;
      if (onNotificationUpdate) {
        onNotificationUpdate({
          recipient_type: updatedNotification.recipient_type || 'admin',
          message: updatedNotification.message,
          order_id: updatedNotification.order_id,
          store_id: updatedNotification.recipient_type === 'store' ? updatedNotification.recipient_id : undefined,
          notification_type: 'update',
          data: updatedNotification
        });
      }
    });
  }, [onNotificationUpdate, enableLogging]);

  const createOrdersChannel = useCallback(() => {
    if (ordersChannelRef.current) {
      supabase.removeChannel(ordersChannelRef.current);
    }

    updateStatus('orders', 'connecting');
    const channelName = `orders_channel_${Date.now()}`;
    ordersChannelRef.current = supabase.channel(channelName);
    
    setupOrdersListeners(ordersChannelRef.current);

    ordersChannelRef.current.subscribe((status) => {
      if (enableLogging) {
        console.log(`📡 ${channelName} status:`, status);
      }

      if (status === 'SUBSCRIBED') {
        console.log(`✅ Successfully subscribed to ${channelName}`);
        updateStatus('orders', 'connected');
        retryAttemptsRef.current.orders = 0; // Reset retry counter
      } else if (status === 'CHANNEL_ERROR') {
        console.error(`❌ خطأ في Real-time: CHANNEL_ERROR في ${channelName}`);
        updateStatus('orders', 'error');
        
        // Clear any existing retry timeout
        if (retryTimeoutsRef.current.orders) {
          clearTimeout(retryTimeoutsRef.current.orders);
        }

        // Retry if within limits
        if (retryAttemptsRef.current.orders < maxRetries) {
          retryAttemptsRef.current.orders++;
          updateStatus('orders', 'retrying');
          
          const delay = retryDelay * retryAttemptsRef.current.orders;
          console.log(`🔄 محاولة ${retryAttemptsRef.current.orders}/${maxRetries} لإعادة الاتصال بـ orders_channel بعد ${delay}ms`);
          
          retryTimeoutsRef.current.orders = setTimeout(() => {
            createOrdersChannel();
          }, delay);
        } else {
          console.error(`❌ فشل في الاتصال بـ orders_channel بعد ${maxRetries} محاولات`);
          updateStatus('orders', 'error');
        }
      } else if (status === 'TIMED_OUT') {
        console.warn(`⏰ انتهت مهلة الاتصال في ${channelName}`);
        updateStatus('orders', 'retrying');
        
        // Retry subscription
        setTimeout(() => {
          if (ordersChannelRef.current) {
            ordersChannelRef.current.subscribe();
          }
        }, 2000);
      }
    });
  }, [setupOrdersListeners, updateStatus, enableLogging, maxRetries, retryDelay]);

  const createNotificationsChannel = useCallback(() => {
    if (notificationsChannelRef.current) {
      supabase.removeChannel(notificationsChannelRef.current);
    }

    updateStatus('notifications', 'connecting');
    const channelName = `notifications_channel_${Date.now()}`;
    notificationsChannelRef.current = supabase.channel(channelName);
    
    setupNotificationsListeners(notificationsChannelRef.current);

    notificationsChannelRef.current.subscribe((status) => {
      if (enableLogging) {
        console.log(`📡 ${channelName} status:`, status);
      }

      if (status === 'SUBSCRIBED') {
        console.log(`✅ Successfully subscribed to ${channelName}`);
        updateStatus('notifications', 'connected');
        retryAttemptsRef.current.notifications = 0; // Reset retry counter
      } else if (status === 'CHANNEL_ERROR') {
        console.error(`❌ خطأ في Real-time: CHANNEL_ERROR في ${channelName}`);
        updateStatus('notifications', 'error');
        
        // Clear any existing retry timeout
        if (retryTimeoutsRef.current.notifications) {
          clearTimeout(retryTimeoutsRef.current.notifications);
        }

        // Retry if within limits
        if (retryAttemptsRef.current.notifications < maxRetries) {
          retryAttemptsRef.current.notifications++;
          updateStatus('notifications', 'retrying');
          
          const delay = retryDelay * retryAttemptsRef.current.notifications;
          console.log(`🔄 محاولة ${retryAttemptsRef.current.notifications}/${maxRetries} لإعادة الاتصال بـ notifications_channel بعد ${delay}ms`);
          
          retryTimeoutsRef.current.notifications = setTimeout(() => {
            createNotificationsChannel();
          }, delay);
        } else {
          console.error(`❌ فشل في الاتصال بـ notifications_channel بعد ${maxRetries} محاولات`);
          updateStatus('notifications', 'error');
        }
      } else if (status === 'TIMED_OUT') {
        console.warn(`⏰ انتهت مهلة الاتصال في ${channelName}`);
        updateStatus('notifications', 'retrying');
        
        // Retry subscription
        setTimeout(() => {
          if (notificationsChannelRef.current) {
            notificationsChannelRef.current.subscribe();
          }
        }, 2000);
      }
    });
  }, [setupNotificationsListeners, updateStatus, enableLogging, maxRetries, retryDelay]);

  // Manual retry functions
  const retryOrdersConnection = useCallback(() => {
    retryAttemptsRef.current.orders = 0;
    createOrdersChannel();
  }, [createOrdersChannel]);

  const retryNotificationsConnection = useCallback(() => {
    retryAttemptsRef.current.notifications = 0;
    createNotificationsChannel();
  }, [createNotificationsChannel]);

  const retryAllConnections = useCallback(() => {
    retryOrdersConnection();
    retryNotificationsConnection();
  }, [retryOrdersConnection, retryNotificationsConnection]);

  useEffect(() => {
    if (enableLogging) {
      console.log('🔄 Setting up Enhanced Realtime channels with error recovery');
    }

    // Create channels
    createOrdersChannel();
    createNotificationsChannel();

    // Cleanup function
    return () => {
      if (enableLogging) {
        console.log('🧹 Cleaning up Enhanced Realtime channels...');
      }
      
      // Clear timeouts
      if (retryTimeoutsRef.current.orders) {
        clearTimeout(retryTimeoutsRef.current.orders);
      }
      if (retryTimeoutsRef.current.notifications) {
        clearTimeout(retryTimeoutsRef.current.notifications);
      }
      
      // Remove channels
      if (ordersChannelRef.current) {
        supabase.removeChannel(ordersChannelRef.current);
        ordersChannelRef.current = null;
      }
      
      if (notificationsChannelRef.current) {
        supabase.removeChannel(notificationsChannelRef.current);
        notificationsChannelRef.current = null;
      }
    };
  }, [createOrdersChannel, createNotificationsChannel, enableLogging]);

  // Send functions
  const sendOrderUpdate = useCallback((payload: OrderUpdatePayload) => {
    if (ordersChannelRef.current && channelStatus.orders === 'connected') {
      ordersChannelRef.current.send({
        type: 'broadcast',
        event: 'order_update',
        payload
      });
    } else {
      console.warn('⚠️ Cannot send order update: orders channel not connected');
    }
  }, [channelStatus.orders]);

  const sendNotificationUpdate = useCallback((payload: NotificationUpdatePayload) => {
    if (notificationsChannelRef.current && channelStatus.notifications === 'connected') {
      notificationsChannelRef.current.send({
        type: 'broadcast',
        event: 'notification_update',
        payload
      });
    } else {
      console.warn('⚠️ Cannot send notification update: notifications channel not connected');
    }
  }, [channelStatus.notifications]);

  return {
    sendOrderUpdate,
    sendNotificationUpdate,
    channelStatus,
    isConnected: channelStatus.orders === 'connected' && channelStatus.notifications === 'connected',
    isPartiallyConnected: channelStatus.orders === 'connected' || channelStatus.notifications === 'connected',
    hasErrors: channelStatus.orders === 'error' || channelStatus.notifications === 'error',
    retryOrdersConnection,
    retryNotificationsConnection,
    retryAllConnections,
    retryAttempts: retryAttemptsRef.current
  };
};

export default useRealtimeChannelsEnhanced;
