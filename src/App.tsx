import {useCallback, useEffect, useState} from 'react';
import {MederaChatbot} from './components/MederaChatbot';
import {Toast, type ToastMessage} from './components/Toast';
import {I18nProvider} from './i18n/I18nContext';
import {apiRequest, getStoredToken, setStoredToken} from './lib/api';
import {DoctorDashboard} from './pages/DoctorDashboard';
import {LandingPage} from './pages/LandingPage';
import {LoginPage} from './pages/LoginPage';
import {PatientDashboard} from './pages/PatientDashboard';
import {PharmacistDashboard} from './pages/PharmacistDashboard';
import {RoleSelectionPage} from './pages/RoleSelectionPage';
import type {AuthUser, UserRole} from './types';

type ViewState = 'landing' | 'roles' | 'login' | 'dashboard';

function MederaApp() {
  const [view, setView] = useState<ViewState>('landing');
  const [selectedRole, setSelectedRole] = useState<UserRole>('doctor');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setToast({id: String(Date.now()), type, text});
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    apiRequest<{user: AuthUser}>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setSelectedRole(res.user.role);
        setView('dashboard');
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  const handleLoginSuccess = (token: string, loggedInUser: AuthUser) => {
    setStoredToken(token);
    setUser(loggedInUser);
    setSelectedRole(loggedInUser.role);
    setView('dashboard');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', {method: 'POST'});
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setView('roles');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAF6] flex items-center justify-center text-sm text-[#4F7148]">
        MEDERA...
      </div>
    );
  }

  return (
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {view === 'landing' && (
        <LandingPage
          onGetStarted={() => {
            setView('roles');
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
        />
      )}

      {view === 'roles' && (
        <RoleSelectionPage
          onBack={() => setView('landing')}
          onSelectRole={(role) => {
            setSelectedRole(role);
            setView('login');
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
        />
      )}

      {view === 'login' && (
        <LoginPage
          role={selectedRole}
          onBack={() => setView('roles')}
          onSuccess={handleLoginSuccess}
        />
      )}

      {view === 'dashboard' && user?.role === 'doctor' && (
        <DoctorDashboard user={user} onLogout={handleLogout} onToast={showToast} />
      )}

      {view === 'dashboard' && user?.role === 'patient' && (
        <PatientDashboard user={user} onLogout={handleLogout} onToast={showToast} />
      )}

      {view === 'dashboard' && user?.role === 'pharmacist' && (
        <PharmacistDashboard user={user} onLogout={handleLogout} onToast={showToast} />
      )}

      <MederaChatbot role={user?.role ?? null} />
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <MederaApp />
    </I18nProvider>
  );
}
