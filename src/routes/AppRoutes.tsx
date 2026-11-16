
import { Route, Routes } from "react-router-dom";

import ProtectedRoute from "@/src/components/ProtectedRoute";

// Pages
import LandingPage from "../pages/LandingPage";
import Login from "@/src/pages/Login";
import Analysis from "@/src/pages/Analysis";
import Dashboard from "@/src/pages/Dashboard";
import Settings from "../pages/Settings";
import Profile from "../pages/Profile";
import InGame from "../pages/GamePage";
import TEMP_SelectGame from "../pages/TEMP_SelectGame";
import BackendConnection from "../pages/BackendConnection";

// Components
import ResumeGame from "@/src/components/game/ResumeGame";
import TTS_PrototypeUI from "../components/tts-modules/tts-ui";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/backend" element={<BackendConnection />} />
      <Route path="/tts-test" element={<TTS_PrototypeUI />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analysis" element={<Analysis />} />

        {/* Resume existing game */}
        <Route
          path="/activity"
          element={<ResumeGame />}
        />

        <Route path="/profiles" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />

        {/* Game selection */}
        <Route
          path="/select-game"
          element={<TEMP_SelectGame />}
        />

        {/* Actual game interface */}
        <Route
          path="/ingame"
          element={<InGame />}
        />
      </Route>
    </Routes>
  );
}
