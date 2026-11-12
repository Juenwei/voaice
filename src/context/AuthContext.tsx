/**
 * AuthContext integrates Better Auth with React state.
 * It provides the current session, user profile, and authentication actions (Google SSO, signOut).
 */

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { authClient, useSession } from "@/src/lib/auth-client";

export type UserProfile = {
  id: string;
  email: string;
  name: string;
  image: string | null;
};

type SessionPayload = {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
  };
} | null;

type AuthContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  signInWithGoogle: (callbackURL?: string) => Promise<void>;
  signOut: () => Promise<void>;
  user: UserProfile | null;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending } = useSession();
  const sessionData = data as SessionPayload;

  const user: UserProfile | null = useMemo(() => {
    if (!sessionData?.user) return null;
    return {
      id: sessionData.user.id,
      email: sessionData.user.email,
      name: sessionData.user.name,
      image: sessionData.user.image ?? null,
    };
  }, [sessionData]);

  const isAuthenticated = Boolean(user);

  const signInWithGoogle = async (callbackURL: string = "/dashboard") => {
    await authClient.signIn.social({
      provider: "google",
      callbackURL,
    });
  };

  const signOut = async () => {
    await authClient.signOut({});
  };

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated,
      isLoading: isPending,
      signInWithGoogle,
      signOut,
      user,
    }),
    [isAuthenticated, isPending, user]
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
