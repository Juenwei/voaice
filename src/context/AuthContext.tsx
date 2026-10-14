
/**
 * AuthContext provides authentication state and functions to the application.
 * This is the central place to keep track of the user's authentication status and manage login/logout actions.
 * Retrieve variable "isAuthenticated" to check if the user is logged in or not.
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type UserProfile = {
  email: string;
  image?: string | null;
  name: string;
};

type AuthContextType = {
  isAuthenticated: boolean;
  signIn: (profile?: Partial<UserProfile>) => void;
  signOut: () => void;
  user: UserProfile | null;
};

const AUTH_STORAGE_KEY = "voaice-auth";
const USER_STORAGE_KEY = "voaice-auth-user";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem(AUTH_STORAGE_KEY) === "true";
  });
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }

    const savedUser = window.localStorage.getItem(USER_STORAGE_KEY);

    if (!savedUser) {
      return null;
    }

    try {
      return JSON.parse(savedUser) as UserProfile;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(AUTH_STORAGE_KEY, String(isAuthenticated));
  }, [isAuthenticated]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (user) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      return;
    }

    window.localStorage.removeItem(USER_STORAGE_KEY);
  }, [user]);

  const signIn = (profile: Partial<UserProfile> = {}) => {
    const nextUser: UserProfile = {
      email: profile.email ?? "parent@example.com",
      image: profile.image ?? null,
      name: profile.name ?? "Parent User",
    };

    setUser(nextUser);
    setIsAuthenticated(true);
  };

  const signOut = () => {
    setUser(null);
    setIsAuthenticated(false);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated,
      signIn,
      signOut,
      user,
    }),
    [isAuthenticated, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}