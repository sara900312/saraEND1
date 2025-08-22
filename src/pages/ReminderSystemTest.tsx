import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  getReminderStats, 
  getOrderReminderInfo, 
  resetOrderReminders,
  sendImmediateReminder,
  getGlobalNotificationStats
} from '@/utils/orderNotificationTrigger';
import { supabase } from '@/integrations/supabase/client';
import { RefreshCw, Send, RotateCcw, AlertCircle, CheckCircle, Clock } from 'lucide-react';

const ReminderSystemTest = () => {
  const [reminderStats, setReminderStats] = useState<any>({});
  const [globalStats, setGlobalStats] = useState<any>({});
  const [testOrderId, setTestOrderId] = useState('');
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // تحديث الإحصائيات
  const refreshStats = async () => {
    setIsRefreshing(true);
    try {
      const [reminder, global] = await Promise.all([
        getReminderStats(),
        getGlobalNotificationStats()
      ]);
      
      setReminderStats(reminder);
      setGlobalStats(global);
    } catch (error) {
      console.error('Error refreshing stats:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // فحص معلومات طلب معين
  const checkOrderInfo = () => {
    if (testOrderId.trim()) {
      const info = getOrderReminderInfo(testOrderId.trim());
      setOrderInfo(info);
    }
  };

  // إعادة تعيين تذكيرات طلب
  const resetOrder = () => {
    if (testOrderId.trim()) {
      const wasReset = resetOrderReminders(testOrderId.trim());
      alert(wasReset ? 'تم إعادة تعيين التذكيرات' : 'الطلب لم يكن مسجل في النظام');
      checkOrderInfo();
      refreshStats();
    }
  };

  // إرسال تذكير فوري
  const sendReminder = async () => {
    if (!testOrderId.trim()) return;
    
    setLoading(true);
    try {
      const sent = await sendImmediateReminder(testOrderId.trim(), 'manual-test');
      alert(sent ? 'تم إرسال التذكير بنجاح' : 'فشل إرسال التذكير - راجع Console');
      checkOrderInfo();
      refreshStats();
    } catch (error) {
      console.error('Error sending reminder:', error);
      alert('حدث خطأ - راجع Console');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshStats();
    const interval = setInterval(refreshStats, 30000); // كل 30 ثانية
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">نظام التذكيرات المحدث - لوحة المراقبة</h1>
          <Button 
            onClick={refreshStats} 
            disabled={isRefreshing}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            تحديث
          </Button>
        </div>

        {/* إحصائيات النظام الجديد */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">الطلبات المتتبعة</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {reminderStats.totalOrdersTracked || 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">طلب يتم تتبع تذكيراته</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">التذكير الأول</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {reminderStats.ordersByReminderCount?.[1] || 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">طلب تم إرسال تذكير أول له</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">التذكير الثاني والأخير</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {reminderStats.ordersByReminderCount?.[2] || 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">طلب وصل للحد الأقصى</p>
            </CardContent>
          </Card>
        </div>

        {/* اختبار طلب معين */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              اختبار طلب معين
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="أدخل Order ID"
                value={testOrderId}
                onChange={(e) => setTestOrderId(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
              />
              <Button onClick={checkOrderInfo} variant="outline">
                <Clock className="h-4 w-4 mr-2" />
                فحص
              </Button>
              <Button onClick={sendReminder} disabled={loading} variant="default">
                <Send className={`h-4 w-4 mr-2 ${loading ? 'animate-pulse' : ''}`} />
                إرسال تذكير
              </Button>
              <Button onClick={resetOrder} variant="destructive">
                <RotateCcw className="h-4 w-4 mr-2" />
                إعادة تعيين
              </Button>
            </div>

            {orderInfo && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">معلومات الطلب:</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">له تذكيرات: </span>
                    <Badge variant={orderInfo.hasReminders ? "default" : "secondary"}>
                      {orderInfo.hasReminders ? 'نعم' : 'لا'}
                    </Badge>
                  </div>
                  <div>
                    <span className="font-medium">عدد التذكيرات: </span>
                    <Badge variant="outline">{orderInfo.count}/2</Badge>
                  </div>
                  <div>
                    <span className="font-medium">يمكن إرسال تذكير: </span>
                    <Badge variant={orderInfo.canSendNext ? "default" : "destructive"}>
                      {orderInfo.canSendNext ? 'نعم' : 'لا'}
                    </Badge>
                  </div>
                  <div>
                    <span className="font-medium">وصل للحد الأقصى: </span>
                    <Badge variant={orderInfo.maxReached ? "destructive" : "default"}>
                      {orderInfo.maxReached ? 'نعم' : 'لا'}
                    </Badge>
                  </div>
                  {orderInfo.lastSent && (
                    <div className="col-span-2">
                      <span className="font-medium">آخر تذكير: </span>
                      <span className="text-gray-600">
                        {new Date(orderInfo.lastSent).toLocaleString('ar')}
                      </span>
                    </div>
                  )}
                  {orderInfo.nextReminderIn > 0 && (
                    <div className="col-span-2">
                      <span className="font-medium">التذكير التالي بعد: </span>
                      <Badge variant="outline">{orderInfo.nextReminderIn} دقيقة</Badge>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* إحصائيات عامة */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              إحصائيات الإشعارات العامة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="font-medium block">إجمالي المتاجر:</span>
                <span className="text-lg text-blue-600 font-bold">
                  {globalStats.totalStores || 0}
                </span>
              </div>
              <div>
                <span className="font-medium block">إجمالي الإشعارات:</span>
                <span className="text-lg text-green-600 font-bold">
                  {globalStats.totalNotifications || 0}
                </span>
              </div>
              <div>
                <span className="font-medium block">غير مقروءة:</span>
                <span className="text-lg text-orange-600 font-bold">
                  {globalStats.unreadNotifications || 0}
                </span>
              </div>
              <div>
                <span className="font-medium block">الطلبات المتتبعة:</span>
                <span className="text-lg text-purple-600 font-bold">
                  {globalStats.reminderStats?.totalOrdersTracked || 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* تعليمات النظام الجديد */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>كيف يعمل النظام المحدث؟</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="bg-blue-50 p-3 rounded-lg">
                <strong>✅ التذكير الأول:</strong> يرسل بعد 5 دقائق من تعيين الطلب للمتجر
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <strong>⚠️ التذكير الثاني والأخير:</strong> يرسل بعد 5 دقائق أخرى من التذكير الأول
              </div>
              <div className="bg-red-50 p-3 rounded-lg">
                <strong>🚫 لا مزيد من التذكيرات:</strong> بعد التذكيرين لن يتم إرسال المزيد تلقائياً
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <strong>🔄 التنظيف التلقائي:</strong> النظام ينظف الطلبات المكتملة أو التي مر عليها ساعة
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReminderSystemTest;
