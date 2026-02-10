import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ordersAPI } from '../api';
import toast from 'react-hot-toast';
import { Clock, Package, ChefHat, Truck, CheckCircle, XCircle, ShoppingBag, Eye } from 'lucide-react';

const statusConfig = {
  pending: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100', label: 'Pending' },
  confirmed: { icon: Package, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Confirmed' },
  preparing: { icon: ChefHat, color: 'text-purple-600', bg: 'bg-purple-100', label: 'Preparing' },
  ready: { icon: Package, color: 'text-green-600', bg: 'bg-green-100', label: 'Ready' },
  out_for_delivery: { icon: Truck, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Out for Delivery' },
  delivered: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100', label: 'Delivered' },
  cancelled: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-100', label: 'Cancelled' },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    loadOrders();
  }, [filter]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await ordersAPI.getAll({ status: filter || undefined });
      setOrders(res.data.orders);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  if (orders.length === 0 && !filter) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <div className="text-8xl mb-6">📋</div>
        <h1 className="font-display text-2xl font-bold text-gray-900 mb-2">No Orders Yet</h1>
        <p className="text-gray-500 mb-6">When you place orders, they'll appear here</p>
        <Link to="/menu" className="btn-primary">
          <ShoppingBag className="w-5 h-5 mr-2" />
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-gray-900">My Orders</h1>
        
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input w-auto"
        >
          <option value="">All Orders</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="preparing">Preparing</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="space-y-4">
        {orders.map(order => {
          const status = statusConfig[order.status] || statusConfig.pending;
          const Icon = status.icon;

          return (
            <div key={order.id} className="card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-sm text-gray-500">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className={`badge ${status.bg} ${status.color}`}>
                      <Icon className="w-3 h-3 mr-1" />
                      {status.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">{formatDate(order.created_at)}</p>
                </div>
                <Link
                  to={`/orders/${order.id}`}
                  className="btn-ghost text-sm"
                >
                  <Eye className="w-4 h-4 mr-1" />
                  View Details
                </Link>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                <span>{order.items?.length || 0} item(s)</span>
                <span>•</span>
                <span className="capitalize">{order.order_type}</span>
                {order.estimated_time && order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <>
                    <span>•</span>
                    <span className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {order.estimated_time} min
                    </span>
                  </>
                )}
              </div>

              {/* Order items preview */}
              <div className="bg-gray-50 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  {order.items?.slice(0, 3).map((item, index) => (
                    <span key={index} className="text-sm text-gray-600">
                      {item.quantity}x {item.item_name}
                      {index < Math.min(order.items.length, 3) - 1 && ','}
                    </span>
                  ))}
                  {order.items?.length > 3 && (
                    <span className="text-sm text-gray-500">
                      +{order.items.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-lg text-gray-900">
                  ${order.total.toFixed(2)}
                </span>
                {(order.status === 'pending' || order.status === 'confirmed') && (
                  <Link to={`/orders/${order.id}`} className="btn-outline text-sm py-1.5">
                    Track Order
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
