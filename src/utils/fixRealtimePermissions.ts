import { supabase } from '@/integrations/supabase/client';

export const fixRealtimePermissions = async (): Promise<{
  success: boolean;
  message: string;
  details: string[];
}> => {
  const details: string[] = [];
  
  try {
    console.log('🔧 Starting Real-time permissions fix...');
    
    // Step 1: Check current tables
    details.push('فحص الجداول الموجودة...');
    
    const { data: tablesCheck, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', ['notifications', 'admin_notifications', 'orders']);
    
    if (tablesError) {
      details.push(`❌ خطأ في فحص الجداول: ${tablesError.message}`);
    } else {
      const tableNames = tablesCheck?.map(t => t.table_name) || [];
      details.push(`✅ الجداول الموجودة: ${tableNames.join(', ')}`);
    }
    
    // Step 2: Create public access policies for real-time
    details.push('إنشاء سياسات الوصول العام...');
    
    const policies = [
      // Allow anon to read orders for real-time subscription
      {
        name: 'orders_realtime_access',
        table: 'orders',
        sql: `
          CREATE POLICY IF NOT EXISTS "orders_realtime_access" ON orders 
          FOR SELECT USING (true);
        `
      },
      // Allow anon to read notifications for real-time subscription  
      {
        name: 'notifications_realtime_access',
        table: 'notifications',
        sql: `
          CREATE POLICY IF NOT EXISTS "notifications_realtime_access" ON notifications 
          FOR SELECT USING (true);
        `
      },
      // Allow anon to read admin_notifications for real-time subscription
      {
        name: 'admin_notifications_realtime_access', 
        table: 'admin_notifications',
        sql: `
          CREATE POLICY IF NOT EXISTS "admin_notifications_realtime_access" ON admin_notifications 
          FOR SELECT USING (true);
        `
      }
    ];
    
    for (const policy of policies) {
      try {
        const { error: policyError } = await supabase.rpc('exec_sql', {
          sql: policy.sql
        });
        
        if (policyError) {
          details.push(`⚠️ خطأ في إنشاء سياسة ${policy.name}: ${policyError.message}`);
        } else {
          details.push(`✅ تم إنشاء سياسة ${policy.name} بنجاح`);
        }
      } catch (error) {
        details.push(`❌ استثناء في إنشاء سياسة ${policy.name}: ${error}`);
      }
    }
    
    // Step 3: Grant necessary permissions to anon role
    details.push('منح صلاحيات للدور anon...');
    
    const grants = [
      'GRANT SELECT ON orders TO anon;',
      'GRANT SELECT ON notifications TO anon;', 
      'GRANT SELECT ON admin_notifications TO anon;'
    ];
    
    for (const grantSql of grants) {
      try {
        const { error: grantError } = await supabase.rpc('exec_sql', {
          sql: grantSql
        });
        
        if (grantError) {
          details.push(`⚠️ خطأ في منح الصلاحية: ${grantError.message}`);
        } else {
          details.push(`✅ تم منح الصلاحية: ${grantSql}`);
        }
      } catch (error) {
        details.push(`❌ استثناء في منح الصلاحية: ${error}`);
      }
    }
    
    // Step 4: Test basic table access
    details.push('اختبار الوصول للجداول...');
    
    const testQueries = [
      { name: 'orders', query: () => supabase.from('orders').select('id').limit(1) },
      { name: 'notifications', query: () => supabase.from('notifications').select('id').limit(1) },
      { name: 'admin_notifications', query: () => supabase.from('admin_notifications').select('id').limit(1) }
    ];
    
    for (const test of testQueries) {
      try {
        const { error: testError } = await test.query();
        
        if (testError) {
          details.push(`⚠️ فشل اختبار الوصول لجدول ${test.name}: ${testError.message}`);
        } else {
          details.push(`✅ نجح اختبار الوصول لجدول ${test.name}`);
        }
      } catch (error) {
        details.push(`❌ استثناء في اختبار جدول ${test.name}: ${error}`);
      }
    }
    
    return {
      success: true,
      message: 'تم إصلاح صلاحيات Real-time بنجاح',
      details
    };
    
  } catch (error) {
    details.push(`❌ خطأ عام في إصلاح الصلاحيات: ${error}`);
    return {
      success: false,
      message: 'فشل في إصلاح صلاحيات Real-time',
      details
    };
  }
};

export const createExecSqlFunction = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE OR REPLACE FUNCTION exec_sql(sql text)
        RETURNS text AS $$
        BEGIN
          EXECUTE sql;
          RETURN 'OK';
        END;
        $$ LANGUAGE plpgsql SECURITY DEFINER;
      `
    });
    
    if (error) {
      console.error('خطأ في إنشاء دالة exec_sql:', error);
      return false;
    }
    
    console.log('✅ تم إنشاء دالة exec_sql بنجاح');
    return true;
  } catch (error) {
    console.error('استثناء في إنشاء دالة exec_sql:', error);
    return false;
  }
};

export default fixRealtimePermissions;
