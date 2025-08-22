import { supabase } from '@/integrations/supabase/client';
import { storeNotificationService } from '@/services/storeNotificationService';
import { centralNotificationManager } from '@/services/centralNotificationManager';

/**
 * إصلاح شامل لنظام إشعارات تعيين الطلبات
 * يضمن وصول الإشعارات للمتاجر عند تعيين الطلبات
 */

interface OrderAssignmentNotificationData {
  orderId: string;
  orderCode: string;
  storeId: string;
  storeName: string;
  customerName: string;
  assignedBy: string;
}

export const sendOrderAssignmentNotification = async (data: OrderAssignmentNotificationData): Promise<boolean> => {
  try {
    console.log('📨 Sending order assignment notification:', data);

    // 1. إرسال إشعار عبر المدير المركزي
    const centralResult = await centralNotificationManager.notifyStore(
      data.storeId,
      '🆕 طلب جديد مُعيَّن لمتجركم',
      `تم تعيين طلب جديد رقم ${data.orderCode} من العميل ${data.customerName} لمتجركم. يرجى المراجعة والرد سريعاً.`,
      data.orderId
    );

    console.log('✅ Central notification result:', centralResult);

    // 2. إرسال إشعار عبر خدمة المتاجر
    const storeResult = await storeNotificationService.notifyNewOrder(
      data.storeId,
      data.orderCode,
      data.customerName,
      data.orderId
    );

    console.log('✅ Store notification result:', storeResult);

    // 3. إرسال إشعار مباشر عبر قاعدة البيانات
    const directResult = await sendDirectNotification({
      recipient_type: 'store',
      recipient_id: data.storeId,
      title: 'طلب جديد مُعيَّن',
      message: `تم تعيين طلب رقم ${data.orderCode} ��ن ${data.customerName} لمتجركم.`,
      order_id: data.orderId,
    });

    console.log('✅ Direct notification result:', directResult);

    return centralResult || storeResult || directResult;

  } catch (error) {
    console.error('❌ Error sending order assignment notification:', error);
    return false;
  }
};

export const sendDirectNotification = async (notificationData: {
  recipient_type: 'store' | 'admin' | 'customer';
  recipient_id: string;
  title: string;
  message: string;
  order_id?: string;
}): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert({
        recipient_type: notificationData.recipient_type,
        recipient_id: notificationData.recipient_id,
        title: notificationData.title,
        message: notificationData.message,
        order_id: notificationData.order_id,
        read: false,
        sent: true,
        created_at: new Date().toISOString()
      });

    if (error) {
      console.error('❌ Error inserting direct notification:', error);
      return false;
    }

    console.log('✅ Direct notification sent successfully');
    return true;
  } catch (error) {
    console.error('❌ Exception in sendDirectNotification:', error);
    return false;
  }
};

export const testStoreNotification = async (storeId: string): Promise<boolean> => {
  try {
    const testData = {
      orderId: 'test-' + Date.now(),
      orderCode: 'TEST-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      storeId,
      storeName: 'متجر اختبار',
      customerName: 'عميل اختبار',
      assignedBy: 'admin'
    };

    console.log('🧪 Sending test notification to store:', storeId);
    const result = await sendOrderAssignmentNotification(testData);
    
    if (result) {
      console.log('✅ Test notification sent successfully');
    } else {
      console.log('❌ Test notification failed');
    }

    return result;
  } catch (error) {
    console.error('❌ Error in test notification:', error);
    return false;
  }
};

export const verifyNotificationSystem = async (): Promise<{
  databaseAccess: boolean;
  realTimeActive: boolean;
  storeServiceActive: boolean;
  centralManagerActive: boolean;
  errors: string[];
}> => {
  const result = {
    databaseAccess: false,
    realTimeActive: false,
    storeServiceActive: false,
    centralManagerActive: false,
    errors: [] as string[]
  };

  try {
    // فحص الوصول لقاعدة البيانات
    const { error: dbError } = await supabase
      .from('notifications')
      .select('id')
      .limit(1);

    if (dbError) {
      result.errors.push(`Database access error: ${dbError.message}`);
    } else {
      result.databaseAccess = true;
    }

    // فحص خدمة المتاجر
    try {
      // محاولة إرسال إشعار تجريبي للتحقق من عمل الخدمة
      const testResult = await storeNotificationService.sendSystemNotification(
        'test-store-id',
        'فحص النظام',
        'هذا إشعار تجريبي للتحقق من عمل النظام'
      );
      result.storeServiceActive = true;
    } catch (error) {
      result.errors.push(`Store service error: ${error}`);
    }

    // فحص المدير المركزي
    try {
      await centralNotificationManager.notifyStore(
        'test-store-id',
        'فحص المدير المركزي',
        'هذا إشعار تجريبي',
        'test-order-id'
      );
      result.centralManagerActive = true;
    } catch (error) {
      result.errors.push(`Central manager error: ${error}`);
    }

    // فحص Real-time (بسيط)
    try {
      const channel = supabase.channel('test-channel');
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          result.realTimeActive = true;
        }
      });
      setTimeout(() => {
        supabase.removeChannel(channel);
      }, 1000);
    } catch (error) {
      result.errors.push(`Real-time error: ${error}`);
    }

  } catch (error) {
    result.errors.push(`General verification error: ${error}`);
  }

  return result;
};

export default {
  sendOrderAssignmentNotification,
  sendDirectNotification,
  testStoreNotification,
  verifyNotificationSystem
};
