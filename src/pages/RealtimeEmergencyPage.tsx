import React from 'react';
import { RealtimeEmergencyFix } from '@/components/debug/RealtimeEmergencyFix';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Zap, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const RealtimeEmergencyPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 p-6" dir="rtl">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            رجوع
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-red-900 flex items-center gap-2">
              <Zap className="w-8 h-8 text-red-600" />
              الإصلاح الطارئ لـ Real-time
            </h1>
            <p className="text-red-700">حل سريع ومؤقت لمشاكل CHANNEL_ERROR</p>
          </div>
        </div>

        {/* Emergency Notice */}
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>إشعار طارئ:</strong> هذه الأدوات مخصصة لحل مشاكل Real-time العاجلة. 
            استخدمها عند مواجهة أخطاء CHANNEL_ERROR المستمرة في النظام.
          </AlertDescription>
        </Alert>

        {/* Problem Description */}
        <Card className="border-yellow-300 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">المشاكل الشائعة التي يحلها هذا الإصلاح</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <h4 className="font-semibold text-yellow-700">أخطاء الاتصال:</h4>
                <ul className="list-disc list-inside text-yellow-600 space-y-1">
                  <li>❌ خطأ في Real-time: CHANNEL_ERROR</li>
                  <li>⏰ انتهاء مهلة الاتصال (TIMED_OUT)</li>
                  <li>🔌 فشل الاشتراك في القنوات</li>
                  <li>🚫 مشاكل الصلاحيات والأمان</li>
                </ul>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-semibold text-yellow-700">المشاكل المحلولة:</h4>
                <ul className="list-disc list-inside text-yellow-600 space-y-1">
                  <li>✅ إصلاح سياسات RLS للدور anon</li>
                  <li>🔧 منح صلاحيات القراءة للجداول</li>
                  <li>🔄 إعادة تكوين اتصالات Real-time</li>
                  <li>🛡️ إنشاء سياسات وصول آمنة</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step-by-step Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>خطوات الإصلاح (اتبعها بالترتيب)</CardTitle>
            <CardDescription>
              اتبع هذه الخطوات بالتسلسل لضمان نجاح الإصلاح
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">1</div>
                <div>
                  <h4 className="font-semibold text-blue-800">تشغيل الإصلاح الطارئ</h4>
                  <p className="text-sm text-blue-600 mt-1">
                    اضغط على زر "تشغيل الإصلاح الطارئ" وانتظر حتى اكتمال العملية.
                    ستقوم هذه الخطوة بإصلاح صلاحيات قاعدة البيانات تلقائياً.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="bg-green-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">2</div>
                <div>
                  <h4 className="font-semibold text-green-800">إعادة الاتصال</h4>
                  <p className="text-sm text-green-600 mt-1">
                    بعد نجاح الإصلاح، اضغط "إعادة الاتصال" لتجديد اتصالات Real-time 
                    مع الإعدادات الجديدة.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">3</div>
                <div>
                  <h4 className="font-semibold text-purple-800">التحقق من النتائج</h4>
                  <p className="text-sm text-purple-600 mt-1">
                    راقب مؤشرات الحالة للتأكد من نجاح الاتصال. يجب أن تظهر كلا القناتين 
                    بحالة "متصل" (أخضر).
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="bg-orange-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">4</div>
                <div>
                  <h4 className="font-semibold text-orange-800">اختبار النظام</h4>
                  <p className="text-sm text-orange-600 mt-1">
                    ارجع للتطبيق واختبر الوظائف التي تعتمد على Real-time مثل 
                    الإشعارات وتحديثات الطلبات.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Fix Component */}
        <RealtimeEmergencyFix />

        {/* Additional Help */}
        <Card>
          <CardHeader>
            <CardTitle>إذا لم يحل هذا الإصلاح المشكلة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">تحقق من إعدادات Supabase:</h4>
              <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                <li>تأكد من تفعيل Real-time في مشروع Supabase</li>
                <li>تحقق من إضافة الجداول للـ Publications</li>
                <li>تأكد من صحة مفاتيح SUPABASE_URL و SUPABASE_PUBLISHABLE_KEY</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">فحص إضافي:</h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/realtime-diagnostic-page')}
                  className="text-xs"
                >
                  فتح أداة التشخيص الشاملة
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open('https://app.supabase.io', '_blank')}
                  className="text-xs"
                >
                  فتح لوحة Supabase
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RealtimeEmergencyPage;
