import { createContext, useContext, useReducer, useEffect } from 'react';

const CART_STORAGE_KEY = 'noir-form-cart';

const initialState = {
  items: [],
};

function cartReducer(state, action) {
  switch (action.type) {
    case 'LOAD_CART':
      return action.payload;
    case 'ADD_ITEM': {
      const { product, size, quantity = 1 } = action.payload;
      const existingIndex = state.items.findIndex(
        (item) =>
          item.productId === product.id &&
          item.size === size
      );
      let newItems;
      if (existingIndex >= 0) {
        newItems = [...state.items];
        newItems[existingIndex] = {
          ...newItems[existingIndex],
          quantity: newItems[existingIndex].quantity + quantity,
        };
      } else {
        newItems = [
          ...state.items,
          {
            id: `${product.id}-${size}-${Date.now()}`,
            productId: product.id,
            name: product.name,
            slug: product.slug,
            image: product.images[0],
            price: product.price,
            size,
            quantity,
          },
        ];
      }
      return { ...state, items: newItems };
    }
    case 'UPDATE_QUANTITY': {
      const { itemId, quantity } = action.payload;
      if (quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.id !== itemId),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === itemId ? { ...item, quantity } : item
        ),
      };
    }
    case 'REMOVE_ITEM': {
      return {
        ...state,
        items: state.items.filter((item) => item.id !== action.payload),
      };
    }
    case 'CLEAR_CART':
      return { ...state, items: [] };
    default:
      return state;
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        dispatch({ type: 'LOAD_CART', payload: JSON.parse(saved) });
      }
    } catch (err) {
      console.error('Failed to load cart from localStorage', err);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save cart to localStorage', err);
    }
  }, [state]);

  const subtotal = state.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shipping = subtotal >= 5250 ? 0 : subtotal > 0 ? 525 : 0;
  const total = subtotal + shipping;
  const itemCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

  const addItem = (product, size, quantity = 1) =>
    dispatch({
      type: 'ADD_ITEM',
      payload: { product, size, quantity },
    });

  const updateQuantity = (itemId, quantity) =>
    dispatch({
      type: 'UPDATE_QUANTITY',
      payload: { itemId, quantity },
    });

  const removeItem = (itemId) =>
    dispatch({ type: 'REMOVE_ITEM', payload: itemId });

  const clearCart = () => dispatch({ type: 'CLEAR_CART' });

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        subtotal,
        shipping,
        total,
        itemCount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
