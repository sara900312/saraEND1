import { supabase } from '@/integrations/supabase/client';
import { storeNotificationService, handleOrderAssignmentNotification } from '@/services/storeNotificationService';
import { centralNotificationManager } from '@/services/centralNotificationManager';

// متغيرات لمنع تكرار التشغيل
let isInitialized = false;
let reminderIntervalId: NodeJS.Timeout | null = null;
let ordersChannel: any = null;
let orderDivisionsChannel: any = null;

// تتبع التذكيرات المرسلة لكل طلب
const orderReminderCache = new Map<string, { count: number; lastSent: Date }>();
const MAX_REMINDERS = 2; // الحد الأقصى: تذكيرين فقط
const REMINDER_COOLDOWN = 5 * 60 * 1000; // 5 دقائق بين كل تذكير

// دالة لمراقبة الطلبات الجديدة وإرسال ��شعارات تلقائية
export const initializeOrderNotificationTriggers = () => {
  // منع التكرار
  if (isInitialized) {
    console.log('ℹ️ Order notification triggers already initialized, skipping...');
    return () => {};
  }
  console.log('🔔 Initializing order notification triggers...');
  isInitialized = true;

  // م���اقبة إدراج طلبات جديدة
  ordersChannel = supabase
    .channel('orders-notifications')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'orders'
      },
      async (payload) => {
        console.log('📦 New order detected:', payload.new);
        
        const order = payload.new as any;
        
        // إرسال إشعار للمتج�� إذا كان الطلب مُعيَّن
        if (order.assigned_store_id && order.customer_name) {
          await handleOrderAssignmentNotification(
            order.id,
            order.order_code || order.id.slice(0, 8),
            order.assigned_store_id,
            order.customer_name
          );
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders'
      },
      async (payload) => {
        console.log('���� Order updated:', payload);
        
        const oldOrder = payload.old as any;
        const newOrder = payload.new as any;
        
        // إرسال إشعار عند تعيين طلب لمتجر لأول مرة
        if (!oldOrder.assigned_store_id && newOrder.assigned_store_id) {
          console.log('🏪 Order assigned to store, sending notification...');

          // استخدام المدير المركزي مباشرة مع key فريد لمنع التكرار
          await centralNotificationManager.notifyStore(
            newOrder.assigned_store_id,
            'طلب جديد وصل!',
            `وصل طلب جديد رقم ${newOrder.order_code || newOrder.id.slice(0, 8)} من العميل ${newOrder.customer_name || 'عميل'}. يرجى المراجعة والرد سريعاً.`,
            newOrder.id
          );
        }
        
        // إرسال إشعار عند تغيير حالة الطلب من قبل الإدارة
        if (oldOrder.order_status !== newOrder.order_status && newOrder.assigned_store_id) {
          let notificationMessage = '';
          let notificationTitle = '';
          
          switch (newOrder.order_status) {
            case 'urgent':
              notificationTitle = 'طلب عاجل!';
              notificationMessage = `تم تحديد الطلب رقم ${newOrder.order_code} كطلب عاجل. يرجى المعالجة فوراً!`;
              break;
            case 'cancelled':
              notificationTitle = 'تم إلغاء الطلب';
              notificationMessage = `تم إلغاء الطلب رقم ${newOrder.order_code} من قبل الإدارة.`;
              break;
            default:
              // لا نرسل إشعارات للحالات الأخرى
              return;
          }
          
          if (notificationMessage) {
            await storeNotificationService.sendSystemNotification(
              newOrder.assigned_store_id,
              notificationTitle,
              notificationMessage
            );
          }
        }
      }
    )
    .subscribe();

  // مراقبة إنشاء order_divisions جديدة (للطلبات الموحدة)
  orderDivisionsChannel = supabase
    .channel('order-divisions-notifications')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'order_divisions'
      },
      async (payload) => {
        console.log('📦 New order division detected:', payload.new);
        
        const division = payload.new as any;
        
        if (division.store_id && division.order_id) {
          try {
            // الحصول على تفاصيل الطلب الأصلي
            const { data: order, error } = await supabase
              .from('orders')
              .select('order_code, customer_name')
              .eq('id', division.order_id)
              .single();

            if (!error && order) {
              await storeNotificationService.notifyNewOrder(
                division.store_id,
                order.order_code || 'طلب موحد',
                order.customer_name || 'عميل',
                division.order_id
              );
            }
          } catch (error) {
            console.error('❌ Error sending order division notification:', error);
          }
        }
      }
    )
    .subscribe();

  console.log('✅ Order notification triggers initialized');

  return () => {
    console.log('🧹 Cleaning up order notification triggers...');
    isInitialized = false;

    if (ordersChannel) {
      supabase.removeChannel(ordersChannel);
      ordersChannel = null;
    }

    if (orderDivisionsChannel) {
      supabase.removeChannel(orderDivisionsChannel);
      orderDivisionsChannel = null;
    }

    console.log('✅ Order notification triggers cleaned up');
  };
};

