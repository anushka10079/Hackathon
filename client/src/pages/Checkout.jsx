import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useAllergens } from '../context/AllergenContext';
import { ordersAPI, paymentsAPI } from '../api';
import toast from 'react-hot-toast';
import { CreditCard, Truck, Store, MapPin, FileText, Lock, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';

export default function Checkout() {
  const { items, subtotal, tax, deliveryFee, total, clearCart } = useCart();
  const { user } = useAuth();
  const { userAllergens, hasSetAllergens, checkItemAllergens, getAllergenNames } = useAllergens();
  const navigate = useNavigate();
  
  const [orderType, setOrderType] = useState('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [cardLastFour, setCardLastFour] = useState('');
  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [acknowledgeAllergens, setAcknowledgeAllergens] = useState(false);

  const actualDeliveryFee = orderType === 'delivery' ? deliveryFee : 0;
  const actualTotal = subtotal + tax + actualDeliveryFee;
  
  // Check for allergen conflicts
  const itemsWithAllergenIssues = items.filter(item => {
    const itemAllergens = typeof item.allergens === 'string' 
      ? JSON.parse(item.allergens || '[]') 
      : (item.allergens || []);
    const { isSafe } = checkItemAllergens(itemAllergens);
    return !isSafe;
  });
  
  const hasAllergenConflicts = hasSetAllergens && userAllergens.length > 0 && itemsWithAllergenIssues.length > 0;

  if (items.length === 0 && !orderSuccess) {
    navigate('/cart');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      toast.error('Please enter a delivery address');
      return;
    }

    if ((paymentMethod === 'credit_card' || paymentMethod === 'debit_card') && cardLastFour.length !== 4) {
      toast.error('Please enter the last 4 digits of your card');
      return;
    }
    
    if (hasAllergenConflicts && !acknowledgeAllergens) {
      toast.error('Please acknowledge the allergen warning before placing your order');
      return;
    }

    setLoading(true);

    try {
      // Create order
      const orderData = {
        items: items.map(item => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          customizations: item.customizations,
          special_instructions: item.specialInstructions,
        })),
        order_type: orderType,
        delivery_address: orderType === 'delivery' ? deliveryAddress : undefined,
        delivery_notes: deliveryNotes || undefined,
      };

      const orderRes = await ordersAPI.create(orderData);
      const order = orderRes.data.order;

      // Process payment
      const paymentData = {
        order_id: order.id,
        method: paymentMethod,
        card_last_four: ['credit_card', 'debit_card'].includes(paymentMethod) ? cardLastFour : undefined,
      };

      await paymentsAPI.process(paymentData);

      // Success!
      clearCart();
      setOrderSuccess(order);
      toast.success('Order placed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  // Success screen
  if (orderSuccess) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-12">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
        <p className="text-gray-500 mb-2">Thank you for your order</p>
        <p className="text-sm text-gray-400 mb-6">Order ID: {orderSuccess.id.slice(0, 8).toUpperCase()}</p>
        
        <div className="card p-6 max-w-md w-full mb-6">
          <div className="text-center">
            <p className="text-lg font-semibold text-gray-900">
              Estimated {orderSuccess.order_type === 'delivery' ? 'Delivery' : 'Pickup'} Time
            </p>
            <p className="text-3xl font-bold text-primary-600 mt-1">
              {orderSuccess.estimated_time} minutes
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => navigate(`/orders/${orderSuccess.id}`)}
            className="btn-primary"
          >
            Track Order
          </button>
          <button
            onClick={() => navigate('/menu')}
            className="btn-outline"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Type */}
            <div className="card p-6">
              <h2 className="font-semibold text-lg text-gray-900 mb-4">Order Type</h2>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`p-4 border-2 rounded-xl flex flex-col items-center transition-colors ${
                    orderType === 'delivery' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Truck className={`w-8 h-8 mb-2 ${orderType === 'delivery' ? 'text-primary-600' : 'text-gray-400'}`} />
                  <span className={`font-medium ${orderType === 'delivery' ? 'text-primary-600' : 'text-gray-700'}`}>
                    Delivery
                  </span>
                  <span className="text-sm text-gray-500">$4.99 fee</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`p-4 border-2 rounded-xl flex flex-col items-center transition-colors ${
                    orderType === 'pickup' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Store className={`w-8 h-8 mb-2 ${orderType === 'pickup' ? 'text-primary-600' : 'text-gray-400'}`} />
                  <span className={`font-medium ${orderType === 'pickup' ? 'text-primary-600' : 'text-gray-700'}`}>
                    Pickup
                  </span>
                  <span className="text-sm text-gray-500">No fee</span>
                </button>
              </div>
            </div>

            {/* Delivery Address */}
            {orderType === 'delivery' && (
              <div className="card p-6">
                <h2 className="font-semibold text-lg text-gray-900 mb-4 flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Delivery Address
                </h2>
                <textarea
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="input resize-none"
                  rows={3}
                  placeholder="Enter your full delivery address..."
                  required
                />
              </div>
            )}

            {/* Delivery Notes */}
            <div className="card p-6">
              <h2 className="font-semibold text-lg text-gray-900 mb-4 flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Special Instructions
              </h2>
              <textarea
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                className="input resize-none"
                rows={2}
                placeholder="Any special requests? (e.g., ring doorbell, leave at door)"
              />
            </div>

            {/* Payment Method */}
            <div className="card p-6">
              <h2 className="font-semibold text-lg text-gray-900 mb-4 flex items-center">
                <Lock className="w-5 h-5 mr-2" />
                Payment Method
              </h2>
              <div className="space-y-3">
                {[
                  { value: 'credit_card', label: 'Credit Card', icon: '💳' },
                  { value: 'debit_card', label: 'Debit Card', icon: '💳' },
                  { value: 'paypal', label: 'PayPal', icon: '🅿️' },
                  { value: 'cash', label: 'Cash on Delivery', icon: '💵' },
                ].map(method => (
                  <label 
                    key={method.value}
                    className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-colors ${
                      paymentMethod === method.value 
                        ? 'border-primary-500 bg-primary-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.value}
                      checked={paymentMethod === method.value}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="sr-only"
                    />
                    <span className="text-2xl mr-3">{method.icon}</span>
                    <span className={`font-medium ${paymentMethod === method.value ? 'text-primary-600' : 'text-gray-700'}`}>
                      {method.label}
                    </span>
                  </label>
                ))}
              </div>

              {/* Card details (simplified - in production use Stripe Elements) */}
              {['credit_card', 'debit_card'].includes(paymentMethod) && (
                <div className="mt-4 p-4 bg-gray-50 rounded-xl">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Card Last 4 Digits (Demo)
                  </label>
                  <input
                    type="text"
                    value={cardLastFour}
                    onChange={(e) => setCardLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="input"
                    placeholder="1234"
                    maxLength={4}
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    ⚠️ This is a demo. In production, use Stripe or PayPal SDK for secure payments.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-24">
              <h2 className="font-semibold text-lg text-gray-900 mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-4">
                {items.map(item => (
                  <div key={item.cartId} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-medium">${(item.itemPrice * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax (8%)</span>
                  <span className="font-medium">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery Fee</span>
                  <span className="font-medium">${actualDeliveryFee.toFixed(2)}</span>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between text-lg">
                    <span className="font-semibold">Total</span>
                    <span className="font-bold text-primary-600">${actualTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              
              {/* Allergen Warning */}
              {hasAllergenConflicts && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-800 text-sm">Allergen Warning</h4>
                      <p className="text-xs text-red-700 mt-1">
                        {itemsWithAllergenIssues.length} item{itemsWithAllergenIssues.length !== 1 ? 's' : ''} in your order contain{itemsWithAllergenIssues.length === 1 ? 's' : ''} allergens you've listed.
                      </p>
                      <label className="flex items-start gap-2 mt-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acknowledgeAllergens}
                          onChange={(e) => setAcknowledgeAllergens(e.target.checked)}
                          className="mt-0.5"
                        />
                        <span className="text-xs text-red-700">
                          I understand and acknowledge that my order contains items with allergens I've listed.
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (hasAllergenConflicts && !acknowledgeAllergens)}
                className="btn-primary w-full mt-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5 mr-2" />
                    Place Order
                  </>
                )}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                <Lock className="w-3 h-3 inline mr-1" />
                Secure checkout with encryption
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
