import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI, ordersAPI } from '../../api';
import toast from 'react-hot-toast';
import { 
  DollarSign, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  Clock,
  Package,
  ChefHat,
  ArrowRight
} from 'lucide-react';

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [overviewRes, ordersRes] = await Promise.all([
        analyticsAPI.getOverview(30),
        ordersAPI.getAll({ limit: 5 })
      ]);
      setOverview(overviewRes.data.overview);
      setRecentOrders(ordersRes.data.orders);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const statCards = overview ? [
    { 
      label: 'Total Revenue', 
      value: `$${overview.total_revenue.toLocaleString()}`, 
      icon: DollarSign, 
      color: 'bg-green-500',
      change: '+12%'
    },
    { 
      label: 'Today\'s Revenue', 
      value: `$${overview.today_revenue.toLocaleString()}`, 
      icon: TrendingUp, 
      color: 'bg-blue-500',
      change: null
    },
    { 
      label: 'Total Orders', 
      value: overview.total_orders, 
      icon: ShoppingCart, 
      color: 'bg-purple-500',
      change: '+8%'
    },
    { 
      label: 'Today\'s Orders', 
      value: overview.today_orders, 
      icon: Package, 
      color: 'bg-orange-500',
      change: null
    },
    { 
      label: 'Avg Order Value', 
      value: `$${overview.avg_order_value.toFixed(2)}`, 
      icon: DollarSign, 
      color: 'bg-pink-500',
      change: '+5%'
    },
    { 
      label: 'Total Customers', 
      value: overview.total_customers, 
      icon: Users, 
      color: 'bg-teal-500',
      change: '+15%'
    },
  ] : [];

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      preparing: 'bg-purple-100 text-purple-800',
      ready: 'bg-green-100 text-green-800',
      out_for_delivery: 'bg-blue-100 text-blue-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  {stat.change && (
                    <p className="text-sm text-green-600 mt-1">{stat.change} from last month</p>
                  )}
                </div>
                <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Orders by Status */}
      {overview?.orders_by_status && (
        <div className="card p-6">
          <h2 className="font-semibold text-lg text-gray-900 mb-4">Orders by Status</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {overview.orders_by_status.map((item, index) => (
              <div key={index} className={`p-4 rounded-lg ${getStatusColor(item.status)} text-center`}>
                <p className="text-2xl font-bold">{item.count}</p>
                <p className="text-sm capitalize">{item.status.replace('_', ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="card p-6">
          <h2 className="font-semibold text-lg text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link 
              to="/dashboard/orders?status=pending" 
              className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors"
            >
              <div className="flex items-center">
                <Clock className="w-5 h-5 text-yellow-600 mr-3" />
                <span className="font-medium text-gray-900">Pending Orders</span>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-400" />
            </Link>
            <Link 
              to="/dashboard/orders?status=preparing" 
              className="flex items-center justify-between p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <div className="flex items-center">
                <ChefHat className="w-5 h-5 text-purple-600 mr-3" />
                <span className="font-medium text-gray-900">In Kitchen</span>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-400" />
            </Link>
            <Link 
              to="/dashboard/menu" 
              className="flex items-center justify-between p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center">
                <Package className="w-5 h-5 text-blue-600 mr-3" />
                <span className="font-medium text-gray-900">Manage Menu</span>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-400" />
            </Link>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg text-gray-900">Recent Orders</h2>
            <Link to="/dashboard/orders" className="text-primary-600 text-sm hover:text-primary-700">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {recentOrders.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No recent orders</p>
            ) : (
              recentOrders.map(order => (
                <Link 
                  key={order.id} 
                  to={`/dashboard/orders`}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-sm text-gray-500">{order.customer_name || 'Customer'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">${order.total.toFixed(2)}</p>
                    <span className={`badge text-xs ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
