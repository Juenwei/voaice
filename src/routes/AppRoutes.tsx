
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/src/components/ProtectedRoute";

import { ChildProvider } from "@/src/context/ChildContext";

import Home from "@/src/pages/Home";
import Login from "@/src/pages/Login";
import Analysis from "@/src/pages/Analysis";
import ContinueActivity from "@/src/components/game/ContinueActivity";
import Dashboard from "@/src/pages/Dashboard";
import Settings from "@/src/pages/Settings";
import Profile from "@/src/pages/Profile";
import BackendConnection from "@/src/pages/BackendConnection";

export default function AppRoutes() {
  return (
    <ChildProvider>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/backend" element={<BackendConnection />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route
            path="/activity"
            element={<ContinueActivity />}
          />
          <Route path="/profiles" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </ChildProvider>
  );
}
