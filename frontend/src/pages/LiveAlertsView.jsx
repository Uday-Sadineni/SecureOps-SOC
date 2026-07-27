import { useEffect } from "react";
import PulsingDot from "../components/PulsingDot.jsx";
import AlertBar from "../components/alertBar.jsx";
import AlertDetails from "../components/alertDetails.jsx";
import "./css/LiveAlertsView.css";
import { useState } from "react";
import { socket } from "../socket.js";

export default function LiveAlertsView() {
  const [data, setData] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const filterData =
    filter === "ALL"
      ? data
      : data.filter((item) => item.score.toUpperCase() === filter);
  const comps = {
    critical: {
      color: "#ff3b6b",
      bg: "rgba(255,59,107,0.12)",
      label: "CRITICAL",
    },
    high: { color: "#ff8c42", bg: "rgba(255,140,66,0.12)", label: "HIGH" },
    medium: { color: "#f7c948", bg: "rgba(247,201,72,0.12)", label: "MEDIUM" },
    low: { color: "#39d98a", bg: "rgba(57,217,138,0.12)", label: "LOW" },
  };
  const getButtonColors = (score) => {
    if (filter !== score.toUpperCase()) return {};

    return {
      backgroundColor: comps[score].bg,
      color: comps[score].color,
    };
  };
  useEffect(() => {
    fetch("/pre-fetch-logs", {
      credentials: "include",
    })
      .then((res) => res.json())
      .then(setData)
      .catch(console.error);

    const handler = (item) => {
      setData((prev) => [item, ...prev]);
    };

    socket.on("new-alert", handler);

    return () => {
      socket.off("new-alert", handler);
    };
  }, []);
  return (
    <div className="mainpage-alerts">
      <div className="heading-wrap">
        <PulsingDot color="#ff3b6b" />
        <span className="live-alerts"> Live Alerts</span>
      </div>
      <div className="filter-wrap">
        <button
          className={filter === "ALL" ? "btns1" : "btns"}
          onClick={() => setFilter("ALL")}
        >
          ALL
        </button>
        <button
          style={getButtonColors("critical")}
          className={filter === "CRITICAL" ? "btns1" : "btns"}
          onClick={() => setFilter("CRITICAL")}
        >
          CRITICAL
        </button>
        <button
          style={getButtonColors("high")}
          className={filter === "HIGH" ? "btns1" : "btns"}
          onClick={() => setFilter("HIGH")}
        >
          HIGH
        </button>
        <button
          style={getButtonColors("medium")}
          className={filter === "MEDIUM" ? "btns1" : "btns"}
          onClick={() => setFilter("MEDIUM")}
        >
          MEDIUM
        </button>
        <button
          style={getButtonColors("low")}
          className={filter === "LOW" ? "btns1" : "btns"}
          onClick={() => setFilter("LOW")}
        >
          LOW
        </button>
      </div>
      <div className="alerts">
        {filterData.length > 0
          ? filterData.map((item) => (
              <AlertBar
                key={item._id}
                alertno={item._id}
                alerttype={item.type}
                score={item.score}
                isopen={item.isopen}
                timestamp={item.timestamp}
                onClick={() => setSelectedAlert(item)}
              />
            ))
          : "No Live Alerts .."}
      </div>
      <AlertDetails
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
      />
    </div>
  );
}
