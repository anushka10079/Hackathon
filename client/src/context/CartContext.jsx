import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setItems(JSON.parse(savedCart));
    }
  }, []);

  // Save cart to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  const addItem = (menuItem, quantity = 1, customizations = [], specialInstructions = '') => {
    setItems(prev => {
      // Check if item with same customizations exists
      const existingIndex = prev.findIndex(
        item => item.id === menuItem.id && 
        JSON.stringify(item.customizations) === JSON.stringify(customizations)
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }

      // Calculate total price including customizations
      let itemPrice = menuItem.price;
      if (customizations.length > 0 && menuItem.customizations) {
        for (const custOption of menuItem.customizations) {
          for (const choice of custOption.choices) {
            if (customizations.includes(choice.id)) {
              itemPrice += choice.price_modifier || 0;
            }
          }
        }
      }

      return [...prev, {
        id: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        itemPrice,
        quantity,
        customizations,
        specialInstructions,
        image_url: menuItem.image_url,
        cartId: Date.now() // Unique ID for cart item
      }];
    });
  };

  const removeItem = (cartId) => {
    setItems(prev => prev.filter(item => item.cartId !== cartId));
  };

  const updateQuantity = (cartId, quantity) => {
    if (quantity < 1) {
      removeItem(cartId);
      return;
    }
    
    setItems(prev => prev.map(item => 
      item.cartId === cartId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem('cart');
  };

  const subtotal = items.reduce((sum, item) => sum + (item.itemPrice * item.quantity), 0);
  const tax = subtotal * 0.08;
  const deliveryFee = items.length > 0 ? 4.99 : 0;
  const total = subtotal + tax + deliveryFee;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const value = {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
    tax,
    deliveryFee,
    total,
    itemCount,
    isEmpty: items.length === 0,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}
