import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Bell, CheckCircle, AlertCircle, Clock, Trash2, Eye } from 'lucide-react';
import { StoreNotificationBell } from '@/components/ui/store-notification-bell';
import { supabase } from '@/integrations/supabase/client';

const NotificationRefreshTest = () => {
  const [testStoreId] = useState('test-store-123');
  const [refreshCount, setRefreshCount] = useState(0);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sessionId] = useState(Date.now().toString());

  // إضافة log لتتبع الأحداث
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString('ar');
    setTestResults(prev => [`[${timestamp}] ${message}`, ...prev].slice(0, 30));
  };

  // محاكاة refresh الصفحة
  const simulateRefresh = () => {
    addLog('🔄 محاكاة refresh الصفحة...');
    
    // إعادة تحميل الصفحة فعلياً لاختبار الحل
    window.location.reload();
  };

  // إرسال إشعار اختبار
  const sendTestNotification = async () => {
    try {
      addLog('📤 محاولة إرسال إشعار اختبار...');
      
      const testNotification = {
        recipient_id: testStoreId,
        recipient_type: 'store',
        title: 'إشعار اختبار جديد',
        message: `إشعار اختبار جديد تم إرساله في ${new Date().toLocaleTimeString('ar')} - Session: ${sessionId}`,
        type: 'order_assigned',
        order_id: `test-order-${Date.now()}`,
        read: false,
        sent: false
      };

      const { data, error } = await supabase
        .from('notifications')
        .insert(testNotification)
        .select()
        .single();

      if (error) {
        addLog(`❌ خطأ في إرسال الإشعار: ${error.message}`);
      } else {
        addLog(`✅ تم إرسال إشعار اختبار جديد: ${data.id}`);
      }
    } catch (error) {
      addLog(`❌ خطأ غير متوقع: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  // إرسال إشعار قديم (قبل تحميل الصفحة)
  const sendOldTestNotification = async () => {
    try {
      addLog('📤 إرسال إشعار قديم (يجب أن لا يظهر browser notification)...');
      
      // إنشاء إشعار بوقت قديم (5 دقائق في الماضي)
      const oldTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      
      const oldNotification = {
        recipient_id: testStoreId,
        recipient_type: 'store',
        title: 'إشعار قديم للاختبار',
        message: `إشعار قديم تم إنشاؤه في ${new Date(oldTime).toLocaleTimeString('ar')}`,
        type: 'order_reminder',
        order_id: `old-test-order-${Date.now()}`,
        read: false,
        sent: false,
        created_at: oldTime
      };

      const { data, error } = await supabase
        .from('notifications')
        .insert(oldNotification)
        .select()
        .single();

      if (error) {
        addLog(`❌ خطأ في إرسال الإشعار القديم: ${error.message}`);
      } else {
        addLog(`✅ تم إرسال إشعار قديم: ${data.id} (يجب أن لا يظهر browser notification)`);
      }
    } catch (error) {
      addLog(`❌ خطأ في إرسال الإشعار القديم: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  // تنظيف الإشعارات الاختبارية
  const cleanupTestNotifications = async () => {
    try {
      addLog('🧹 تنظيف الإشعارات الاختبارية...');
      
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('recipient_id', testStoreId);

      if (error) {
        addLog(`❌ خطأ في التنظيف: ${error.message}`);
      } else {
        addLog('✅ تم تنظيف الإشعارات الاختبارية');
      }
    } catch (error) {
      addLog(`❌ خطأ في التنظيف: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  // فحص localStorage للإشعارات المعروضة
  const checkShownNotifications = () => {
    try {
      const stored = localStorage.getItem(`store-${testStoreId}-browser-notifications-shown`);
      if (stored) {
        const data = JSON.parse(stored);
        const count = Object.keys(data).length;
        addLog(`📱 الإشعارات المعروضة في localStorage: ${count} إشعار`);
        
        // عرض تفاصيل أكثر
        Object.entries(data).forEach(([id, timestamp]) => {
          const time = new Date(timestamp as number).toLocaleTimeString('ar');
          addLog(`  • ${id.slice(0, 8)}... في ${time}`);
        });
      } else {
        addLog('📱 لا توجد إشعارات معروضة في localStorage');
      }
    } catch (error) {
      addLog('❌ خطأ في فحص localStorage');
    }
  };

  // تنظيف localStorage
  const clearShownNotifications = () => {
    try {
      localStorage.removeItem(`store-${testStoreId}-browser-notifications-shown`);
      addLog('🧹 تم تنظيف localStorage للإشعارات المعروضة');
    } catch (error) {
      addLog('❌ خطأ في تنظيف localStorage');
    }
  };

  // مراقبة console.log للإشعارات
  useEffect(() => {
    const originalLog = console.log;
    console.log = (...args) => {
      const message = args.join(' ');
      if (message.includes('Browser notification') || 
          message.includes('🚫') || 
          message.includes('✅') ||
          message.includes('📡') ||
          message.includes('🔔')) {
        addLog(`📝 Console: ${message}`);
      }
      originalLog(...args);
    };

    return () => {
      console.log = originalLog;
    };
  }, []);

  useEffect(() => {
    addLog(`🚀 صفحة اختبار تكرار الإشعارات - Session: ${sessionId}`);
    addLog('📋 الحل الجديد: session-based + وقت صارم + localStorage محسن');
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">اختبار الحل الجذري لتكرار الإشعارات</h1>
          <div className="flex items-center gap-2">
            <StoreNotificationBell storeId={testStoreId} />
            <Badge variant="outline">Store: {testStoreId}</Badge>
            <Badge variant="secondary">Session: {sessionId.slice(-6)}</Badge>
          </div>
        </div>

        {/* أزرار التحكم */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <Button 
            onClick={simulateRefresh} 
            disabled={isRefreshing}
            variant="default"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh حقيقي
          </Button>
          
          <Button 
            onClick={sendTestNotification}
            variant="default"
            className="flex items-center gap-2"
          >
            <Bell className="h-4 w-4" />
            إشعار جديد
          </Button>

          <Button 
            onClick={sendOldTestNotification}
            variant="secondary"
            className="flex items-center gap-2"
          >
            <Clock className="h-4 w-4" />
            إشعار قديم
          </Button>
          
          <Button 
            onClick={checkShownNotifications}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            فحص localStorage
          </Button>

          <Button 
            onClick={clearShownNotifications}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            مسح localStorage
          </Button>
          
          <Button 
            onClick={cleanupTestNotifications}
            variant="destructive"
            className="flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4" />
            تنظيف البيانات
          </Button>
        </div>

        {/* معلومات الجلسة */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Session ID</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-blue-600">{sessionId.slice(-8)}</div>
              <p className="text-xs text-gray-500 mt-1">معرف الجلسة الحالية</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">وقت التحميل</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold text-green-600">
                {new Date().toLocaleTimeString('ar')}
              </div>
              <p className="text-xs text-gray-500 mt-1">وقت تحميل هذه الصفحة</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">إذن الإشعارات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-sm font-bold ${
                typeof window !== 'undefined' && 'Notification' in window 
                  ? Notification.permission === 'granted' ? 'text-green-600' : 'text-red-600'
                  : 'text-gray-600'
              }`}>
                {typeof window !== 'undefined' && 'Notification' in window 
                  ? Notification.permission === 'granted' ? 'مسموح' : 
                    Notification.permission === 'denied' ? 'مرفوض' : 'لم يُطلب'
                  : 'غير مدعوم'
                }
              </div>
              <p className="text-xs text-gray-500 mt-1">حالة إذن المتصفح</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">سجل الأحداث</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{testResults.length}</div>
              <p className="text-xs text-gray-500 mt-1">حدث في السجل</p>
            </CardContent>
          </Card>
        </div>

        {/* سجل الأحداث */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              سجل الأحداث المباشر (آخر 30 حدث)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {testResults.length === 0 ? (
                <p className="text-gray-500 text-center py-4">لا توجد أحداث بعد</p>
              ) : (
                testResults.map((result, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg text-sm font-mono ${
                      result.includes('❌') ? 'bg-red-50 text-red-800 border-l-4 border-red-500' :
                      result.includes('✅') ? 'bg-green-50 text-green-800 border-l-4 border-green-500' :
                      result.includes('🚫') ? 'bg-orange-50 text-orange-800 border-l-4 border-orange-500' :
                      result.includes('📱') ? 'bg-blue-50 text-blue-800 border-l-4 border-blue-500' :
                      result.includes('🔔') ? 'bg-purple-50 text-purple-800 border-l-4 border-purple-500' :
                      result.includes('📡') ? 'bg-indigo-50 text-indigo-800 border-l-4 border-indigo-500' :
                      'bg-gray-50 text-gray-800 border-l-4 border-gray-300'
                    }`}
                  >
                    {result}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* تعليمات الاختبار المحدثة */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>كيفية اختبار الحل الجذري؟</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-sm">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">📋 خطوات الاختبار الجذري:</h4>
                <ol className="list-decimal list-inside space-y-2">
                  <li><strong>إرسال إشعار جديد:</strong> اضغط "إشعار جديد" - يجب أن يظهر Browser Notification</li>
                  <li><strong>Refresh حقيقي:</strong> اضغط "Refresh حقيقي" لإعادة تحميل الصفحة فعلياً</li>
                  <li><strong>تحقق من عدم التكرار:</strong> يجب ألا تظهر Browser Notifications للإشعارات القديمة</li>
                  <li><strong>اختبار الإشعار القديم:</strong> اضغط "إشعار قديم" - يجب ألا يظهر Browser Notification</li>
                  <li><strong>فحص localStorage:</strong> اضغط "فحص localStorage" لرؤية الإشعارات المحفوظة</li>
                </ol>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">✅ التحسينات في الحل الجذري:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Session ID فريد:</strong> كل تحميل للصفحة له معرف فريد</li>
                  <li><strong>وقت صارم:</strong> فحص دقيق للوقت مع هامش أمان 2 ثانية</li>
                  <li><strong>تتبع مضاعف:</strong> تتبع في الجلسة + localStorage مع timestamps</li>
                  <li><strong>قناة realtime فريدة:</strong> اسم قناة فريد لكل جلسة</li>
                  <li><strong>تنظيف تلقائي:</strong> حذف البيانات القديمة (أكثر من 3 ساعات)</li>
                  <li><strong>إغلاق تلقائي:</strong> Browser Notifications تُغلق تلقائياً بعد 6 ثوانٍ</li>
                </ul>
              </div>

              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">⚠️ المؤشرات في Console:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>🚫 Browser notification blocked:</strong> إشعار تم منعه (هذا جيد!)</li>
                  <li><strong>✅ Browser notification shown:</strong> إشعار تم عرضه (للجديد فقط)</li>
                  <li><strong>📡 Realtime subscription:</strong> حالة الاتصال المباشر</li>
                  <li><strong>🔔 Realtime notification received:</strong> استقبال إشعار جديد</li>
                </ul>
              </div>

              <div className="bg-red-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">🚨 إذا استمرت المشكلة:</h4>
                <ul className="list-disc list-inside space-y-1">
                  <li>اضغط "مسح localStorage" ثم جرب مرة أخرى</li>
                  <li>تأكد من منح إذن Browser Notifications</li>
                  <li>راقب Console للرسائل التفصيلية</li>
                  <li>جرب في نافذة التصفح الخاص (Incognito)</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NotificationRefreshTest;
