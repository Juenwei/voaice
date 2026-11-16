import { useLocation } from "react-router-dom";
import Topbar from "./Topbar";

export default function Header() {
  const { pathname } = useLocation();

  if (pathname === "/login") {
    return null;
  }

  return (
    <div className="relative z-50 bg-teal-50/70">
      <Topbar />
    </div>
  );
}