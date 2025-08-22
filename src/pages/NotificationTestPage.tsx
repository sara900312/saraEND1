import React from 'react';
import { NotificationTestPanel } from '@/components/debug/NotificationTestPanel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Bell, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const NotificationTestPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-6" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-6">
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
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Bell className="w-8 h-8 text-blue-600" />
              اختبار نظام الإشعارات
            </h1>
            <p className="text-gray-600">أدوات لاختبار وفحص إشعارات المتاجر عند تعيين الطلبات</p>
          </div>
        </div>

        {/* Important Notice */}
        <Alert className="border-orange-300 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <strong>ملاحظة:</strong> هذه الأدوات مخصصة لاختبار نظام إشعارات المتاجر عند تعيين الطلبات. 
            استخدمها للتأكد من وصول الإشعارات بشكل صحيح.
          </AlertDescription>
        </Alert>

        {/* Problem Context */}
        <Card className="border-blue-300 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-800">المشكلة التي نحلها</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <span className="font-semibold text-blue-700">المشكلة:</span>
                <span className="text-blue-600">
                  عند تحويل/تعيين طلب إلى المتاجر لا يظهر إشعار لهم
                </span>
              </div>
              
              <div className="flex items-start gap-2">
                <span className="font-semibold text-blue-700">السبب المحتمل:</span>
                <span className="text-blue-600">
                  مشكلة في نظام الإشعارات أو Real-time subscriptions أو صلاحيات قاعدة البيانات
                </span>
              </div>
              
              <div className="flex items-start gap-2">
                <span className="font-semibold text-blue-700">الحل:</span>
                <span className="text-blue-600">
                  استخدام هذه الأدوات للاختبار والتحقق من عمل النظام وإصلاح أي مشاكل
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* How to Test */}
        <Card>
          <CardHeader>
            <CardTitle>كيفية اختبار النظام</CardTitle>
            <CardDescription>
              اتبع هذه الخطوات لاختبار نظام الإشعارات بشكل شامل
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="bg-green-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">1</div>
                  <div>
                    <h4 className="font-semibold text-green-800">فحص النظام أولاً</h4>
                    <p className="text-sm text-green-600 mt-1">
                      اضغط "فحص النظام" للتأكد من عمل جميع مكونات نظام الإشعارات
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">2</div>
                  <div>
                    <h4 className="font-semibold text-blue-800">اختبر الإشعار المباشر</h4>
                    <p className="text-sm text-blue-600 mt-1">
                      اختر متجر واضغط "إشعار مباشر" لاختبار أساسي سريع
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">3</div>
                  <div>
                    <h4 className="font-semibold text-purple-800">اختبر تعيين طلب</h4>
                    <p className="text-sm text-purple-600 mt-1">
                      اضغط "اختبار تعيين طلب" لمحاكاة العملية الكاملة
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="bg-orange-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[24px] text-center">4</div>
                  <div>
                    <h4 className="font-semibold text-orange-800">اختبر في التطبيق الحقيقي</h4>
                    <p className="text-sm text-orange-600 mt-1">
                      بعد نجاح الاختبارات، جرب تعيين طلب حقيقي في لوحة الإدارة
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Test Panel */}
        <NotificationTestPanel />

        {/* Additional Help */}
        <Card>
          <CardHeader>
            <CardTitle>إذا فشلت الاختبارات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">خطوات الإصلاح:</h4>
              <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                <li>تأكد من عمل نظام Real-time (استخدم أداة التشخيص)</li>
                <li>تحقق من صلاحيات قاعدة البيانات للجداول</li>
                <li>استخدم الإصلاح الطارئ للـ Real-time إذا لزم الأمر</li>
                <li>تأكد من وجود جدول notifications في قاعدة البيانات</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">أدوات إضافية:</h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/realtime-emergency')}
                  className="text-xs"
                >
                  إصلاح Real-time الطارئ
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/realtime-diagnostic-page')}
                  className="text-xs"
                >
                  تشخيص Real-time الشامل
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/admin-dashboard')}
                  className="text-xs"
                >
                  لوحة الإدارة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NotificationTestPage;
