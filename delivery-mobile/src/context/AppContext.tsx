import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "../types";

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // Load user session on mount
  useEffect(() => {
    async function loadStoredUser() {
      try {
        const storedUser = await AsyncStorage.getItem("@delivery_user");
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.warn("AsyncStorage loading session failed:", err);
      }
    }
    loadStoredUser();
  }, []);

  // Save session changes
  useEffect(() => {
    async function saveUser() {
      try {
        if (user) {
          await AsyncStorage.setItem("@delivery_user", JSON.stringify(user));
        } else {
          await AsyncStorage.removeItem("@delivery_user");
        }
      } catch (err) {
        console.warn("AsyncStorage saving session failed:", err);
      }
    }
    saveUser();
  }, [user]);

  return (
    <AppContext.Provider value={{ user, setUser }}>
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
