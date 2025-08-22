import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UseRealtimeSimplifiedOptions {
  onOrderUpdate?: (data: any) => void;
  onNotificationUpdate?: (data: any) => void;
  enableLogging?: boolean;
  autoRetry?: boolean;
  retryDelay?: number;
}

export const useRealtimeSimplified = (options: UseRealtimeSimplifiedOptions = {}) => {
  const {
    onOrderUpdate,
    onNotificationUpdate,
    enableLogging = true,
    autoRetry = true,
    retryDelay = 3000
  } = options;

  const [connectionStatus, setConnectionStatus] = useState<{
    orders: 'disconnected' | 'connecting' | 'connected' | 'error';
    notifications: 'disconnected' | 'connecting' | 'connected' | 'error';
  }>({
    orders: 'disconnected',
    notifications: 'disconnected'
  });

  const [errors, setErrors] = useState<string[]>([]);
  const channelsRef = useRef<RealtimeChannel[]>([]);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const addError = useCallback((error: string) => {
    setErrors(prev => [...prev.slice(-4), error]); // Keep last 5 errors
    if (enableLogging) {
      console.error('❌ Real-time Error:', error);
    }
  }, [enableLogging]);

  const cleanup = useCallback(() => {
    if (enableLogging) {
      console.log('🧹 Cleaning up Real-time channels...');
    }
    
    channelsRef.current.forEach(channel => {
      try {
        supabase.removeChannel(channel);
      } catch (error) {
        console.warn('⚠️ Error removing channel:', error);
      }
    });
    channelsRef.current = [];
    
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
  }, [enableLogging]);

  const createOrdersChannel = useCallback(() => {
    if (enableLogging) {
      console.log('📦 Creating orders channel...');
    }
    
    setConnectionStatus(prev => ({ ...prev, orders: 'connecting' }));
    
    const channel = supabase.channel(`orders_${Date.now()}`);
    
    // Listen to orders table changes
    channel
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders'
      }, (payload) => {
        if (enableLogging) {
          console.log('📦 Orders update:', payload);
        }
        if (onOrderUpdate) {
          onOrderUpdate(payload);
        }
      })
      .subscribe((status) => {
        if (enableLogging) {
          console.log('📡 Orders channel status:', status);
        }
        
        if (status === 'SUBSCRIBED') {
          setConnectionStatus(prev => ({ ...prev, orders: 'connected' }));
          console.log('✅ Orders channel connected successfully');
        } else if (status === 'CHANNEL_ERROR') {
          setConnectionStatus(prev => ({ ...prev, orders: 'error' }));
          addError('خطأ في قناة الطلبات: CHANNEL_ERROR');
          
          if (autoRetry) {
            retryTimeoutRef.current = setTimeout(() => {
              createOrdersChannel();
            }, retryDelay);
          }
        } else if (status === 'TIMED_OUT') {
          setConnectionStatus(prev => ({ ...prev, orders: 'error' }));
          addError('انتهت مهلة الاتصال بقناة الطلبات');
          
          if (autoRetry) {
            retryTimeoutRef.current = setTimeout(() => {
              createOrdersChannel();
            }, retryDelay);
          }
        }
      });
    
    channelsRef.current.push(channel);
  }, [onOrderUpdate, enableLogging, autoRetry, retryDelay, addError]);

  const createNotificationsChannel = useCallback(() => {
    if (enableLogging) {
      console.log('🔔 Creating notifications channel...');
    }
    
    setConnectionStatus(prev => ({ ...prev, notifications: 'connecting' }));
    
    const channel = supabase.channel(`notifications_${Date.now()}`);
    
    // Listen to both notifications tables
    channel
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications'
      }, (payload) => {
        if (enableLogging) {
          console.log('🔔 Notifications update:', payload);
        }
        if (onNotificationUpdate) {
          onNotificationUpdate(payload);
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'admin_notifications'
      }, (payload) => {
        if (enableLogging) {
          console.log('🔔 Admin notifications update:', payload);
        }
        if (onNotificationUpdate) {
          onNotificationUpdate(payload);
        }
      })
      .subscribe((status) => {
        if (enableLogging) {
          console.log('📡 Notifications channel status:', status);
        }
        
        if (status === 'SUBSCRIBED') {
          setConnectionStatus(prev => ({ ...prev, notifications: 'connected' }));
          console.log('✅ Notifications channel connected successfully');
        } else if (status === 'CHANNEL_ERROR') {
          setConnectionStatus(prev => ({ ...prev, notifications: 'error' }));
          addError('خطأ في قناة الإشعارات: CHANNEL_ERROR');
          
          if (autoRetry) {
            retryTimeoutRef.current = setTimeout(() => {
              createNotificationsChannel();
            }, retryDelay);
          }
        } else if (status === 'TIMED_OUT') {
          setConnectionStatus(prev => ({ ...prev, notifications: 'error' }));
          addError('انتهت مهلة الاتصال بقناة الإشعارات');
          
          if (autoRetry) {
            retryTimeoutRef.current = setTimeout(() => {
              createNotificationsChannel();
            }, retryDelay);
          }
        }
      });
    
    channelsRef.current.push(channel);
  }, [onNotificationUpdate, enableLogging, autoRetry, retryDelay, addError]);

  const retryConnections = useCallback(() => {
    cleanup();
    setErrors([]);
    setConnectionStatus({
      orders: 'disconnected',
      notifications: 'disconnected'
    });
    
    setTimeout(() => {
      createOrdersChannel();
      createNotificationsChannel();
    }, 1000);
  }, [cleanup, createOrdersChannel, createNotificationsChannel]);

  const forceReconnect = useCallback(() => {
    if (enableLogging) {
      console.log('🔄 Force reconnecting Real-time channels...');
    }
    retryConnections();
  }, [retryConnections, enableLogging]);

  // Initialize on mount
  useEffect(() => {
    createOrdersChannel();
    createNotificationsChannel();
    
    return cleanup;
  }, [createOrdersChannel, createNotificationsChannel, cleanup]);

  const isConnected = connectionStatus.orders === 'connected' && connectionStatus.notifications === 'connected';
  const hasErrors = connectionStatus.orders === 'error' || connectionStatus.notifications === 'error';
  const isPartiallyConnected = connectionStatus.orders === 'connected' || connectionStatus.notifications === 'connected';

  return {
    connectionStatus,
    isConnected,
    hasErrors,
    isPartiallyConnected,
    errors,
    retryConnections,
    forceReconnect,
    cleanup
  };
};

export default useRealtimeSimplified;
