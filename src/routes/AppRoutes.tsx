
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/src/components/ProtectedRoute";

import Home from "@/src/pages/Home";
import Login from "@/src/pages/Login";
import Analysis from "@/src/pages/Analysis";
import ContinueActivity from "@/src/components/game/ContinueActivity";
import Dashboard from "@/src/pages/Dashboard";
import Settings from "../pages/Settings";
import Profile from "../pages/Profile";
import InGame from "../pages/GamePage";
import TEMP_SelectGame from "../pages/TEMP_SelectGame";
import BackendConnection from "../pages/BackendConnection";
import TTS_PrototypeUI from "../components/tts-modules/tts-ui";


export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/backend" element={<BackendConnection />} />

    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/backend" element={<BackendConnection />} />
            <Route path="/tts-test" element={<TTS_PrototypeUI />} />

            {/* Protected Routes - Need to sign in */}
            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/analysis" element={<Analysis />} />
                <Route path="/activity" element={<Activity />} />
                <Route path="/profiles" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                {/* TEMP */}
                <Route path="/select-game" element={<TEMP_SelectGame />} />
                <Route path="/ingame" element={<InGame />} />
            </Route>
        </Routes>

    )
}
