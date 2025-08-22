import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface StoreGuardProps {
  children: React.ReactNode;
}

export const StoreGuard: React.FC<StoreGuardProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const checkStoreAuth = () => {
      const storeAuth = localStorage.getItem('storeAuth');
      console.log('🔒 StoreGuard: Checking authentication...', { hasAuth: !!storeAuth, currentPath: location.pathname });

      if (!storeAuth) {
        console.log('❌ StoreGuard: No store authentication found, redirecting to login');
        navigate('/store-login-space9003', { replace: true });
        return;
      }

      try {
        const storeData = JSON.parse(storeAuth);
        if (!storeData.id || !storeData.name) {
          console.log('❌ StoreGuard: Invalid store authentication data, redirecting to login');
          localStorage.removeItem('storeAuth'); // Clear invalid data
          navigate('/store-login-space9003', { replace: true });
          return;
        }

        console.log('✅ StoreGuard: Valid store authentication found', { storeId: storeData.id, storeName: storeData.name });
      } catch (error) {
        console.error('❌ StoreGuard: Error parsing store authentication, redirecting to login', error);
        localStorage.removeItem('storeAuth'); // Clear corrupted data
        navigate('/store-login-space9003', { replace: true });
        return;
      }
    };

    checkStoreAuth();
  }, [navigate, location.pathname]);

  // Check authentication on component mount
  const storeAuth = localStorage.getItem('storeAuth');
  if (!storeAuth) {
    return null; // Don't render anything while redirecting
  }

  try {
    const storeData = JSON.parse(storeAuth);
    if (!storeData.id || !storeData.name) {
      return null;
    }
  } catch (error) {
    return null;
  }

  return <>{children}</>;
};
