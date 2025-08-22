// Service Worker لإدارة الإشعارات
self.addEventListener('push', e => {
  console.log('📩 Push received:', e);

  let data = {};
  if (e.data) {
    try {
      data = e.data.json();
    } catch (error) {
      console.error('❌ Error parsing push data:', error);
      data = { title: 'إشعار جديد', message: 'لديك إشعار جديد', order_id: null };
    }
  }

  const title = data.title || 'إشعار جديد';
  const orderTag = data.order_id ? `order-${data.order_id}` : `general-${Date.now()}`;
  const options = {
    body: data.message || 'لديك إشعار جديد',
    icon: '/icons/icon-192x192.svg',
    badge: '/icons/badge-72x72.svg',
    vibrate: [200, 100, 200],
    lang: 'ar',
    dir: 'auto',
    data: {
      url: data.url || '/',
      orderId: data.order_id,
      type: data.type
    },
    tag: orderTag,          // حماية من التكرار
    renotify: true,
    requireInteraction: true,
    actions: [
      { action: 'view', title: 'عرض الطلب', icon: '/icons/view.svg' },
      { action: 'dismiss', title: 'إغلاق', icon: '/icons/close.svg' }
    ]
  };

  e.waitUntil(
    self.registration.getNotifications({ tag: orderTag }).then(existing => {
      if (existing.length) {
        // تحديث الإشعار الحالي بدل إنشاء واحد جديد
        existing[0].close();
      }
      return self.registration.showNotification(title, options);
    })
  );
});

// عند الضغط على الإشعار
self.addEventListener('notificationclick', e => {
  console.log('🔔 Notification clicked:', e);
  e.notification.close();

  if (e.action === 'dismiss') return;

  const urlToOpen = e.notification.data?.url || '/';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      for (const client of windowClients) {
        if (client.url.includes(urlToOpen) && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(urlToOpen);
    })
  );
});

// عند إغلاق الإشعار
self.addEventListener('notificationclose', e => {
  console.log('❎ Notification closed:', e);
});

// تفعيل Service Worker
self.addEventListener('activate', event => {
  console.log('⚡ Service Worker activated');
  event.waitUntil(self.clients.claim());
});

// تنصيب Service Worker
self.addEventListener('install', event => {
  console.log('⚡ Service Worker installed');
  self.skipWaiting();
});
