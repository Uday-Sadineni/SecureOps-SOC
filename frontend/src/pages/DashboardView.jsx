import PulsingDot from "../components/PulsingDot";
import StatCard from "../components/StatCard";
import ProgressBar from "../components/progressBar";
import StatusBar from "../components/statusBar";
import { useState } from "react";
import { useEffect } from "react";
import "./css/DashboardView.css";
import AlertBar from "../components/alertBar";
import { socket } from "../socket.js";

export default function Dashboardview() {
  const [data, setData] = useState([]);
  const [data2, setData2] = useState({});
  const [socCount, setSocCount] = useState(0);

  useEffect(() => {
    fetch("/pre-fetch-dashboard", {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((result) => {
        setData2(result);
      })
      .catch(console.error);

    const handler = (item) => {
      setData((prev) => {
        const updated = [item, ...prev];
        return updated.slice(0, 5);
      });
    };

    const handler2 = (item) => {
      setData2(item);
    };

    const handler3 = (item) => {
      setSocCount(item.count);
    };

    socket.on("new-alert", handler);
    socket.on("dashboardUpdate", handler2);
    socket.on("socClients", handler3);

    return () => {
      socket.off("new-alert", handler);
      socket.off("dashboardUpdate", handler2);
      socket.off("socClients", handler3);
    };
  }, []);
  return (
    <div className="mainpage-alerts">
      <div className="heading-wrap">
        <PulsingDot color="#5855fa" />
        <span className="live-alerts"> Operations center</span>
      </div>
      <div className="cards">
        <div className="div1">
          <StatCard
            tit="Live Alerts"
            num={data2.totalAlerts ? data2.totalAlerts : 0}
            des="Active incidents"
            color="#ff3b6b"
            img="♨"
          />
        </div>
        <div className="div2">
          <StatCard
            tit="Resolved"
            num={data2.resolved ? data2.resolved : 0}
            des="Till Now"
            color="#39d98a"
            img="☘"
          />
        </div>
        <div className="div3">
          <StatCard
            tit="In Progress"
            num={data2.inProgress ? data2.inProgress : 0}
            des="Being handled"
            color="#f7c948"
            img="🪝"
          />
        </div>
        <div className="div4">
          <StatCard
            tit="SOCL1 Online"
            num={socCount ? socCount : 0}
            des="Analysts active"
            color="#7b8cde"
            img="🫟"
          />
        </div>
        <div className="div5">
          <StatCard
            tit="SOCL2 Online"
            num={data2.soc2Online ? data2.soc2Online : 0}
            des="L2 Analysts"
            color="#a78bfa"
            img="☄"
          />
        </div>
        <div className="div6">
          <StatCard
            tit="Resolved Rate"
            num={`${data2.inProgress ? ((data2.inProgress / data2.resolved) * 100).toFixed(1) : 0}%`}
            des="Resolved/Alerts"
            color="#38bdf8"
            img="🥏"
          />
        </div>
      </div>
      <div className="bars">
        <ProgressBar
          heading={"Alert Breakdown"}
          critical={data2.criticalAlerts}
          high={data2.highAlerts}
          medium={data2.mediumAlerts}
          low={data2.lowAlerts}
        />
        <StatusBar
          heading={"RESOLVED STATUS"}
          head1={"RESOLVED"}
          head2={"THREATS"}
          resolved={data2.resolved}
          threats={data2.inProgress}
        />
      </div>
      <div className="recent-alerts">
        <div className="recent">Recent Alerts</div>
        <div className="recent-wrap">
          {data[0]
            ? data.map((item) => (
                <AlertBar
                  key={item._id}
                  alertno={item._id}
                  alerttype={item.type}
                  score={item.score}
                  isopen={item.isopen}
                  timestamp={item.timestamp}
                />
              ))
            : "no data to show"}
        </div>
      </div>
    </div>
  );
}
