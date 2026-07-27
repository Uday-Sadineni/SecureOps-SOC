import PulsingDot from "../components/PulsingDot";
import Logbar from "../components/logBar";
import StatusBar from "../components/statusBar";
import ProgressBar from "../components/progressBar";
import { useEffect } from "react";
import { useState } from "react";
import "./css/ProfileView.css";

export default function ProfileView() {
  const [data, setData] = useState(null);
  useEffect(() => {
    async function fetchProfile() {
      await fetch("/api/profile", {
        credentials: "include",
      })
        .then((res) => res.json())
        .then(setData)
        .catch(console.error);
    }
    fetchProfile();
  }, []);
  if (!data) {
    return <div>Loading...</div>;
  }

  return (
    <div className="soc-profile">
      <div className="heading-wrap">
        <PulsingDot color="#39d98a" />
        <span className="live-alerts"> Analyst Profile </span>
      </div>
      <div className="profile-card">
        <div className="profile-image-section">
          <div className="soc-img"></div>
        </div>

        <div className="profile-info">
          <div className="soc-name">{data.profile.name}</div>
          <div className="soc-role"> {data.profile.role}</div>
          <div className="profile-divider"></div>
          <div className="profile-detail">
            <span>ID</span>
            <p>{`SOCL01:${data.profile._id}`}</p>
          </div>
          <div className="profile-detail">
            <span>Shift</span>
            <p>{data.profile.shift}</p>
          </div>
          <div className="profile-detail">
            <span>Email</span>
            <p>{data.profile.email}</p>
          </div>
        </div>
      </div>
      <div className="soc-stats">
        <div>Analyst Performance :</div>
        <div className="soc-stat-cards">
          <ProgressBar
            heading={"Alerts solved"}
            critical={data.profile.critical}
            high={data.profile.high}
            medium={data.profile.medium}
            low={data.profile.low}
          />
          <StatusBar
            heading={"POSITIVE STATUS"}
            head1={"TRUE"}
            head2={"FALSE"}
            resolved={data.profile.true}
            threats={data.profile.false}
          />
        </div>
      </div>
      <div className="soc-logs">
        Recent activity :
        {data.logs.length > 0
          ? data.logs.map((item) => {
              return (
                <Logbar
                  key={item._id}
                  logComment={item._id}
                  logTitle={item.type}
                  managed={item.score}
                  time={item.timestamp}
                />
              );
            })
          : "Loading Data..."}
      </div>
    </div>
  );
}
