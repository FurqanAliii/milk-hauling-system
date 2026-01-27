import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useSync } from './contexts/SyncContext';

// Layouts
import DriverLayout from './layouts/DriverLayout';
import AdminLayout from './layouts/AdminLayout';

// Landing Page
import LandingPage from './pages/LandingPage';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyOtp from './pages/auth/VerifyOtp';

// Driver Pages
import Dashboard from './pages/driver/Dashboard';
import NewTicket from './pages/driver/NewTicket';
import TicketDetail from './pages/driver/TicketDetail';
import AddFarmStop from './pages/driver/AddFarmStop';
import CloseLoad from './pages/driver/CloseLoad';
import PlantArrival from './pages/driver/PlantArrival';
import TicketHistory from './pages/driver/TicketHistory';
import Profile from './pages/driver/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import HaulerList from './pages/admin/HaulerList';
import HaulerForm from './pages/admin/HaulerForm';
import DriverList from './pages/admin/DriverList';
import DriverForm from './pages/admin/DriverForm';
import FarmList from './pages/admin/FarmList';
import FarmForm from './pages/admin/FarmForm';
import PlantList from './pages/admin/PlantList';
import TicketList from './pages/admin/TicketList';
import TicketDetailAdmin from './pages/admin/TicketDetailAdmin';
import PlantForm from './pages/admin/PlantForm';
import TankList from './pages/admin/TankList';
import TankForm from './pages/admin/TankForm';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    if (user.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/driver" replace />;
  }
  
  return children;
};

// Public Route - redirect to dashboard if already logged in
const PublicRoute = ({ children }) => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (user) {
    // Redirect to appropriate dashboard based on role
    if (user.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/driver" replace />;
  }
  
  return children;
};

// Home redirect component
const HomeRedirect = () => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (!user) {
    return <LandingPage />;
  }
  
  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  
  return <Navigate to="/driver" replace />;
};

function App() {
  const { isOnline } = useSync();

  return (
    <div className="min-h-screen bg-gray-50">
      {!isOnline && (
        <div className="bg-yellow-500 text-white text-center py-2 px-4 text-sm font-medium">
          You are offline. Changes will sync when connection is restored.
        </div>
      )}
      
      <Routes>
        {/* Home redirect - goes to dashboard if logged in, landing page if not */}
        <Route path="/" element={<HomeRedirect />} />
        
        {/* Landing Page */}
        <Route path="/home" element={<LandingPage />} />
        
        {/* Auth Routes */}
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="/forgot-password" element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        } />
        <Route path="/reset-password" element={
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        } />
        <Route path="/verify-otp" element={
          <PublicRoute>
            <VerifyOtp />
          </PublicRoute>
        } />
        
        {/* Driver Routes */}
        <Route path="/driver" element={
          <ProtectedRoute allowedRoles={['driver']}>
            <DriverLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="new-ticket" element={<NewTicket />} />
          <Route path="ticket/:id" element={<TicketDetail />} />
          <Route path="ticket/:id/add-stop" element={<AddFarmStop />} />
          <Route path="ticket/:id/close" element={<CloseLoad />} />
          <Route path="ticket/:id/arrive" element={<PlantArrival />} />
          <Route path="history" element={<TicketHistory />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        
        {/* Admin Routes */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="haulers" element={<HaulerList />} />
          <Route path="haulers/new" element={<HaulerForm />} />
          <Route path="haulers/:id" element={<HaulerForm />} />
          <Route path="drivers" element={<DriverList />} />
          <Route path="drivers/new" element={<DriverForm />} />
          <Route path="drivers/:id" element={<DriverForm />} />
          <Route path="farms" element={<FarmList />} />
          <Route path="farms/new" element={<FarmForm />} />
          <Route path="farms/:id" element={<FarmForm />} />
          <Route path="plants" element={<PlantList />} />
          <Route path="plants/new" element={<PlantForm />} />
          <Route path="plants/:id" element={<PlantForm />} />
          <Route path="tanks" element={<TankList />} />
          <Route path="tanks/new" element={<TankForm />} />
          <Route path="tanks/:id" element={<TankForm />} />
          <Route path="tickets" element={<TicketList />} />
          <Route path="tickets/:id" element={<TicketDetailAdmin />} />
        </Route>
        
        {/* 404 - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
