import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const checkAdminAuth = () => {
      const adminAuth = localStorage.getItem('adminAuth');
      console.log('🔒 AdminGuard: Checking authentication...', { adminAuth, currentPath: location.pathname });

      if (!adminAuth || adminAuth !== 'true') {
        console.log('��� AdminGuard: No valid admin authentication found, redirecting to login');
        navigate('/admin-login', { replace: true });
        return;
      }

      console.log('✅ AdminGuard: Valid admin authentication found');
    };

    checkAdminAuth();
  }, [navigate, location.pathname]);

  // Check authentication on component mount
  const adminAuth = localStorage.getItem('adminAuth');
  if (!adminAuth || adminAuth !== 'true') {
    return null; // Don't render anything while redirecting
  }

  return <>{children}</>;
};
