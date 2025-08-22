import React from 'react';
import { RealtimeDiagnosticTool } from '@/components/debug/RealtimeDiagnosticTool';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const RealtimeDiagnosticPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6" dir="rtl">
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
            <h1 className="text-3xl font-bold text-gray-900">تشخيص مشاكل Real-time</h1>
            <p className="text-gray-600">أداة شاملة لحل مشكلة CHANNEL_ERROR والاتصالات المباشرة</p>
          </div>
        </div>

        {/* Important Notice */}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>ملاحظة مهمة:</strong> هذه الأداة مخصصة لتشخيص وحل مشاكل Real-time في التطبيق. 
            قم بتشغيل الفحص الشامل لتحديد مصدر المشكلة والحصول على توصيات للإصلاح.
          </AlertDescription>
        </Alert>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>كيفية استخدام أداة التشخيص</CardTitle>
            <CardDescription>
              اتبع هذه الخطوات لتشخيص وحل مشاكل Real-time في التطبيق
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-green-700">الخطوة 1: تشغيل الفحص</h4>
                  <p className="text-sm text-gray-600">
                    اضغط على "تشغيل فحص شامل" لبدء فحص جميع اتصالات Real-time
                  </p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold text-blue-700">الخطوة 2: مراجعة النتائج</h4>
                  <p className="text-sm text-gray-600">
                    راجع نتائج الفحص وحدد المشاكل المكتشفة
                  </p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold text-orange-700">الخطوة 3: تطبيق الحلول</h4>
                  <p className="text-sm text-gray-600">
                    اتبع التوصيات المقترحة لحل المشاكل المكتشفة
                  </p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold text-purple-700">الخطوة 4: إعادة الفحص</h4>
                  <p className="text-sm text-gray-600">
                    قم بإعادة تشغيل الفحص للتأكد من حل المشاكل
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Common Issues */}
        <Card>
          <CardHeader>
            <CardTitle>المشاكل الشائعة وحلولها</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="border-r-4 border-red-500 pl-4">
                <h4 className="font-semibold text-red-700">CHANNEL_ERROR</h4>
                <p className="text-sm text-gray-600">
                  عادة ما يحدث بسبب عدم تفعيل Real-time أو مشاكل في الصلاحيات
                </p>
                <ul className="text-xs text-gray-500 mt-1 list-disc list-inside">
                  <li>تأكد من تفعيل Real-time في مشروع Supabase</li>
                  <li>تحقق من صلاحيات RLS للجداول</li>
                  <li>تأكد من صحة المفاتيح في client.ts</li>
                </ul>
              </div>
              
              <div className="border-r-4 border-yellow-500 pl-4">
                <h4 className="font-semibold text-yellow-700">TIMED_OUT</h4>
                <p className="text-sm text-gray-600">
                  انتهاء مهلة الاتصال، عادة بسبب مشاكل في الشبكة
                </p>
                <ul className="text-xs text-gray-500 mt-1 list-disc list-inside">
                  <li>تحقق من اتصال الإنترنت</li>
                  <li>قم بإعادة تحميل الصفحة</li>
                  <li>تأكد من عدم وجود Firewall يمنع WebSockets</li>
                </ul>
              </div>
              
              <div className="border-r-4 border-blue-500 pl-4">
                <h4 className="font-semibold text-blue-700">Table Access Issues</h4>
                <p className="text-sm text-gray-600">
                  مشاكل في الوصول للجداول المطلوبة
                </p>
                <ul className="text-xs text-gray-500 mt-1 list-disc list-inside">
                  <li>تأكد من وجود جدول notifications</li>
                  <li>تحقق من إعدادات RLS</li>
                  <li>تأكد من صلاحيات القراءة للدور anon</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Diagnostic Tool */}
        <RealtimeDiagnosticTool />
      </div>
    </div>
  );
};

export default RealtimeDiagnosticPage;
