import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CartItem, User, Product } from "../types";

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  cart: CartItem[];
  addToCart: (product: Product, size: string, price: number) => void;
  updateQuantity: (productId: number, size: string, delta: number) => void;
  clearCart: () => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  isProductWishlisted: (productId: number) => boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([
    "fresh fruits",
    "organic milk",
    "spicy noodles"
  ]);

  const [wishlist, setWishlist] = useState<number[]>([]);

  // Load user, cart and wishlist on mount
  useEffect(() => {
    async function loadStoredData() {
      try {
        const storedUser = await AsyncStorage.getItem("@user");
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
        const storedCart = await AsyncStorage.getItem("@cart");
        if (storedCart) {
          setCart(JSON.parse(storedCart));
        }
        const storedWishlist = await AsyncStorage.getItem("@wishlist");
        if (storedWishlist) {
          setWishlist(JSON.parse(storedWishlist));
        }
      } catch (err) {
        // Silently catch and log warning if native module is not yet linked in Metro cache
        console.warn("AsyncStorage not linked/initialized yet (using in-memory fallback):", err);
      }
    }
    loadStoredData();
  }, []);

  // Save user changes
  useEffect(() => {
    async function saveUser() {
      try {
        if (user) {
          await AsyncStorage.setItem("@user", JSON.stringify(user));
        } else {
          await AsyncStorage.removeItem("@user");
        }
      } catch (err) {
        console.warn("AsyncStorage save user failed (using in-memory fallback):", err);
      }
    }
    saveUser();
  }, [user]);

  // Save cart changes
  useEffect(() => {
    async function saveCart() {
      try {
        await AsyncStorage.setItem("@cart", JSON.stringify(cart));
      } catch (err) {
        console.warn("AsyncStorage save cart failed (using in-memory fallback):", err);
      }
    }
    saveCart();
  }, [cart]);

  // Save wishlist changes
  useEffect(() => {
    async function saveWishlist() {
      try {
        await AsyncStorage.setItem("@wishlist", JSON.stringify(wishlist));
      } catch (err) {
        console.warn("AsyncStorage save wishlist failed (using in-memory fallback):", err);
      }
    }
    saveWishlist();
  }, [wishlist]);

  const toggleWishlist = (productId: number) => {
    setWishlist((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      } else {
        return [...prev, productId];
      }
    });
  };

  const isProductWishlisted = (productId: number) => {
    return wishlist.includes(productId);
  };

  // Function to add a product to the cart
  const addToCart = (product: Product, size: string, price: number) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => item.productId === product.id && item.variantSize === size
      );

      if (existingIndex > -1) {
        const newCart = [...prevCart];
        newCart[existingIndex].quantity += 1;
        return newCart;
      } else {
        return [
          ...prevCart,
          {
            productId: product.id,
            name: product.name,
            image: product.images[0] || "",
            variantSize: size,
            price,
            quantity: 1,
            vendorName: product.vendorName,
            vendorId: product.vendorId || null,
          },
        ];
      }
    });
  };

  // Function to update quantity
  const updateQuantity = (productId: number, size: string, delta: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.productId === productId && item.variantSize === size) {
            const newQty = item.quantity + delta;
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  // Function to clear cart
  const clearCart = () => {
    setCart([]);
  };

  // Function to add recent search
  const addRecentSearch = (query: string) => {
    if (!query || !query.trim()) return;
    const trimmed = query.trim();
    setRecentSearches((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      return [trimmed, ...filtered].slice(0, 10);
    });
  };

  // Function to clear recent searches
  const clearRecentSearches = () => {
    setRecentSearches([]);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        cart,
        addToCart,
        updateQuantity,
        clearCart,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        wishlist,
        toggleWishlist,
        isProductWishlisted,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
