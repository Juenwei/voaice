import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Loader2 } from "lucide-react";

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <Loader2 className="size-8 animate-spin text-[#0EB4C9]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const searchParams = new URLSearchParams();
    if (location.pathname !== "/" && location.pathname !== "/login") {
      searchParams.set("redirectTo", location.pathname);
    }
    const redirectUrl = searchParams.toString() ? `/login?${searchParams.toString()}` : "/login";
    return <Navigate to={redirectUrl} replace />;
  }

  return <Outlet />;
}