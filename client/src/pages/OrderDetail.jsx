import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ordersAPI } from '../api';
import toast from 'react-hot-toast';
import { ArrowLeft, Clock, Package, ChefHat, Truck, CheckCircle, XCircle, MapPin, Phone, CreditCard } from 'lucide-react';

const statusSteps = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Package },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: Package },
  { key: 'out_for_delivery', label: 'On the Way', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle },
];

const statusIndex = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  ready: 3,
  out_for_delivery: 4,
  delivered: 5,
  cancelled: -1,
};

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const res = await ordersAPI.getById(id);
      setOrder(res.data.order);
    } catch (error) {
      toast.error('Failed to load order');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
      await ordersAPI.cancel(id);
      toast.success('Order cancelled');
      loadOrder();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to cancel order');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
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

  if (!order) return null;

  const currentStep = statusIndex[order.status];
  const isCancelled = order.status === 'cancelled';
  const isDelivery = order.order_type === 'delivery';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link to="/orders" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">
            Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-gray-500 text-sm">{formatDate(order.created_at)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Tracker */}
          <div className="card p-6">
            <h2 className="font-semibold text-lg text-gray-900 mb-6">Order Status</h2>

            {isCancelled ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <p className="text-lg font-semibold text-red-600">Order Cancelled</p>
                </div>
              </div>
            ) : (
              <div className="relative">
                {/* Progress bar */}
                <div className="absolute left-6 top-6 bottom-6 w-0.5 bg-gray-200">
                  <div 
                    className="absolute top-0 left-0 w-full bg-primary-500 transition-all duration-500"
                    style={{ height: `${(currentStep / (statusSteps.length - 1)) * 100}%` }}
                  />
                </div>

                {/* Steps */}
                <div className="space-y-8">
                  {statusSteps.map((step, index) => {
                    const Icon = step.icon;
                    const isComplete = index <= currentStep;
                    const isCurrent = index === currentStep;

                    // Skip "out_for_delivery" for pickup orders
                    if (!isDelivery && step.key === 'out_for_delivery') return null;

                    return (
                      <div key={step.key} className="flex items-center gap-4 relative">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center z-10 transition-colors ${
                          isComplete 
                            ? 'bg-primary-500 text-white' 
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent ? 'ring-4 ring-primary-200' : ''}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <p className={`font-medium ${isComplete ? 'text-gray-900' : 'text-gray-400'}`}>
                            {step.label}
                          </p>
                          {isCurrent && order.estimated_time && (
                            <p className="text-sm text-primary-600">
                              Estimated: {order.estimated_time} minutes
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="card p-6">
            <h2 className="font-semibold text-lg text-gray-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items?.map((item, index) => (
                <div key={index} className="flex items-center gap-4 py-3 border-b last:border-0">
                  <div className="w-16 h-16 bg-primary-100 rounded-lg flex items-center justify-center text-2xl">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.item_name} className="w-full h-full object-cover rounded-lg" />
                    ) : (
                      '🍽️'
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{item.item_name}</p>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    {item.special_instructions && (
                      <p className="text-sm text-gray-400 italic mt-1">
                        Note: {item.special_instructions}
                      </p>
                    )}
                  </div>
                  <p className="font-medium text-gray-900">${item.total_price.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Order Summary */}
          <div className="card p-6">
            <h2 className="font-semibold text-lg text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Tax</span>
                <span>${order.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Delivery Fee</span>
                <span>${order.delivery_fee.toFixed(2)}</span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between text-lg">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-primary-600">${order.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Info */}
          {isDelivery && order.delivery_address && (
            <div className="card p-6">
              <h2 className="font-semibold text-lg text-gray-900 mb-4 flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Delivery Address
              </h2>
              <p className="text-gray-600">{order.delivery_address}</p>
              {order.delivery_notes && (
                <p className="text-sm text-gray-500 mt-2 italic">
                  Note: {order.delivery_notes}
                </p>
              )}
            </div>
          )}

          {/* Payment Info */}
          {order.payment && (
            <div className="card p-6">
              <h2 className="font-semibold text-lg text-gray-900 mb-4 flex items-center">
                <CreditCard className="w-5 h-5 mr-2" />
                Payment
              </h2>
              <div className="space-y-2 text-sm">
                <p className="text-gray-600 capitalize">
                  Method: {order.payment.method.replace('_', ' ')}
                </p>
                <p className="text-gray-600">
                  Status: <span className="capitalize text-green-600">{order.payment.status}</span>
                </p>
                {order.payment.card_last_four && (
                  <p className="text-gray-600">Card: {order.payment.card_last_four}</p>
                )}
              </div>
            </div>
          )}

          {/* Cancel Button */}
          {order.status === 'pending' && (
            <button
              onClick={cancelOrder}
              className="btn w-full border-2 border-red-200 text-red-600 hover:bg-red-50"
            >
              <XCircle className="w-5 h-5 mr-2" />
              Cancel Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
