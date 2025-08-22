import { useEffect, useState, useCallback, useRef } from 'react';
import useRealtimeChannelsEnhanced from './useRealtimeChannelsEnhanced';
import { RealtimeFallbackService, createRealtimeFallback } from '@/services/realtimeFallbackService';

interface OrderUpdatePayload {
  orderId: string;
  type: 'new_order' | 'status_change' | 'assignment' | 'store_response';
  storeId?: string;
  status?: string;
  customer_name?: string;
  order_code?: string;
  data?: any;
}

interface NotificationUpdatePayload {
  recipient_type: 'admin' | 'store' | 'customer';
  message: string;
  order_id?: string;
  store_id?: string;
  notification_type?: string;
  data?: any;
}

interface UseRealtimeWithFallbackOptions {
  onOrderUpdate?: (payload: OrderUpdatePayload) => void;
  onNotificationUpdate?: (payload: NotificationUpdatePayload) => void;
  enableLogging?: boolean;
  fallbackEnabled?: boolean;
  fallbackPollInterval?: number;
  maxRetries?: number;
  fallbackAfterErrors?: number;
}

export const useRealtimeWithFallback = (options: UseRealtimeWithFallbackOptions = {}) => {
  const {
    onOrderUpdate,
    onNotificationUpdate,
    enableLogging = true,
    fallbackEnabled = true,
    fallbackPollInterval = 5000, // 5 seconds
    maxRetries = 3,
    fallbackAfterErrors = 2
  } = options;

  const [fallbackActive, setFallbackActive] = useState(false);
  const [connectionMode, setConnectionMode] = useState<'realtime' | 'fallback' | 'failed'>('realtime');
  const [errorCount, setErrorCount] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  
  const fallbackServiceRef = useRef<RealtimeFallbackService | null>(null);
  const errorCountRef = useRef(0);

  // Enhanced real-time hook
  const {
    channelStatus,
    isConnected,
    hasErrors,
    retryAllConnections,
    sendOrderUpdate,
    sendNotificationUpdate
  } = useRealtimeChannelsEnhanced({
    onOrderUpdate,
    onNotificationUpdate,
    enableLogging,
    maxRetries
  });

  const handleFallbackUpdate = useCallback((type: 'orders' | 'notifications', data: any) => {
    if (enableLogging) {
      console.log(`📡 Fallback update (${type}):`, data);
    }
    
    if (type === 'orders' && onOrderUpdate) {
      onOrderUpdate(data);
    } else if (type === 'notifications' && onNotificationUpdate) {
      onNotificationUpdate(data);
    }
  }, [onOrderUpdate, onNotificationUpdate, enableLogging]);

  const handleFallbackError = useCallback((error: string) => {
    console.error('❌ Fallback service error:', error);
    setLastError(error);
    setErrorCount(prev => prev + 1);
  }, []);

  const startFallbackService = useCallback(() => {
    if (!fallbackEnabled || fallbackServiceRef.current?.isRunning()) {
      return;
    }

    console.log('🔄 Starting fallback service due to Real-time connection issues...');
    
    fallbackServiceRef.current = createRealtimeFallback({
      pollInterval: fallbackPollInterval,
      maxRetries,
      onUpdate: handleFallbackUpdate,
      onError: handleFallbackError
    });

    fallbackServiceRef.current.start();
    setFallbackActive(true);
    setConnectionMode('fallback');
  }, [fallbackEnabled, fallbackPollInterval, maxRetries, handleFallbackUpdate, handleFallbackError]);

  const stopFallbackService = useCallback(() => {
    if (fallbackServiceRef.current?.isRunning()) {
      console.log('🛑 Stopping fallback service...');
      fallbackServiceRef.current.stop();
      setFallbackActive(false);
    }
  }, []);

  const switchToFallback = useCallback(() => {
    if (fallbackEnabled) {
      stopFallbackService();
      startFallbackService();
    }
  }, [fallbackEnabled, stopFallbackService, startFallbackService]);

  const retryRealtimeConnection = useCallback(() => {
    console.log('🔄 Attempting to restore Real-time connection...');
    errorCountRef.current = 0;
    setErrorCount(0);
    setLastError(null);
    
    // Stop fallback if running
    stopFallbackService();
    
    // Retry real-time connections
    retryAllConnections();
    setConnectionMode('realtime');
  }, [stopFallbackService, retryAllConnections]);

  // Monitor real-time connection status
  useEffect(() => {
    if (hasErrors) {
      errorCountRef.current++;
      setErrorCount(errorCountRef.current);
      
      const errorMessage = `Real-time connection error (${errorCountRef.current}/${fallbackAfterErrors})`;
      setLastError(errorMessage);
      
      if (enableLogging) {
        console.warn(`⚠️ ${errorMessage}`);
      }

      // Switch to fallback after threshold
      if (errorCountRef.current >= fallbackAfterErrors && fallbackEnabled) {
        console.log(`🔄 Switching to fallback mode after ${fallbackAfterErrors} errors`);
        switchToFallback();
      }
    } else if (isConnected) {
      // Real-time is working, stop fallback if running
      if (fallbackServiceRef.current?.isRunning()) {
        console.log('✅ Real-time connection restored, stopping fallback service');
        stopFallbackService();
        setConnectionMode('realtime');
      }
      
      // Reset error count
      if (errorCountRef.current > 0) {
        errorCountRef.current = 0;
        setErrorCount(0);
        setLastError(null);
      }
    }
  }, [hasErrors, isConnected, fallbackAfterErrors, fallbackEnabled, enableLogging, switchToFallback, stopFallbackService]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (fallbackServiceRef.current?.isRunning()) {
        fallbackServiceRef.current.stop();
      }
    };
  }, []);

  // Determine overall connection status
  const getOverallStatus = (): 'connected' | 'degraded' | 'disconnected' | 'error' => {
    if (isConnected && !fallbackActive) {
      return 'connected';
    } else if (fallbackActive && !hasErrors) {
      return 'degraded';
    } else if (fallbackActive || isConnected) {
      return 'degraded';
    } else {
      return 'disconnected';
    }
  };

  return {
    // Connection status
    channelStatus,
    isConnected,
    fallbackActive,
    connectionMode,
    overallStatus: getOverallStatus(),
    errorCount,
    lastError,
    
    // Control functions
    retryRealtimeConnection,
    switchToFallback,
    
    // Send functions (work with both real-time and fallback)
    sendOrderUpdate: isConnected ? sendOrderUpdate : undefined,
    sendNotificationUpdate: isConnected ? sendNotificationUpdate : undefined,
    
    // Status info
    fallbackService: fallbackServiceRef.current,
    diagnosticInfo: {
      realtimeChannels: channelStatus,
      fallbackStatus: fallbackServiceRef.current?.getStatus(),
      totalErrors: errorCount,
      lastError,
      mode: connectionMode
    }
  };
};

export default useRealtimeWithFallback;
