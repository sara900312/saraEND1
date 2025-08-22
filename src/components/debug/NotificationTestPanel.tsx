import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  testStoreNotification, 
  verifyNotificationSystem,
  sendDirectNotification
} from '@/services/fixOrderNotifications';
import { supabase } from '@/integrations/supabase/client';
import { Bell, Send, TestTube, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

interface Store {
  id: string;
  name: string;
}

export const NotificationTestPanel: React.FC = () => {
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [testResults, setTestResults] = useState<string[]>([]);
  
  const { toast } = useToast();

  // جلب قائمة المتاجر
  React.useEffect(() => {
    const fetchStores = async () => {
      try {
        const { data, error } = await supabase
          .from('stores')
          .select('id, name')
          .eq('status', 'active')
          .order('name');

        if (error) throw error;
        
        setStores(data || []);
      } catch (error) {
        console.error('❌ Error fetching stores:', error);
      }
    };

    fetchStores();
  }, []);

  const addTestResult = (message: string) => {
    setTestResults(prev => [`${new Date().toLocaleTimeString()}: ${message}`, ...prev.slice(0, 9)]);
  };

  const handleTestNotification = async () => {
    if (!selectedStore) {
      toast({
        title: "خطأ",
        description: "يرجى اختيار متجر للاختبار",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      addTestResult(`بدء اختبار الإشعار للمتجر ${selectedStore}`);
      
      const result = await testStoreNotification(selectedStore);
      
      if (result) {
        addTestResult(`✅ نجح إرسال الإشعار التجريبي`);
        toast({
          title: "نجح الاختبار",
          description: "تم إرسال الإشعار التجريبي بنجاح",
          variant: "default"
        });
      } else {
        addTestResult(`❌ فشل إرسال الإشعار التجريبي`);
        toast({
          title: "فشل الاختبار",
          description: "فشل في إرسال الإشعار التجريبي",
          variant: "destructive"
        });
      }
    } catch (error) {
      addTestResult(`❌ خطأ في الاختبار: ${error}`);
      console.error('❌ Test notification error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSystemVerification = async () => {
    setIsLoading(true);
    try {
      addTestResult('بدء فحص النظام...');
      
      const result = await verifyNotificationSystem();
      setVerificationResult(result);
      
      addTestResult(`فحص النظام اكتمل - أخطاء: ${result.errors.length}`);
      
      if (result.errors.length === 0) {
        toast({
          title: "النظام يعمل بشكل صحيح",
          description: "جميع مكونات نظام الإشعارات تعمل",
          variant: "default"
        });
      } else {
        toast({
          title: "تم اكتشاف مشاكل",
          description: `تم اكتشاف ${result.errors.length} مشكلة في النظام`,
          variant: "destructive"
        });
      }
    } catch (error) {
      addTestResult(`❌ خطأ في فحص النظام: ${error}`);
      console.error('❌ System verification error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectNotification = async () => {
    if (!selectedStore) {
      toast({
        title: "خطأ",
        description: "يرجى اختيار متجر للاختبار",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      addTestResult(`إرسال إشعار مباشر للمتجر ${selectedStore}`);
      
      const result = await sendDirectNotification({
        recipient_type: 'store',
        recipient_id: selectedStore,
        title: 'اختبار الإشعار المباشر',
        message: `هذا إشعار تجريبي مباشر تم إرساله في ${new Date().toLocaleString('ar')}`,
        order_id: undefined
      });
      
      if (result) {
        addTestResult(`✅ نجح إرسال الإشعار المباشر`);
        toast({
          title: "نجح الإرسال",
          description: "تم إرسال الإشعار المباشر بنجاح",
          variant: "default"
        });
      } else {
        addTestResult(`❌ فشل إرسال الإشعار المباشر`);
        toast({
          title: "فشل الإرسال",
          description: "فشل في إرسال الإشعار المباشر",
          variant: "destructive"
        });
      }
    } catch (error) {
      addTestResult(`❌ خطأ في الإرسال المباشر: ${error}`);
      console.error('❌ Direct notification error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: boolean | undefined) => {
    if (status === undefined) return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    return status ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />;
  };

  const getStatusBadge = (status: boolean | undefined) => {
    if (status === undefined) return <Badge variant="secondary">غير محدد</Badge>;
    return status ? 
      <Badge className="bg-green-100 text-green-800">يعمل</Badge> : 
      <Badge className="bg-red-100 text-red-800">لا يعمل</Badge>;
  };

  return (
    <div className="space-y-6" dir="rtl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="w-5 h-5" />
            لوحة اختبار الإشعارات
          </CardTitle>
          <CardDescription>
            أدوات لاختبار وفحص نظام إشعارات المتاجر
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* اختيار المتجر */}
          <div className="space-y-2">
            <label className="text-sm font-medium">اختر متجر للاختبار:</label>
            <Select value={selectedStore} onValueChange={setSelectedStore}>
              <SelectTrigger>
                <SelectValue placeholder="اختر متجر" />
              </SelectTrigger>
              <SelectContent>
                {stores.map((store) => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* أزرار الاختبار */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Button
              onClick={handleTestNotification}
              disabled={isLoading || !selectedStore}
              className="flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              اختبار تعيين طلب
            </Button>

            <Button
              onClick={handleDirectNotification}
              disabled={isLoading || !selectedStore}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Bell className="w-4 h-4" />
              إشعار مباشر
            </Button>

            <Button
              onClick={handleSystemVerification}
              disabled={isLoading}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <TestTube className="w-4 h-4" />
              فحص النظام
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* نتائج فحص النظام */}
      {verificationResult && (
        <Card>
          <CardHeader>
            <CardTitle>نتائج فحص النظام</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center justify-between p-3 border rounded">
                <span className="text-sm">قاعدة البيانات</span>
                {getStatusBadge(verificationResult.databaseAccess)}
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded">
                <span className="text-sm">Real-time</span>
                {getStatusBadge(verificationResult.realTimeActive)}
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded">
                <span className="text-sm">خدمة المتاجر</span>
                {getStatusBadge(verificationResult.storeServiceActive)}
              </div>
              
              <div className="flex items-center justify-between p-3 border rounded">
                <span className="text-sm">المدير المركزي</span>
                {getStatusBadge(verificationResult.centralManagerActive)}
              </div>
            </div>

            {verificationResult.errors.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold text-red-700 mb-2">الأخطاء المكتشفة:</h4>
                <div className="space-y-2">
                  {verificationResult.errors.map((error: string, index: number) => (
                    <Alert key={index} className="border-red-200 bg-red-50">
                      <AlertDescription className="text-sm text-red-700">
                        {error}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* سجل الاختبارات */}
      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>سجل الاختبارات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-60 overflow-y-auto border rounded p-3 bg-gray-50">
              {testResults.map((result, index) => (
                <div key={index} className="text-sm py-1 border-b last:border-b-0">
                  {result}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* تعليمات */}
      <Card>
        <CardHeader>
          <CardTitle>كيفية الاستخدام</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">اختبار تعيين طلب:</h4>
            <p className="text-sm text-gray-600">
              يحاكي عملية تعيين طلب للمتجر المختار ويرسل إشعار كامل
            </p>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">إشعار مباشر:</h4>
            <p className="text-sm text-gray-600">
              يرسل إشعار بسيط مباشرة لقاعدة البيانات للمتجر المختار
            </p>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">فحص النظام:</h4>
            <p className="text-sm text-gray-600">
              يختبر جميع مكونات نظام الإشعارات ويعرض تقرير شامل
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationTestPanel;
