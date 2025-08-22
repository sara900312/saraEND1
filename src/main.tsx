import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { notificationService } from './services/notificationService'
import { initializeOrderNotificationTriggers, startPeriodicReminders, cleanupNotificationSystems } from './utils/orderNotificationTrigger'

// Cleanup notification systems on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    cleanupNotificationSystems();
  });

  // Also cleanup on visibility change (when tab is closed/hidden)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cleanupNotificationSystems();
    }
  });
}

// Initialize notifications in the background after the app is rendered
function initializeNotifications() {
  // Use requestIdleCallback for better performance, fallback to setTimeout
  const init = async () => {
    try {
      // Only initialize if we're in a browser environment
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        await notificationService.registerServiceWorker();
        console.log('✅ Notification service initialized');
      }

      // Initialize store notification triggers (with duplicate prevention)
      const cleanupTriggers = initializeOrderNotificationTriggers();

      // Start periodic reminder system (with duplicate prevention)
      const cleanupReminders = startPeriodicReminders();

      console.log('✅ Store notification systems initialized');

      // Store cleanup functions for later use
      if (typeof window !== 'undefined') {
        (window as any).__notificationCleanup = () => {
          cleanupTriggers();
          cleanupReminders();
          cleanupNotificationSystems();
        };
      }
    } catch (error) {
      console.warn('⚠️ Failed to initialize notifications:', error);
    }
  };

  if ('requestIdleCallback' in window) {
    requestIdleCallback(init, { timeout: 2000 });
  } else {
    setTimeout(init, 1000);
  }
}

// Render the app immediately
createRoot(document.getElementById("root")!).render(<App />);

// Initialize notifications after the initial render
initializeNotifications();
