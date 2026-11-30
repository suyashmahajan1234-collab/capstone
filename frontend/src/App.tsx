import { useEffect, useState } from 'react';
import { Layout, type NavTab } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { EventsPage } from './pages/EventsPage';
import { ManageEventsPage } from './pages/ManageEventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';

function defaultTabForRole(role?: string): NavTab {
  if (role === 'SuperAdmin') return 'reports';
  if (role === 'EventOrganiser') return 'manage';
  return 'events';
}

function AppInner() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('events');

  useEffect(() => {
    if (user) {
      setActiveTab(defaultTabForRole(user.role));
    }
  }, [user]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--ink-muted)' }}>
        Loading XYZ Events...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'events' && <EventsPage />}
      {activeTab === 'bookings' && <MyBookingsPage />}
      {activeTab === 'manage' && <ManageEventsPage />}
      {activeTab === 'reports' && <ReportsPage />}
      {activeTab === 'users' && <UsersPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
