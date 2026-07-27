import SideBar from "./components/sideBar";
import LiveAlertsView from "./pages/LiveAlertsView.jsx";
import ProfileView from "./pages/ProfileView.jsx";
import AllLogsView from "./pages/AllLogsView.jsx";
import DashboardView from "./pages/DashboardView.jsx";
import Management from "./pages/Management.jsx";
import { useState } from "react";
import "./App.css";
import { socket } from "./socket.js";
import { useEffect } from "react";

export default function App({ setAuth }) {
  const [active, setActive] = useState("DashboardView");

  useEffect(() => {
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="window">
      <div className="sidebar">
        <SideBar Active={active} setActive={setActive} setAuth={setAuth} />
      </div>
      <div className="Live-alerts">
        <div style={{ display: active === "DashboardView" ? "block" : "none" }}>
          <DashboardView />
        </div>

        <div style={{ display: active === "AllLogsView" ? "block" : "none" }}>
          <AllLogsView />
        </div>

        <div style={{ display: active === "ProfileView" ? "block" : "none" }}>
          <ProfileView />
        </div>

        <div
          style={{ display: active === "LiveAlertsView" ? "block" : "none" }}
        >
          <LiveAlertsView />
        </div>
        <div style={{ display: active === "Management" ? "block" : "none" }}>
          <Management />
        </div>
      </div>
    </div>
  );
}
