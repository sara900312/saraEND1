import React, { useState, useEffect, useRef } from 'react';
import { Bell, BellRing, X, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { ArabicText } from '@/components/ui/arabic-text';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Notification {
  id: string;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
  type: 'order_assigned' | 'order_reminder' | 'system' | 'general';
  order_id?: string;
  order_code?: string;
}

interface EnhancedStoreNotificationBellProps {
  storeId: string;
  refreshInterval?: number; // بالثواني، افتراضي 30 ثانية
  enablePolling?: boolean; // تفعيل polling كـ fallback
}

export const EnhancedStoreNotificationBell: React.FC<EnhancedStoreNotificationBellProps> = ({ 
  storeId, 
  refreshInterval = 30,
  enablePolling = true
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'reconnecting'>('disconnected');
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  
  // إنشاء جلسة فريدة لهذا التحميل للصفحة
  const sessionId = useRef(Date.now().toString()).current;
  
  // وقت تحميل الصفحة + هامش أمان 2 ثانية
  const pageLoadTime = useRef(new Date(Date.now() + 2000)).current;
  
  // تتبع الإشعارات المعروضة في هذه الجلسة فقط (في الذاكرة)
  const shownInThisSession = useRef(new Set<string>()).current;
  
  // مراجع لتنظيف subscriptions و timers
  const channelRef = useRef<any>(null);
  const pollingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // تتبع الإشعارات المعروضة عبر الجلسات (localStorage)
  const [persistentShownNotifications, setPersistentShownNotifications] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(`store-${storeId}-browser-notifications-shown`);
      if (stored) {
        const data = JSON.parse(stored);
        // احتفظ بالإشعارات من آخر 3 ساعات فقط
        const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
        const recentNotifications = new Set<string>();
        
        Object.entries(data).forEach(([notificationId, timestamp]) => {
          if (typeof timestamp === 'number' && timestamp > threeHoursAgo) {
            recentNotifications.add(notificationId);
          }
        });
        
        return recentNotifications;
      }
    } catch (error) {
      console.warn('Error loading shown notifications from localStorage:', error);
    }
    return new Set();
  });

  // حفظ الإشعارات المعروضة مع timestamps
  const savePersistentShownNotifications = (shown: Set<string>) => {
    try {
      const dataWithTimestamps: Record<string, number> = {};
      shown.forEach(id => {
        dataWithTimestamps[id] = Date.now();
      });
      localStorage.setItem(`store-${storeId}-browser-notifications-shown`, JSON.stringify(dataWithTimestamps));
    } catch (error) {
      console.warn('Failed to save shown notifications to localStorage:', error);
    }
  };

  // جلب الإشعارات من قاعدة البيانات مع error handling محسن
  const fetchNotifications = async (showLoading = true) => {
    try {
      if (showLoading) setIsLoading(true);
      
      console.log(`📱 Fetching notifications for store ${storeId}...`);
      
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', storeId)
        .eq('recipient_type', 'store')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) {
        console.error('❌ Error fetching store notifications:', {
          message: error.message || String(error),
          code: error.code,
          details: error.details,
          hint: error.hint,
          storeId: storeId
        });
        
        // في حالة خطأ قاعدة البيانات، حاول مرة أخرى بعد 10 ثوان
        if (enablePolling) {
          console.log('🔄 Will retry fetching in 10 seconds...');
          setTimeout(() => fetchNotifications(false), 10000);
        }
        return;
      }

      if (data) {
        console.log(`📱 Fetched ${data.length} notifications for store ${storeId} (session: ${sessionId})`);
        setNotifications(data);
        const unread = data.filter(n => !n.read).length;
        setUnreadCount(unread);
        setLastFetch(new Date());
        setConnectionStatus('connected');
      }
    } catch (error) {
      console.error('❌ Exception fetching store notifications:', {
        message: error instanceof Error ? error.message : String(error),
        storeId: storeId
      });
      
      setConnectionStatus('disconnected');
      
      // في حالة خطأ شبكة، حاول مرة أخرى
      if (enablePolling) {
        console.log('🔄 Network error, will retry in 15 seconds...');
        setTimeout(() => fetchNotifications(false), 15000);
      }
    } finally {
      if (showLoading) setIsLoading(false);
    }
  };

  // تحديث الإشعار كمقروء
  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (!error) {
        setNotifications(prev => 
          prev.map(n => 
            n.id === notificationId ? { ...n, read: true } : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // تحديد لون الإشعار حسب النوع
  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'order_assigned':
        return 'border-blue-200 bg-blue-50';
      case 'order_reminder':
        return 'border-orange-200 bg-orange-50';
      case 'system':
        return 'border-red-200 bg-red-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  // تحديد أيقونة النوع
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'order_assigned':
        return '📦';
      case 'order_reminder':
        return '⏰';
      case 'system':
        return '🚨';
      default:
        return '📢';
    }
  };

  // دالة محسنة لإظهار Browser Notification مع فحص صارم
  const showBrowserNotification = (notification: Notification) => {
    // تحقق أساسي من دعم البراوزر والإذن
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      console.log(`🚫 Browser notifications not supported/granted for ${notification.id}`);
      return;
    }
    
    // فحص صارم للوقت: يجب أن يكون الإشعار حديث (بعد تحميل الصفحة + هامش أمان)
    const notificationTime = new Date(notification.created_at).getTime();
    const pageLoadTimestamp = pageLoadTime.getTime();
    const isAfterPageLoad = notificationTime > pageLoadTimestamp;
    
    // فحص التكرار في الجلسة الحالية
    const shownInSession = shownInThisSession.has(notification.id);
    
    // فحص التكرار عبر الجلسات
    const shownPersistently = persistentShownNotifications.has(notification.id);
    
    // منع العرض في أي من هذه الحالات
    if (!isAfterPageLoad || shownInSession || shownPersistently) {
      console.log(`🚫 Browser notification blocked for ${notification.id}:`, {
        sessionId,
        isAfterPageLoad,
        shownInSession,
        shownPersistently,
        notificationTime: new Date(notificationTime).toISOString(),
        pageLoadTime: pageLoadTime.toISOString(),
        timeDifferenceMs: notificationTime - pageLoadTimestamp
      });
      return;
    }
    
    // إظهار الإشعار
    try {
      const tagKey = `store-${storeId}-${notification.id}`;

      const browserNotification = new Notification(notification.title || 'إشعار جديد', {
        body: notification.message,
        icon: '/favicon.ico',
        tag: tagKey,
        requireInteraction: false,
        renotify: false,
        silent: false
      });
      
      // تسجيل الإشعار كمعروض في الجلسة الحالية
      shownInThisSession.add(notification.id);
      
      // تسجيل الإشعار كمعروض عبر الجلسات
      const updatedPersistent = new Set(persistentShownNotifications);
      updatedPersistent.add(notification.id);
      setPersistentShownNotifications(updatedPersistent);
      savePersistentShownNotifications(updatedPersistent);
      
      console.log(`✅ Browser notification shown for ${notification.id} (session: ${sessionId})`);
      
      // إغلاق الإشعار تلقائياً بعد 6 ثوانٍ
      setTimeout(() => {
        browserNotification.close();
      }, 6000);
      
    } catch (error) {
      console.error('Error showing browser notification:', error);
    }
  };

  // إعداد Real-time subscription مع error handling محسن
  const setupRealtimeSubscription = () => {
    if (!storeId) return;

    console.log(`📡 Setting up realtime subscription for store ${storeId} (session: ${sessionId})`);

    // تنظيف الاتصال السابق إن وجد
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`store-notifications-enhanced-${storeId}-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${storeId}`
        },
        (payload) => {
          console.log(`🔔 Realtime notification received (session: ${sessionId}):`, payload);

          const newNotification = payload.new as Notification;

          if (newNotification) {
            // إضافة للقائمة مع منع التكرار
            setNotifications(prev => {
              const exists = prev.some(n => n.id === newNotification.id);
              if (exists) {
                console.log(`🚫 Duplicate notification in list prevented: ${newNotification.id}`);
                return prev;
              }

              console.log(`📝 Adding notification to list: ${newNotification.id}`);
              return [newNotification, ...prev].slice(0, 20);
            });

            // تحديث العدد
            if (!newNotification.read) {
              setUnreadCount(prev => prev + 1);
            }
            
            // إظهار Browser Notification مع الفحص الصارم
            showBrowserNotification(newNotification);
            
            setConnectionStatus('connected');
          }
        }
      )
      .subscribe((status) => {
        console.log(`📡 Realtime subscription status for ${storeId} (session: ${sessionId}):`, status);
        
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected');
          console.log('✅ Realtime connected successfully');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionStatus('disconnected');
          console.log('❌ Realtime connection failed, falling back to polling');
          
          // تفعيل polling كـ fallback
          if (enablePolling) {
            startPolling();
          }
          
          // محاولة إعادة الاتصال بعد 10 ثوان
          reconnectTimerRef.current = setTimeout(() => {
            console.log('🔄 Attempting to reconnect realtime...');
            setConnectionStatus('reconnecting');
            setupRealtimeSubscription();
          }, 10000);
        } else if (status === 'CLOSED') {
          setConnectionStatus('disconnected');
          console.log('🔌 Realtime connection closed');
        }
      });

    channelRef.current = channel;
  };

  // إعداد polling كـ fallback
  const startPolling = () => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
    }

    console.log(`⏰ Starting polling fallback for store ${storeId} (interval: ${refreshInterval}s)`);
    
    pollingTimerRef.current = setInterval(() => {
      console.log('🔄 Polling for notifications...');
      fetchNotifications(false);
    }, refreshInterval * 1000);
  };

  // طلب إذن الإشعارات
  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      console.log('🔔 Notification permission:', permission);
    }
  };

  // التحديث اليدوي
  const handleManualRefresh = () => {
    console.log('🔄 Manual refresh triggered');
    fetchNotifications(true);
  };

  // جلب الإشعارات عند التحميل
  useEffect(() => {
    if (!storeId) return;

    console.log(`🚀 Enhanced store notification bell initialized for ${storeId} (session: ${sessionId}, pageLoad: ${pageLoadTime.toISOString()})`);
    
    // طلب إذن الإشعارات
    requestNotificationPermission();
    
    // جلب الإشعارات أولاً
    fetchNotifications();
    
    // إعداد realtime subscription
    setupRealtimeSubscription();
    
    // بدء polling إذا كان مفعل
    if (enablePolling) {
      startPolling();
    }

    // تنظيف عند unmount
    return () => {
      console.log(`🧹 Cleanup for enhanced store ${storeId} (session: ${sessionId})`);
      
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current);
      }
      
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
    };
  }, [storeId]); // إزالة dependencies الأخرى لمنع إعادة الإنشاء

  // عرض حالة الاتصال
  const getConnectionIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Wifi className="h-3 w-3 text-green-500" />;
      case 'disconnected':
        return <WifiOff className="h-3 w-3 text-red-500" />;
      case 'reconnecting':
        return <RefreshCw className="h-3 w-3 text-yellow-500 animate-spin" />;
      default:
        return <WifiOff className="h-3 w-3 text-gray-500" />;
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          {unreadCount > 0 ? (
            <BellRing className="h-5 w-5 text-orange-500" />
          ) : (
            <Bell className="h-5 w-5 text-muted-foreground" />
          )}
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
          
          {/* مؤشر حالة الاتصال */}
          <div className="absolute -bottom-1 -right-1">
            {getConnectionIcon()}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <ArabicText as={CardTitle} className="text-lg">الإشعارات</ArabicText>
                <ArabicText as={CardDescription} className="flex items-center gap-2">
                  {unreadCount > 0 ? `${unreadCount} إشعار غير مقروء` : 'جميع الإشعارات مقروءة'}
                  {getConnectionIcon()}
                  <span className="text-xs">
                    {connectionStatus === 'connected' && 'متصل'}
                    {connectionStatus === 'disconnected' && 'غير متصل'}
                    {connectionStatus === 'reconnecting' && 'يعيد الاتصال'}
                  </span>
                </ArabicText>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleManualRefresh}
                  disabled={isLoading}
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {lastFetch && (
              <div className="text-xs text-muted-foreground">
                آخر تحديث: {formatDistanceToNow(lastFetch, { addSuffix: true, locale: ar })}
              </div>
            )}
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {isLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  <ArabicText>جاري التحميل...</ArabicText>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <ArabicText>لا توجد إشعارات</ArabicText>
                  {connectionStatus === 'disconnected' && (
                    <div className="mt-2 text-xs text-red-500">
                      <ArabicText>غير متصل - اضغط على زر التحديث</ArabicText>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-accent/50 cursor-pointer transition-colors ${
                        !notification.read ? 'bg-blue-50 border-r-4 border-blue-500' : ''
                      }`}
                      onClick={() => !notification.read && markAsRead(notification.id)}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg">{getTypeIcon(notification.type)}</span>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <h4 className={`text-sm font-medium ${
                              !notification.read ? 'text-blue-900' : 'text-foreground'
                            }`}>
                              <ArabicText>{notification.title || 'إشعار'}</ArabicText>
                            </h4>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                          <ArabicText className="text-sm text-muted-foreground leading-relaxed">
                            {notification.message}
                          </ArabicText>
                          {notification.order_code && (
                            <p className="text-xs text-blue-600 font-medium">
                              الطلب: {notification.order_code}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(notification.created_at), {
                              addSuffix: true,
                              locale: ar
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
};
