import PulsingDot from "../components/PulsingDot";
import LogBar from "../components/logBar";
import "./css/AllLogsView.css";
import { socket } from "../socket.js";
import { useState } from "react";
import { useEffect } from "react";

export default function AllLogsView() {
  const [log, setLog] = useState([]);
  useEffect(() => {
    const log_handler = (item) => {
      setLog((prev) => [item, ...prev].slice(0, 50));
    };
    socket.on("new-log", log_handler);

    return () => {
      socket.off("new-log", log_handler);
    };
  }, []);
  return (
    <div className="mainpage-alerts">
      <div className="heading-wrap">
        <PulsingDot color="#ff8c42" />
        <span className="live-alerts"> All Logs </span>
      </div>
      <div className="container">
        {log[0]
          ? log.map((item) => (
              <LogBar
                key={item._id}
                time={item.time}
                logTitle={item.logTitle}
                logComment={item.logComment}
                managed={item.managed}
              />
            ))
          : "No logs to show"}
      </div>
    </div>
  );
}
