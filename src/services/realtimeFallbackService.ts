import { supabase } from '@/integrations/supabase/client';

interface FallbackOptions {
  pollInterval: number;
  maxRetries: number;
  onUpdate: (type: 'orders' | 'notifications', data: any) => void;
  onError: (error: string) => void;
}

export class RealtimeFallbackService {
  private ordersPollingInterval: NodeJS.Timeout | null = null;
  private notificationsPollingInterval: NodeJS.Timeout | null = null;
  private lastOrdersCheck: string | null = null;
  private lastNotificationsCheck: string | null = null;
  private isActive = false;
  private retryCount = 0;

  constructor(private options: FallbackOptions) {}

  start(): void {
    if (this.isActive) {
      console.warn('⚠️ Fallback service is already running');
      return;
    }

    console.log('🔄 Starting Real-time fallback service with polling...');
    this.isActive = true;
    this.retryCount = 0;
    
    // Initialize timestamps
    this.lastOrdersCheck = new Date().toISOString();
    this.lastNotificationsCheck = new Date().toISOString();
    
    // Start polling
    this.startOrdersPolling();
    this.startNotificationsPolling();
  }

  stop(): void {
    console.log('🛑 Stopping Real-time fallback service...');
    this.isActive = false;
    
    if (this.ordersPollingInterval) {
      clearInterval(this.ordersPollingInterval);
      this.ordersPollingInterval = null;
    }
    
    if (this.notificationsPollingInterval) {
      clearInterval(this.notificationsPollingInterval);
      this.notificationsPollingInterval = null;
    }
  }

  private startOrdersPolling(): void {
    this.ordersPollingInterval = setInterval(async () => {
      if (!this.isActive) return;

      try {
        const { data: newOrders, error } = await supabase
          .from('orders')
          .select('*')
          .gte('created_at', this.lastOrdersCheck!)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('❌ Error polling orders:', error);
          this.handleError('خطأ في جلب الطلبات الجديدة');
          return;
        }

        if (newOrders && newOrders.length > 0) {
          console.log(`📦 Found ${newOrders.length} new orders via fallback polling`);
          
          newOrders.forEach(order => {
            this.options.onUpdate('orders', {
              type: 'new_order',
              orderId: order.id,
              customer_name: order.customer_name,
              order_code: order.order_code,
              data: order
            });
          });
          
          // Update last check timestamp
          this.lastOrdersCheck = new Date().toISOString();
        }

        // Reset retry count on success
        this.retryCount = 0;

      } catch (error) {
        console.error('❌ Exception in orders polling:', error);
        this.handleError(`خطأ في polling الطلبات: ${error}`);
      }
    }, this.options.pollInterval);
  }

  private startNotificationsPolling(): void {
    this.notificationsPollingInterval = setInterval(async () => {
      if (!this.isActive) return;

      try {
        const { data: newNotifications, error } = await supabase
          .from('notifications')
          .select('*')
          .gte('created_at', this.lastNotificationsCheck!)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('❌ Error polling notifications:', error);
          this.handleError('خطأ في جلب الإشعارات الجديدة');
          return;
        }

        if (newNotifications && newNotifications.length > 0) {
          console.log(`🔔 Found ${newNotifications.length} new notifications via fallback polling`);
          
          newNotifications.forEach(notification => {
            this.options.onUpdate('notifications', {
              recipient_type: notification.recipient_type || 'admin',
              message: notification.message,
              order_id: notification.order_id,
              store_id: notification.recipient_type === 'store' ? notification.recipient_id : undefined,
              notification_type: notification.type,
              data: notification
            });
          });
          
          // Update last check timestamp
          this.lastNotificationsCheck = new Date().toISOString();
        }

        // Reset retry count on success
        this.retryCount = 0;

      } catch (error) {
        console.error('❌ Exception in notifications polling:', error);
        this.handleError(`خطأ في polling الإشعارات: ${error}`);
      }
    }, this.options.pollInterval);
  }

  private handleError(error: string): void {
    this.retryCount++;
    
    if (this.retryCount >= this.options.maxRetries) {
      console.error(`❌ Fallback service exceeded max retries (${this.options.maxRetries}). Stopping...`);
      this.stop();
      this.options.onError(`خدمة البديل تجاوزت الحد الأقصى للمحاولات: ${error}`);
      return;
    }

    console.warn(`⚠️ Fallback service error (${this.retryCount}/${this.options.maxRetries}): ${error}`);
    this.options.onError(`خطأ في الخدمة البديلة (المحاولة ${this.retryCount}): ${error}`);
  }

  isRunning(): boolean {
    return this.isActive;
  }

  getStatus(): {
    isActive: boolean;
    retryCount: number;
    lastOrdersCheck: string | null;
    lastNotificationsCheck: string | null;
  } {
    return {
      isActive: this.isActive,
      retryCount: this.retryCount,
      lastOrdersCheck: this.lastOrdersCheck,
      lastNotificationsCheck: this.lastNotificationsCheck
    };
  }
}

// Factory function for easy usage
export const createRealtimeFallback = (options: FallbackOptions): RealtimeFallbackService => {
  return new RealtimeFallbackService(options);
};

export default RealtimeFallbackService;
