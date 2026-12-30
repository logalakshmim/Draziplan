import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import {
  AdminProtectedRoute,
  CustomerProtectedRoute,
  WorkerProtectedRoute,
  getHomeRouteForRole,
} from './components/auth/ProtectedRoute.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

// Public Pages
import LoginPage from './pages/public/LoginPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import CustomersPage from './pages/admin/CustomersPage.jsx';
import AddCustomerPage from './pages/admin/AddCustomerPage.jsx';
import CustomerDetailsPage from './pages/admin/CustomerDetailsPage.jsx';
import MeasurementsPage from './pages/admin/MeasurementsPage.jsx';
import OrdersPage from './pages/admin/OrdersPage.jsx';
import CreateOrderPage from './pages/admin/CreateOrderPage.jsx';
import OrderDetailsPage from './pages/admin/OrderDetailsPage.jsx';
import WorkersPage from './pages/admin/WorkersPage.jsx';
import PaymentsPage from './pages/admin/PaymentsPage.jsx';
import SchedulingPage from './pages/admin/SchedulingPage.jsx';
import ReportsPage from './pages/admin/ReportsPage.jsx';
import SettingsPage from './pages/admin/SettingsPage.jsx';
import OnlineBookingRequestsPage from './pages/admin/OnlineBookingRequestsPage.jsx';
import WorkerRecordsPage from './pages/admin/WorkerRecordsPage.jsx';
import WalkInOrderPage from './pages/admin/WalkInOrderPage.jsx';

// Worker Pages
import WorkerDashboardPage from './pages/worker/WorkerDashboardPage.jsx';
import AssignedTasksPage from './pages/worker/AssignedTasksPage.jsx';
import TaskDetailsPage from './pages/worker/TaskDetailsPage.jsx';
import { CompletedTasksPage, WorkerSchedulePage } from './pages/worker/WorkerWorklistPages.jsx';
import WorkerProfilePage from './pages/worker/WorkerProfilePage.jsx';

// Customer Pages
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage.jsx';
import MyOrdersPage from './pages/customer/MyOrdersPage.jsx';
import MyMeasurementsPage from './pages/customer/MyMeasurementsPage.jsx';
import PaymentDetailsPage from './pages/customer/PaymentDetailsPage.jsx';
import ProfilePage from './pages/customer/ProfilePage.jsx';
import OnlineBookingPage from './pages/customer/OnlineBookingPage.jsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/customer/login" replace />;
  return <Navigate to={getHomeRouteForRole(user.role)} replace />;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (user) return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          {/* Public Routes */}
          <Route path="/login" element={<Navigate to="/customer/login" replace />} />
          <Route path="/admin/login" element={<PublicOnlyRoute><LoginPage role="admin" /></PublicOnlyRoute>} />
          <Route path="/worker/login" element={<PublicOnlyRoute><LoginPage role="worker" /></PublicOnlyRoute>} />
          <Route path="/customer/login" element={<PublicOnlyRoute><LoginPage role="customer" /></PublicOnlyRoute>} />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <DashboardLayout />
              </AdminProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/new" element={<AddCustomerPage />} />
            <Route path="customers/:id" element={<CustomerDetailsPage />} />
            <Route path="measurements" element={<MeasurementsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/new" element={<CreateOrderPage />} />
            <Route path="walk-in" element={<WalkInOrderPage />} />
            <Route path="orders/:id" element={<OrderDetailsPage />} />
            <Route path="booking-requests" element={<OnlineBookingRequestsPage />} />
            <Route path="worker-records" element={<WorkerRecordsPage />} />
            <Route path="workers" element={<WorkersPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="scheduling" element={<SchedulingPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Worker Routes */}
          <Route
            path="/worker"
            element={
              <WorkerProtectedRoute>
                <DashboardLayout />
              </WorkerProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<WorkerDashboardPage />} />
            <Route path="tasks" element={<AssignedTasksPage />} />
            <Route path="tasks/:id" element={<TaskDetailsPage />} />
            <Route path="schedule" element={<WorkerSchedulePage />} />
            <Route path="completed" element={<CompletedTasksPage />} />
            <Route path="profile" element={<WorkerProfilePage />} />
          </Route>

          {/* Customer Routes */}
          <Route
            path="/customer"
            element={
              <CustomerProtectedRoute>
                <DashboardLayout />
              </CustomerProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<CustomerDashboardPage />} />
            <Route path="orders" element={<MyOrdersPage />} />
            <Route path="book" element={<OnlineBookingPage />} />
            <Route path="measurements" element={<MyMeasurementsPage />} />
            <Route path="payments" element={<PaymentDetailsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
