import PulsingDot from "./PulsingDot";
import "./css/sideBar.css";
import { useState } from "react";
import { useEffect } from "react";

export default function SideBar({ Active, setActive, setAuth }) {
  const [connected, setConnected] = useState(false);
  const items = [
    { id: "DashboardView", name: " Dashboard ", symbol: " ⬡ " },
    { id: "LiveAlertsView", name: " Live Alerts ", symbol: " ⛻ " },
    { id: "AllLogsView", name: " All Logs ", symbol: " ≡ " },
    { id: "ProfileView", name: " My Profile ", symbol: " ◈ " },
    { id: "Management", name: "Management", symbol: " ⛁ " },
  ];
  useEffect(() => {
    async function ping() {
      try {
        const res = await fetch("/ping", {
          credentials: "include",
        });

        if (!(res.status === 200)) {
          setAuth(false);
          return;
        }

        if (res.ok) {
          setConnected(true);
        }
      } catch {
        setConnected(false);
        setAuth(false);
      }
    }

    ping();
    const interval = setInterval(ping, 10000);

    return () => clearInterval(interval);
  });
  return (
    <div className="aside">
      <div className="logo-wrapper">
        <div className="logo-wrap-2">
          <div className="logo"> ⛉ </div>
          <div className="title-wraper">
            <div className="secureops">SecureOps</div>
            <div className="socplatform">SOC PLATFORM</div>
          </div>
        </div>
      </div>
      <nav className="nav">
        {items.map((item) => {
          return (
            <button
              key={item.id}
              className={item.id === Active ? "btn-active" : "btn"}
              onClick={() => setActive(item.id)}
            >
              <span
                className={item.id === Active ? "pic-span-active" : "pic-span"}
              >
                {item.symbol}
              </span>
              <span
                className={
                  item.id === Active ? "title-span-active" : "title-span"
                }
              >
                {item.name}
              </span>
            </button>
          );
        })}
      </nav>
      <div className="status">
        <div className="connected">
          <div>
            <PulsingDot color={connected ? "#39d98a" : "#ff3b6b"} />
          </div>
          <span
            className="connected-title"
            style={{ color: `${connected ? "#39d98a" : "#ff3b6b"}` }}
          >
            {connected ? "SIEM Connected" : "Not Connected"}
          </span>
        </div>
        <div className="socket"> Socket.io ⬩ Live</div>
      </div>
    </div>
  );
}
