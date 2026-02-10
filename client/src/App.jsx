import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts
import MainLayout from './components/layout/MainLayout';
import DashboardLayout from './components/layout/DashboardLayout';

// Public Pages
import Home from './pages/Home';
import Menu from './pages/Menu';
import Login from './pages/Login';
import Register from './pages/Register';

// Customer Pages
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';

// Owner Pages
import Dashboard from './pages/owner/Dashboard';
import MenuManagement from './pages/owner/MenuManagement';
import OrderManagement from './pages/owner/OrderManagement';
import Analytics from './pages/owner/Analytics';

// Protected Route Components
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  return isAuthenticated ? children : <Navigate to="/login" />;
}

function OwnerRoute({ children }) {
  const { isOwner, loading } = useAuth();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  return isOwner ? children : <Navigate to="/" />;
}

function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<Cart />} />
        
        {/* Protected Customer Routes */}
        <Route path="/checkout" element={
          <ProtectedRoute><Checkout /></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><Orders /></ProtectedRoute>
        } />
        <Route path="/orders/:id" element={
          <ProtectedRoute><OrderDetail /></ProtectedRoute>
        } />
      </Route>

      {/* Owner Dashboard Routes */}
      <Route element={<OwnerRoute><DashboardLayout /></OwnerRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard/menu" element={<MenuManagement />} />
        <Route path="/dashboard/orders" element={<OrderManagement />} />
        <Route path="/dashboard/analytics" element={<Analytics />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
