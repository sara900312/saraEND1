import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { fixRealtimePermissions, createExecSqlFunction } from '@/utils/fixRealtimePermissions';
import useRealtimeSimplified from '@/hooks/useRealtimeSimplified';
import { RefreshCw, Settings, AlertTriangle, CheckCircle, XCircle, Loader2 } from 'lucide-react';

export const RealtimeEmergencyFix: React.FC = () => {
  const [isFixing, setIsFixing] = useState(false);
  const [fixResults, setFixResults] = useState<{
    success: boolean;
    message: string;
    details: string[];
  } | null>(null);
  
  const { toast } = useToast();

  // Test real-time connection
  const {
    connectionStatus,
    isConnected,
    hasErrors,
    errors,
    retryConnections,
    forceReconnect
  } = useRealtimeSimplified({
    onOrderUpdate: (data) => console.log('📦 Order update received:', data),
    onNotificationUpdate: (data) => console.log('🔔 Notification update received:', data),
    enableLogging: true
  });

  const runEmergencyFix = async () => {
    setIsFixing(true);
    setFixResults(null);

    try {
      // Step 1: Create exec_sql function if needed
      toast({
        title: "بدء الإصلاح الطارئ",
        description: "جاري إنشاء الدوال المطلوبة...",
      });

      await createExecSqlFunction();

      // Step 2: Fix permissions
      toast({
        title: "إصلاح الصلاحيات",
        description: "جاري إصلاح صلاحيات Real-time...",
      });

      const results = await fixRealtimePermissions();
      setFixResults(results);

      if (results.success) {
        toast({
          title: "نجح الإصلاح!",
          description: "تم إصلاح صلاحيات Real-time بنجاح",
          variant: "default",
        });

        // Step 3: Retry connections
        setTimeout(() => {
          forceReconnect();
        }, 2000);

      } else {
        toast({
          title: "فشل الإصلاح",
          description: "حدث خطأ أثناء إصلاح الصلاحيات",
          variant: "destructive",
        });
      }

    } catch (error) {
      console.error('خطأ في الإصلاح الطارئ:', error);
      toast({
        title: "خطأ في الإصلاح",
        description: `حدث خطأ غير متوقع: ${error}`,
        variant: "destructive",
      });
    } finally {
      setIsFixing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-100 text-green-800">متصل</Badge>;
      case 'connecting':
        return <Badge className="bg-blue-100 text-blue-800">جاري الاتصال</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800">خطأ</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">منقطع</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'connecting':
        return <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Emergency Fix Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            الإصلاح الطارئ لـ Real-time
          </CardTitle>
          <CardDescription>
            أدوات سريعة لحل مشاكل CHANNEL_ERROR والاتصالات المباشرة
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              onClick={runEmergencyFix}
              disabled={isFixing}
              className="flex items-center gap-2"
            >
              {isFixing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Settings className="w-4 h-4" />
              )}
              {isFixing ? 'جاري الإصلاح...' : 'تشغيل الإصلاح الطارئ'}
            </Button>

            <Button
              onClick={forceReconnect}
              variant="outline"
              disabled={isFixing}
              className="flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة الاتصال
            </Button>

            <Button
              onClick={retryConnections}
              variant="outline"
              disabled={isFixing}
              className="flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة المحاولة
            </Button>
          </div>

          {/* Connection Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                {getStatusIcon(connectionStatus.orders)}
                <span className="font-medium">قناة الطلبات</span>
              </div>
              {getStatusBadge(connectionStatus.orders)}
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                {getStatusIcon(connectionStatus.notifications)}
                <span className="font-medium">قناة الإشعارات</span>
              </div>
              {getStatusBadge(connectionStatus.notifications)}
            </div>
          </div>

          {/* Overall Status */}
          <div className={`p-4 rounded-lg ${
            isConnected 
              ? 'bg-green-50 border-green-200' 
              : hasErrors 
                ? 'bg-red-50 border-red-200'
                : 'bg-yellow-50 border-yellow-200'
          }`}>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : hasErrors ? (
                <XCircle className="w-5 h-5 text-red-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
              )}
              <span className="font-semibold">
                {isConnected 
                  ? 'Real-time متصل بنجاح' 
                  : hasErrors 
                    ? 'خطأ في اتصال Real-time'
                    : 'جاري محاولة الاتصال...'
                }
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Fix Results */}
      {fixResults && (
        <Card>
          <CardHeader>
            <CardTitle className={fixResults.success ? 'text-green-700' : 'text-red-700'}>
              نتائج الإصلاح الطارئ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert className={fixResults.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
              <AlertDescription>
                <strong>{fixResults.message}</strong>
              </AlertDescription>
            </Alert>
            
            <div className="mt-4 space-y-2">
              <h4 className="font-semibold text-sm">تفاصيل الإصلاح:</h4>
              <div className="max-h-60 overflow-y-auto border rounded p-3 bg-gray-50">
                {fixResults.details.map((detail, index) => (
                  <div key={index} className="text-sm py-1">
                    {detail}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Errors */}
      {errors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-700">الأخطاء الحالية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {errors.map((error, index) => (
                <Alert key={index} className="border-red-200 bg-red-50">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-sm">
                    {error}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>تعليمات الاستخدام</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">الخطوة 1: الإصلاح الطارئ</h4>
            <p className="text-sm text-gray-600">
              اضغط "تشغيل الإصلاح الطارئ" لحل مشاكل الصلاحيات والجداول تلقائياً
            </p>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">الخطوة 2: إعادة الاتصال</h4>
            <p className="text-sm text-gray-600">
              استخدم "إعادة الاتصال" بعد نجاح الإصلاح لتجديد اتصالات Real-time
            </p>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">الخطوة 3: التحقق من الحالة</h4>
            <p className="text-sm text-gray-600">
              راقب مؤشرات الحالة للتأكد من نجاح الاتصال
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealtimeEmergencyFix;
