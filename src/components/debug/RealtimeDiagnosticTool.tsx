import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { Wifi, WifiOff, RefreshCw, CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react';

interface DiagnosticResult {
  category: string;
  test: string;
  status: 'success' | 'error' | 'warning' | 'info';
  message: string;
  details?: any;
}

interface ConnectionTest {
  database: boolean;
  auth: boolean;
  realtime: boolean;
  tables: { [key: string]: boolean };
  permissions: { [key: string]: boolean };
}

export const RealtimeDiagnosticTool: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [connectionTest, setConnectionTest] = useState<ConnectionTest | null>(null);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const addResult = (result: DiagnosticResult) => {
    setResults(prev => [...prev, result]);
  };

  const getStatusIcon = (status: DiagnosticResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      default:
        return <Loader2 className="w-4 h-4 text-blue-600" />;
    }
  };

  const getStatusColor = (status: DiagnosticResult['status']) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const testDatabaseConnection = async (): Promise<boolean> => {
    try {
      addResult({
        category: 'Database',
        test: 'اختبار الاتصال بقاعدة البيانات',
        status: 'info',
        message: 'جاري اختبار الاتصال...'
      });

      const { data, error } = await supabase.from('orders').select('count').limit(1);
      
      if (error) {
        addResult({
          category: 'Database',
          test: 'اختبار الاتصال بقاعدة البيانات',
          status: 'error',
          message: `فشل الاتصال: ${error.message}`,
          details: error
        });
        return false;
      }

      addResult({
        category: 'Database',
        test: 'اختبار الاتصال بقاعدة البيانات',
        status: 'success',
        message: 'نجح الاتصال بقاعدة البيانات'
      });
      return true;
    } catch (error) {
      addResult({
        category: 'Database',
        test: 'اختبار الاتصال بقاعدة البيانات',
        status: 'error',
        message: `خطأ في الاتصال: ${error}`,
        details: error
      });
      return false;
    }
  };

  const testAuthConnection = async (): Promise<boolean> => {
    try {
      addResult({
        category: 'Authentication',
        test: 'اختبار المصادقة',
        status: 'info',
        message: 'جاري فحص حالة المصادقة...'
      });

      const { data: session, error } = await supabase.auth.getSession();
      
      if (error) {
        addResult({
          category: 'Authentication',
          test: 'اختبار المصادقة',
          status: 'warning',
          message: `تحذير في المصادقة: ${error.message}`,
          details: error
        });
        return false;
      }

      addResult({
        category: 'Authentication',
        test: 'اختبار المصادقة',
        status: session.session ? 'success' : 'warning',
        message: session.session ? 'المستخدم مسجل الدخول' : 'لا يوجد جلسة نشطة (ستستخدم الصلاحية العامة)'
      });
      return true;
    } catch (error) {
      addResult({
        category: 'Authentication',
        test: 'اختبار المصادقة',
        status: 'error',
        message: `خطأ في المصادقة: ${error}`,
        details: error
      });
      return false;
    }
  };

  const testTableAccess = async (tableName: string): Promise<boolean> => {
    try {
      addResult({
        category: 'Tables',
        test: `اختبار الوصول للجدول ${tableName}`,
        status: 'info',
        message: `جاري اختبار قراءة الجدول ${tableName}...`
      });

      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(1);
      
      if (error) {
        addResult({
          category: 'Tables',
          test: `اختبار الوصول للجدول ${tableName}`,
          status: 'error',
          message: `فشل في قراءة الجدول ${tableName}: ${error.message}`,
          details: error
        });
        return false;
      }

      addResult({
        category: 'Tables',
        test: `اختبار الوصول للجدول ${tableName}`,
        status: 'success',
        message: `نجح الوصول للجدول ${tableName}`
      });
      return true;
    } catch (error) {
      addResult({
        category: 'Tables',
        test: `اختبار الوصول للجدول ${tableName}`,
        status: 'error',
        message: `خطأ في الوصول للجدول ${tableName}: ${error}`,
        details: error
      });
      return false;
    }
  };

  const testRealtimeConnection = async (): Promise<boolean> => {
    return new Promise((resolve) => {
      addResult({
        category: 'Realtime',
        test: 'اختبار Real-time',
        status: 'info',
        message: 'جاري اختبار اتصال Real-time...'
      });

      const testChannelName = `diagnostic-test-${Date.now()}`;
      const testChannel = supabase.channel(testChannelName);
      
      let resolved = false;
      
      // Timeout after 10 seconds
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          addResult({
            category: 'Realtime',
            test: 'اختبار Real-time',
            status: 'error',
            message: 'انتهت مهلة انتظار اتصال Real-time (10 ثواني)'
          });
          supabase.removeChannel(testChannel);
          resolve(false);
        }
      }, 10000);

      testChannel.subscribe((status) => {
        if (resolved) return;

        if (status === 'SUBSCRIBED') {
          resolved = true;
          clearTimeout(timeout);
          addResult({
            category: 'Realtime',
            test: 'اختبار Real-time',
            status: 'success',
            message: 'نجح اتصال Real-time'
          });
          supabase.removeChannel(testChannel);
          resolve(true);
        } else if (status === 'CHANNEL_ERROR') {
          resolved = true;
          clearTimeout(timeout);
          addResult({
            category: 'Realtime',
            test: 'اختبار Real-time',
            status: 'error',
            message: 'فشل اتصال Real-time: CHANNEL_ERROR'
          });
          supabase.removeChannel(testChannel);
          resolve(false);
        } else if (status === 'TIMED_OUT') {
          resolved = true;
          clearTimeout(timeout);
          addResult({
            category: 'Realtime',
            test: 'اختبار Real-time',
            status: 'error',
            message: 'فشل اتصال Real-time: TIMED_OUT'
          });
          supabase.removeChannel(testChannel);
          resolve(false);
        }
      });
    });
  };

  const runFullDiagnostic = async () => {
    setIsRunning(true);
    setResults([]);
    setConnectionTest(null);

    try {
      // Test database connection
      const dbSuccess = await testDatabaseConnection();
      
      // Test authentication
      const authSuccess = await testAuthConnection();
      
      // Test table access
      const tables = ['orders', 'notifications', 'stores', 'products'];
      const tableResults: { [key: string]: boolean } = {};
      
      for (const table of tables) {
        tableResults[table] = await testTableAccess(table);
      }
      
      // Test realtime connection
      const realtimeSuccess = await testRealtimeConnection();
      
      // Generate recommendations
      if (!dbSuccess) {
        addResult({
          category: 'Recommendations',
          test: 'توصيات الإصلاح',
          status: 'error',
          message: 'تحقق من إعدادات Supabase URL والمفاتيح في ملف client.ts'
        });
      }
      
      if (!realtimeSuccess) {
        addResult({
          category: 'Recommendations',
          test: 'توصيات الإصلاح',
          status: 'warning',
          message: 'تأكد من تفعيل Real-time في مشروع Supabase والصلاحيات المناسبة للجداول'
        });
      }
      
      if (!tableResults.notifications) {
        addResult({
          category: 'Recommendations',
          test: 'توصيات الإصلاح',
          status: 'warning',
          message: 'تحقق من وجود جدول notifications وتفعيل Real-time له'
        });
      }

      setConnectionTest({
        database: dbSuccess,
        auth: authSuccess,
        realtime: realtimeSuccess,
        tables: tableResults,
        permissions: tableResults
      });

    } catch (error) {
      addResult({
        category: 'System',
        test: 'فحص شامل',
        status: 'error',
        message: `خطأ في الفحص الشامل: ${error}`,
        details: error
      });
    } finally {
      setIsRunning(false);
      setLastRun(new Date());
    }
  };

  const clearResults = () => {
    setResults([]);
    setConnectionTest(null);
    setLastRun(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wifi className="w-5 h-5" />
            أداة تشخيص Real-time
          </CardTitle>
          <CardDescription>
            فح�� شامل لاتصالات قاعدة البيانات والـ Real-time وحل مشاكل CHANNEL_ERROR
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={runFullDiagnostic} 
              disabled={isRunning}
              className="flex items-center gap-2"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {isRunning ? 'جاري الفحص...' : 'تشغيل فحص شامل'}
            </Button>
            
            <Button 
              onClick={clearResults} 
              variant="outline"
              disabled={isRunning}
            >
              مسح النتائج
            </Button>
          </div>

          {lastRun && (
            <div className="text-sm text-muted-foreground">
              آخر فحص: {lastRun.toLocaleString('ar-EG')}
            </div>
          )}

          {connectionTest && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                {connectionTest.database ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
                <span className="text-sm">قاعدة البيانات</span>
              </div>
              
              <div className="flex items-center gap-2">
                {connectionTest.auth ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-yellow-600" />
                )}
                <span className="text-sm">المصادقة</span>
              </div>
              
              <div className="flex items-center gap-2">
                {connectionTest.realtime ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
                <span className="text-sm">Real-time</span>
              </div>
              
              <div className="flex items-center gap-2">
                {Object.values(connectionTest.tables).every(Boolean) ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-yellow-600" />
                )}
                <span className="text-sm">الجداول</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>نتائج الفحص</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {results.map((result, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  {getStatusIcon(result.status)}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className={getStatusColor(result.status)}>
                        {result.category}
                      </Badge>
                      <span className="text-sm font-medium">{result.test}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{result.message}</p>
                    {result.details && (
                      <details className="mt-2">
                        <summary className="text-xs cursor-pointer text-blue-600">
                          عرض ا��تفاصيل التقنية
                        </summary>
                        <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-auto">
                          {JSON.stringify(result.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick fixes */}
      <Card>
        <CardHeader>
          <CardTitle>حلول سريعة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>إذا كانت المشكلة CHANNEL_ERROR:</strong>
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                <li>تأكد من تفعيل Real-time في مشروع Supabase</li>
                <li>تحقق من وجود جدول notifications في قاعدة البيانات</li>
                <li>تأكد من صلاحيات RLS للدور anon على الجداول</li>
                <li>تحقق من صحة SUPABASE_URL و SUPABASE_PUBLISHABLE_KEY</li>
              </ul>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealtimeDiagnosticTool;