// دالة لإرسال إشعارات تذكي�� دورية للطلبات المعلقة
export const startPeriodicReminders = () => {
  // منع تكرار تشغيل النظام
  if (reminderIntervalId !== null) {
    console.log('ℹ️ Periodic reminder system already running, skipping...');
    return () => {};
  }

  console.log('⏰ Starting periodic reminder system...');
  
  const sendReminders = async () => {
    try {
      console.log('🔍 Checking for orders needing reminders...');

      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

      // البحث عن الطلبات التي لم يتم الرد عليها لأكثر من 5 دقائق
      const { data: orders, error } = await supabase
        .from('orders')
        .select('id, order_code, assigned_store_id, created_at')
        .eq('order_status', 'assigned')
        .is('store_response_status', null)
        .lt('created_at', fiveMinutesAgo.toISOString());

      if (error) {
        console.error('❌ Error fetching orders for reminders:', error);
        return;
      }

      if (orders && orders.length > 0) {
        console.log(`📋 Found ${orders.length} orders to check for reminders`);

        let sentReminders = 0;

        for (const order of orders) {
          if (!order.assigned_store_id) continue;

          const orderId = order.id;
          const cacheEntry = orderReminderCache.get(orderId);

          // فحص إذا وصل الطلب للحد الأقصى من التذكيرات
          if (cacheEntry && cacheEntry.count >= MAX_REMINDERS) {
            console.log(`⏹️ Order ${order.order_code || orderId.slice(0, 8)} has reached max reminders (${MAX_REMINDERS})`);
            continue;
          }

          // فحص إذا مر وقت كافي منذ آخر تذكير
          const timeSinceLastReminder = cacheEntry ? now.getTime() - cacheEntry.lastSent.getTime() : Infinity;
          if (cacheEntry && timeSinceLastReminder < REMINDER_COOLDOWN) {
            const remainingTime = Math.ceil((REMINDER_COOLDOWN - timeSinceLastReminder) / 60000);
            console.log(`⏳ Order ${order.order_code || orderId.slice(0, 8)} needs ${remainingTime} more minutes before next reminder`);
            continue;
          }

          // تحديد نوع التذكير (الأول أم الثاني)
          const reminderCount = cacheEntry ? cacheEntry.count + 1 : 1;
          const reminderType = reminderCount === 1 ? 'التذكير الأول' : 'التذكير الثاني والأخير';

          console.log(`📨 Sending ${reminderType} for order ${order.order_code || orderId.slice(0, 8)}`);

          // إرسال التذكير مع تمرير رقم التذكير
          const reminderSent = await storeNotificationService.sendOrderReminder(
            order.assigned_store_id,
            order.order_code || order.id.slice(0, 8),
            order.id,
            reminderCount
          );

          if (reminderSent) {
            // تحديث cache التذكيرات
            orderReminderCache.set(orderId, {
              count: reminderCount,
              lastSent: now
            });

            sentReminders++;

            if (reminderCount >= MAX_REMINDERS) {
              console.log(`✅ Order ${order.order_code || orderId.slice(0, 8)} has received all ${MAX_REMINDERS} reminders`);
            }
          }
        }

        console.log(`📤 Sent ${sentReminders} reminders this cycle`);
      } else {
        console.log('✅ No orders need reminders at this time');
      }

      // تنظيف cache من الطلبات القديمة
      cleanupReminderCache();

    } catch (error) {
      console.error('❌ Error in periodic reminder system:', error);
    }
  };

  // تشغيل التذ��يرات كل 5 دقائق
  reminderIntervalId = setInterval(sendReminders, 5 * 60 * 1000);

  // تشغيل فوري عند البدء
  sendReminders();

  console.log('✅ Periodic reminder system started');

  return () => {
    console.log('🧹 Stopping periodic reminder system...');
    if (reminderIntervalId) {
      clearInterval(reminderIntervalId);
      reminderIntervalId = null;
    }
    console.log('✅ Periodic reminder system stopped');
  };
};

