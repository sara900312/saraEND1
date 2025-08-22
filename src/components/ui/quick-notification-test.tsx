import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { testStoreNotification, sendDirectNotification } from '@/services/fixOrderNotifications';
import { Bell, TestTube, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface QuickNotificationTestProps {
  storeId?: string;
  storeName?: string;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'link' | 'destructive' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showFullTest?: boolean;
}

export const QuickNotificationTest: React.FC<QuickNotificationTestProps> = ({
  storeId,
  storeName,
  className = '',
  variant = 'outline',
  size = 'sm',
  showFullTest = false
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleQuickTest = async () => {
    if (!storeId) {
      toast({
        title: "خطأ",
        description: "لا يوجد متجر محدد للاختبار",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      console.log(`🧪 Testing notification for store: ${storeId} (${storeName})`);
      
      const result = await sendDirectNotification({
        recipient_type: 'store',
        recipient_id: storeId,
        title: 'اختبار سريع للإشعارات',
        message: `هذا إشعار تجريبي سريع لمتجر ${storeName || 'المتجر'} تم إرساله في ${new Date().toLocaleString('ar')}`,
        order_id: undefined
      });
      
      if (result) {
        toast({
          title: "نجح الاختبار! ✅",
          description: `تم ��رسال إشعار تجريبي لمتجر "${storeName}" بنجاح`,
          variant: "default"
        });
      } else {
        toast({
          title: "فشل الاختبار ❌",
          description: `فشل في إرسال الإشعار لمتجر "${storeName}"`,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('❌ Quick test error:', error);
      toast({
        title: "خطأ في الاختبار",
        description: `حدث خطأ أثناء اختبار الإشعار: ${error}`,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFullTest = () => {
    navigate('/notification-test');
  };

  if (showFullTest) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button
          onClick={handleQuickTest}
          disabled={isLoading || !storeId}
          variant={variant}
          size={size}
          className="flex items-center gap-1"
        >
          {isLoading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Bell className="w-3 h-3" />
          )}
          {size !== 'icon' && (
            <span className="text-xs">
              {isLoading ? '��ختبار...' : 'اختبار سريع'}
            </span>
          )}
        </Button>
        
        <Button
          onClick={handleFullTest}
          variant="outline"
          size={size}
          className="flex items-center gap-1"
        >
          <TestTube className="w-3 h-3" />
          {size !== 'icon' && (
            <span className="text-xs">اختبار شامل</span>
          )}
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={handleQuickTest}
      disabled={isLoading || !storeId}
      variant={variant}
      size={size}
      className={`flex items-center gap-1 ${className}`}
      title={`اختبار إشعار سريع لمتجر ${storeName || 'المتجر'}`}
    >
      {isLoading ? (
        <Loader2 className="w-3 h-3 animate-spin" />
      ) : (
        <Bell className="w-3 h-3" />
      )}
      {size !== 'icon' && (
        <span className="text-xs">
          {isLoading ? 'اختبار...' : 'اختبار إشعار'}
        </span>
      )}
    </Button>
  );
};

// مكون لعرض حالة الإشعارات
export const NotificationStatus: React.FC<{
  storeId?: string;
  showTest?: boolean;
  className?: string;
}> = ({
  storeId,
  showTest = false,
  className = ''
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Badge variant="outline" className="text-xs">
        <Bell className="w-3 h-3 mr-1" />
        إشعارات
      </Badge>
      
      {showTest && storeId && (
        <QuickNotificationTest 
          storeId={storeId}
          variant="ghost"
          size="icon"
        />
      )}
    </div>
  );
};

export default QuickNotificationTest;
