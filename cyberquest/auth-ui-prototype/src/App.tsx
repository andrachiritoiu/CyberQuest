import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthLayout } from './components/AuthLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AccountPage } from './pages/AccountPage';

export function App() {
  return <AuthProvider><AuthRoutes /></AuthProvider>;
}

function AuthRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    document.title = `${location.pathname === '/account' ? 'My account' : location.pathname === '/register' ? 'Create account' : 'Sign in'} · CyberQuest`;
    main.current?.focus();
  }, [location.pathname]);
  return <AuthLayout>
    <main className="form-region" id="main-content" ref={main} tabIndex={-1}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/account" replace /> : <LoginPage />} />
        <Route path="/register" element={user ? <Navigate to="/account" replace /> : <RegisterPage />} />
        <Route path="/account" element={loading ? <p role="status">Checking session…</p> : user ? <AccountPage /> : <Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </main>
  </AuthLayout>;
}