// دالة لتنظيف cache التذكيرات من الطلبات القديمة أو المكتملة
const cleanupReminderCache = async () => {
  try {
    const cacheKeys = Array.from(orderReminderCache.keys());
    if (cacheKeys.length === 0) return;

    console.log(`🧹 Cleaning reminder cache (${cacheKeys.length} entries)...`);

    // فحص حالة الطلبات في قاعدة البيانات
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, order_status, store_response_status')
      .in('id', cacheKeys);

    if (error) {
      console.warn('⚠️ Could not cleanup reminder cache:', error.message);
      return;
    }

    let cleanedCount = 0;

    for (const [orderId, cacheEntry] of orderReminderCache.entries()) {
      const order = orders?.find(o => o.id === orderId);

      // إزالة من cache إذا:
      // 1. الطلب لم يعد موجود في قاعدة البيا��ات
      // 2. الطلب لم يعد في حالة assigned
      // 3. المتجر رد على الطلب
      // 4. مر أكثر من ساعة على آخر تذكير
      const shouldRemove = !order ||
                          order.order_status !== 'assigned' ||
                          order.store_response_status !== null ||
                          (Date.now() - cacheEntry.lastSent.getTime()) > 60 * 60 * 1000; // ساعة واحدة

      if (shouldRemove) {
        orderReminderCache.delete(orderId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      console.log(`🧹 Cleaned ${cleanedCount} entries from reminder cache`);
    }
  } catch (error) {
    console.warn('⚠️ Error cleaning reminder cache:', error);
  }
};

// دالة لتنظيف جميع أنظمة الإشعارات
export const cleanupNotificationSystems = () => {
  console.log('🧹 Cleaning up all notification systems...');

  // تنظيف triggers
  isInitialized = false;

  if (ordersChannel) {
    supabase.removeChannel(ordersChannel);
    ordersChannel = null;
  }

  if (orderDivisionsChannel) {
    supabase.removeChannel(orderDivisionsChannel);
    orderDivisionsChannel = null;
  }

  // تنظيف reminder system
  if (reminderIntervalId) {
    clearInterval(reminderIntervalId);
    reminderIntervalId = null;
  }

  // تنظيف cache التذكيرات
  orderReminderCache.clear();

  console.log('✅ All notification systems cleaned up');
};

// دالة مساعدة لإرسال إشعار اختبار لجميع المتاجر
export const sendTestBroadcast = async () => {
  const currentTime = new Date().toLocaleTimeString('ar');
  
  return await storeNotificationService.sendBroadcastNotification(
    'رسالة تجريبية',
    `هذه رسالة تجريبية تم إرسالها لجميع المتاجر في الساعة ${currentTime}`,
    'general'
  );
};

// دالة للحصول على إحصائيات التذكيرات
export const getReminderStats = () => {
  const stats = {
    totalOrdersTracked: orderReminderCache.size,
    ordersByReminderCount: {
      1: 0, // طلبات تم إرسال تذكير واحد لها
      2: 0  // طلبات تم إرسال تذكيرين لها
    },
    ordersAtMaxReminders: 0
  };

  for (const [orderId, entry] of orderReminderCache.entries()) {
    if (entry.count === 1) {
      stats.ordersByReminderCount[1]++;
    } else if (entry.count === 2) {
      stats.ordersByReminderCount[2]++;
      stats.ordersAtMaxReminders++;
    }
  }

  return stats;
};

// دالة لإعادة تعيين التذكيرات لطلب معين (لحالات الطوارئ)
export const resetOrderReminders = (orderId: string) => {
  const wasTracked = orderReminderCache.has(orderId);
  orderReminderCache.delete(orderId);

  console.log(`🔄 Reset reminders for order ${orderId} (was tracked: ${wasTracked})`);
  return wasTracked;
};

// دالة للحصول على معلومات التذكيرات لطلب معين
export const getOrderReminderInfo = (orderId: string) => {
  const cacheEntry = orderReminderCache.get(orderId);

  if (!cacheEntry) {
    return { hasReminders: false, count: 0, lastSent: null, canSendNext: true };
  }

  const now = new Date();
  const timeSinceLastReminder = now.getTime() - cacheEntry.lastSent.getTime();
  const canSendNext = cacheEntry.count < MAX_REMINDERS && timeSinceLastReminder >= REMINDER_COOLDOWN;

  return {
    hasReminders: true,
    count: cacheEntry.count,
    lastSent: cacheEntry.lastSent,
    canSendNext,
    nextReminderIn: canSendNext ? 0 : Math.ceil((REMINDER_COOLDOWN - timeSinceLastReminder) / 60000),
    maxReached: cacheEntry.count >= MAX_REMINDERS
  };
};

// دالة لإرسال تذكير فوري لطلب معين (تجاوز النظام العادي)
export const sendImmediateReminder = async (orderId: string, reason: string = 'manual') => {
  try {
    console.log(`⚡ Sending immediate reminder for order ${orderId} (reason: ${reason})`);

    const { data: order, error } = await supabase
      .from('orders')
      .select('id, order_code, assigned_store_id, order_status, store_response_status')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      console.error(`❌ Order ${orderId} not found:`, error?.message);
      return false;
    }

    if (order.order_status !== 'assigned' || order.store_response_status !== null) {
      console.log(`⚠️ Order ${orderId} is not eligible for reminders (status: ${order.order_status}, response: ${order.store_response_status})`);
      return false;
    }

    if (!order.assigned_store_id) {
      console.log(`⚠️ Order ${orderId} has no assigned store`);
      return false;
    }

    const cacheEntry = orderReminderCache.get(orderId);
    if (cacheEntry && cacheEntry.count >= MAX_REMINDERS) {
      console.log(`⚠️ Order ${orderId} has already received maximum reminders (${MAX_REMINDERS})`);
      return false;
    }

    const newCount = cacheEntry ? cacheEntry.count + 1 : 1;
    const reminderSent = await storeNotificationService.sendOrderReminder(
      order.assigned_store_id,
      order.order_code || order.id.slice(0, 8),
      order.id,
      newCount
    );

    if (reminderSent) {
      orderReminderCache.set(orderId, {
        count: newCount,
        lastSent: new Date()
      });

      console.log(`✅ Immediate reminder sent for order ${orderId} (count: ${newCount}/${MAX_REMINDERS})`);
      return true;
    }

    return false;
  } catch (error) {
    console.error(`❌ Error sending immediate reminder for order ${orderId}:`, error);
    return false;
  }
};

// دالة للحصول على إحصائيات الإشعارات لجميع المتاجر
export const getGlobalNotificationStats = async () => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('recipient_id, read, created_at')
      .eq('recipient_type', 'store');

    if (error || !data) {
      return { totalStores: 0, totalNotifications: 0, unreadNotifications: 0, storeStats: {}, reminderStats: getReminderStats() };
    }

    const storeStats: Record<string, { total: number; unread: number }> = {};

    data.forEach(notification => {
      const storeId = notification.recipient_id;
      if (!storeStats[storeId]) {
        storeStats[storeId] = { total: 0, unread: 0 };
      }
      storeStats[storeId].total++;
      if (!notification.read) {
        storeStats[storeId].unread++;
      }
    });

    return {
      totalStores: Object.keys(storeStats).length,
      totalNotifications: data.length,
      unreadNotifications: data.filter(n => !n.read).length,
      storeStats,
      reminderStats: getReminderStats()
    };
  } catch (error) {
    console.error('❌ Error getting global notification stats:', error);
    return { totalStores: 0, totalNotifications: 0, unreadNotifications: 0, storeStats: {}, reminderStats: getReminderStats() };
  }
};
