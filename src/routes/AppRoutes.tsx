
import { Route, Routes } from "react-router-dom";

import ProtectedRoute from "@/src/components/ProtectedRoute";
import { ChildProvider } from "@/src/context/ChildContext";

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
import ContinueActivity from "@/src/components/game/ContinueActivity";
import TTS_PrototypeUI from "../components/tts-modules/tts-ui";

export default function AppRoutes() {
  return (
    <ChildProvider>
      <Routes>

        {/* PUBLIC ROUTES */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />

        <Route path="/backend" element={<BackendConnection />} />
        <Route path="/tts-test" element={<TTS_PrototypeUI />} />

        {/* PROTECTED ROUTES */}
        <Route element={<ProtectedRoute />}>

          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/analysis" element={<Analysis />} />

          <Route
            path="/activity"
            element={<ContinueActivity />}
          />

          <Route path="/profiles" element={<Profile />} />

          <Route path="/settings" element={<Settings />} />

          {/* TEMPORARY GAME ROUTES */}
          <Route
            path="/select-game"
            element={<TEMP_SelectGame />}
          />

          <Route
            path="/ingame"
            element={<InGame />}
          />

        </Route>

      </Routes>
    </ChildProvider>
  );
}
