import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import type { Child } from "../data/mock-data";
import { getChildren } from "../services/childService";
import { useAuth } from "./AuthContext";

interface ChildContextType {
  children: Child[];
  selectedChild: Child | null;
  setSelectedChild: (child: Child) => void;
  refreshChildren: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const ChildContext = createContext<ChildContextType | undefined>(
  undefined
);

interface ChildProviderProps {
  children: ReactNode;
}

const STORAGE_KEY = "voaice_active_child";

export function ChildProvider({ children }: ChildProviderProps) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [selectedChild, setSelectedChildState] =
    useState<Child | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshChildren = useCallback(async () => {
    const userId = user?.id || user?.email;
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChildren(userId);
      setChildrenList(data);

      const savedId = localStorage.getItem(STORAGE_KEY);

      const savedChild = data.find(
        (child) => child.id === savedId
      );

      if (savedChild) {
        setSelectedChildState(savedChild);
      } else if (data.length > 0) {
        setSelectedChildState(data[0]);
        localStorage.setItem(STORAGE_KEY, data[0].id);
      } else {
        setSelectedChildState(null);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (err) {
      console.error("Failed to load children:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load child profiles."
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (isAuthenticated) {
      void refreshChildren();
    } else {
      setChildrenList([]);
      setSelectedChildState(null);
      setError(null);
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, refreshChildren]);

  // Select a child and keep the shared list in sync.
  const setSelectedChild = useCallback((child: Child) => {
    setChildrenList((previous) => {
      const exists = previous.some(
        (item) => item.id === child.id
      );

      if (exists) {
        return previous.map((item) =>
          item.id === child.id ? child : item
        );
      }

      return [...previous, child];
    });

    setSelectedChildState(child);
    localStorage.setItem(STORAGE_KEY, child.id);
  }, []);

  return (
    <ChildContext.Provider
      value={{
        children: childrenList,
        selectedChild,
        setSelectedChild,
        refreshChildren,
        loading,
        error,
      }}
    >
      {children}
    </ChildContext.Provider>
  );
}

export function useChild() {
  const context = useContext(ChildContext);

  if (!context) {
    throw new Error(
      "useChild must be used inside ChildProvider"
    );
  }

  return context;
}
