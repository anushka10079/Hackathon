import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAllergens } from '../context/AllergenContext';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, AlertTriangle, ShieldAlert } from 'lucide-react';

export default function Cart() {
  const { items, removeItem, updateQuantity, subtotal, tax, deliveryFee, total, isEmpty } = useCart();
  const { userAllergens, hasSetAllergens, checkItemAllergens, getAllergenNames } = useAllergens();

  // Check for allergen conflicts in cart
  const itemsWithAllergenWarnings = items.map(item => {
    const itemAllergens = typeof item.allergens === 'string' 
      ? JSON.parse(item.allergens || '[]') 
      : (item.allergens || []);
    const { isSafe, conflictingAllergens } = checkItemAllergens(itemAllergens);
    return { ...item, isSafe, conflictingAllergens, itemAllergens };
  });
  
  const hasAllergenConflicts = hasSetAllergens && 
    userAllergens.length > 0 && 
    itemsWithAllergenWarnings.some(item => !item.isSafe);

  if (isEmpty) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <div className="text-8xl mb-6">🛒</div>
        <h1 className="font-display text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h1>
        <p className="text-gray-500 mb-6">Looks like you haven't added anything yet</p>
        <Link to="/menu" className="btn-primary">
          <ShoppingBag className="w-5 h-5 mr-2" />
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-8">Your Cart</h1>
      
      {/* Allergen Warning Banner */}
      {hasAllergenConflicts && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-800">Allergen Warning</h3>
              <p className="text-sm text-red-700 mt-1">
                Some items in your cart contain allergens you've listed. Please review the items marked with a warning before checkout.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {itemsWithAllergenWarnings.map(item => (
            <div key={item.cartId} className={`card p-4 flex gap-4 ${!item.isSafe && hasSetAllergens && userAllergens.length > 0 ? 'ring-2 ring-red-300' : ''}`}>
              <div className="w-20 h-20 bg-primary-100 rounded-lg flex items-center justify-center text-3xl shrink-0">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover rounded-lg" />
                ) : (
                  '🍽️'
                )}
              </div>
              
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{item.name}</h3>
                    <p className="text-sm text-gray-500">${item.itemPrice.toFixed(2)} each</p>
                  </div>
                  <button
                    onClick={() => removeItem(item.cartId)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                
                {/* Allergen Warning for this item */}
                {hasSetAllergens && userAllergens.length > 0 && !item.isSafe && (
                  <div className="mt-2 p-2 bg-red-50 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-red-700">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <span>
                        Contains: <strong>{getAllergenNames(item.conflictingAllergens).join(', ')}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {item.specialInstructions && (
                  <p className="text-sm text-gray-500 mt-1 italic">
                    Note: {item.specialInstructions}
                  </p>
                )}

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center border rounded-lg">
                    <button 
                      onClick={() => updateQuantity(item.cartId, item.quantity - 1)}
                      className="p-2 hover:bg-gray-100"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 font-medium">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.cartId, item.quantity + 1)}
                      className="p-2 hover:bg-gray-100"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="font-bold text-gray-900">
                    ${(item.itemPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            <h2 className="font-semibold text-lg text-gray-900 mb-4">Order Summary</h2>
            
            <div className="space-y-3 text-sm">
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
                <span className="font-medium">${deliveryFee.toFixed(2)}</span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between text-lg">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-primary-600">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary w-full mt-6 py-3">
              Proceed to Checkout
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>

            <Link to="/menu" className="btn-ghost w-full mt-2">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
