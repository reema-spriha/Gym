import { useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { Layout } from './components/Layout';
import { SplashScreen } from './components/SplashScreen';
import { ToastContainer } from './components/ui/Toast';
import { GymProvider, useGym } from './context/GymContext';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { MembersPage } from './pages/MembersPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { PlansPage } from './pages/PlansPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StaffPage } from './pages/StaffPage';
import { TrainersPage } from './pages/TrainersPage';
import { hasRouteAccess } from './utils/permissions';

function AppShell() {
  const { db, currentUser, activeRoute } = useGym();
  const [showSplash, setShowSplash] = useState(true);

  const renderPage = () => {
    if (!currentUser) return null;
    if (!hasRouteAccess(currentUser.role, activeRoute)) {
      return <DashboardPage />;
    }
    switch (activeRoute) {
      case 'members':
        return <MembersPage />;
      case 'plans':
        return <PlansPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'payments':
        return <PaymentsPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'staff':
        return <StaffPage />;
      case 'trainers':
        return <TrainersPage />;
      case 'reports':
        return <ReportsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'dashboard':
      default:
        return <DashboardPage />;
    }
  };

  return (
    <>
      {showSplash && (
        <SplashScreen
          gymName={db.gymSettings.gymName}
          logoUrl={db.gymSettings.logoUrl}
          onFinish={() => setShowSplash(false)}
        />
      )}
      {!currentUser ? <AuthScreen /> : <Layout>{renderPage()}</Layout>}
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <GymProvider>
      <AppShell />
    </GymProvider>
  );
}
