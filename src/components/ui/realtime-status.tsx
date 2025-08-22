import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Wifi, 
  WifiOff, 
  AlertTriangle, 
  RefreshCw, 
  Settings,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useRealtimeSimplified from '@/hooks/useRealtimeSimplified';

interface RealtimeStatusProps {
  showDetails?: boolean;
  showActions?: boolean;
  className?: string;
}

export const RealtimeStatus: React.FC<RealtimeStatusProps> = ({
  showDetails = false,
  showActions = false,
  className = ''
}) => {
  const navigate = useNavigate();
  
  const {
    connectionStatus,
    isConnected,
    hasErrors,
    errors,
    forceReconnect
  } = useRealtimeSimplified({
    enableLogging: false
  });

  const getOverallStatus = () => {
    if (isConnected) return 'connected';
    if (hasErrors) return 'error';
    if (connectionStatus.orders === 'connecting' || connectionStatus.notifications === 'connecting') {
      return 'connecting';
    }
    return 'disconnected';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'connecting':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-3 h-3" />;
      case 'connecting':
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case 'error':
        return <XCircle className="w-3 h-3" />;
      default:
        return <WifiOff className="w-3 h-3" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected':
        return 'متصل';
      case 'connecting':
        return 'جاري الاتصال';
      case 'error':
        return 'خطأ';
      default:
        return 'منقطع';
    }
  };

  const overallStatus = getOverallStatus();

  return (
    <div className={`space-y-2 ${className}`} dir="rtl">
      {/* Main Status */}
      <div className="flex items-center gap-2">
        <Badge className={`flex items-center gap-1 ${getStatusColor(overallStatus)}`}>
          {getStatusIcon(overallStatus)}
          <span className="text-xs">
            Real-time: {getStatusText(overallStatus)}
          </span>
        </Badge>
        
        {showActions && (
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={forceReconnect}
              className="h-6 px-2 text-xs"
              disabled={overallStatus === 'connecting'}
            >
              <RefreshCw className="w-3 h-3" />
            </Button>
            
            {hasErrors && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/realtime-emergency')}
                className="h-6 px-2 text-xs text-red-600 border-red-300"
              >
                <Settings className="w-3 h-3" />
                إصلاح
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Detailed Status */}
      {showDetails && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between p-2 border rounded">
            <span>الطلبات</span>
            <Badge className={getStatusColor(connectionStatus.orders)} variant="outline">
              {getStatusIcon(connectionStatus.orders)}
              <span className="mr-1">{getStatusText(connectionStatus.orders)}</span>
            </Badge>
          </div>
          
          <div className="flex items-center justify-between p-2 border rounded">
            <span>الإشعارات</span>
            <Badge className={getStatusColor(connectionStatus.notifications)} variant="outline">
              {getStatusIcon(connectionStatus.notifications)}
              <span className="mr-1">{getStatusText(connectionStatus.notifications)}</span>
            </Badge>
          </div>
        </div>
      )}

      {/* Error Messages */}
      {showDetails && errors.length > 0 && (
        <div className="space-y-1">
          {errors.slice(-2).map((error, index) => (
            <div key={index} className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
              {error}
            </div>
          ))}
        </div>
      )}

      {/* Emergency Notice */}
      {hasErrors && overallStatus === 'error' && (
        <div className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          <span>مشكلة في Real-time -</span>
          <button
            onClick={() => navigate('/realtime-emergency')}
            className="underline font-medium hover:no-underline"
          >
            تشغيل الإصلاح الطارئ
          </button>
        </div>
      )}
    </div>
  );
};

export default RealtimeStatus;
