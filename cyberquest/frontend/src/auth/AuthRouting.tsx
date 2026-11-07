import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { AuthLayout } from './components/AuthLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import './auth.css';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center text-aqua-300" role="status">Se verifică sesiunea…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export function AuthScreen({ register = false }: { register?: boolean }) {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;
  return <div className="cq-auth"><AuthLayout>
    <main id="main-content" className="form-region">{register ? <RegisterPage /> : <LoginPage />}</main>
  </AuthLayout></div>;
}
