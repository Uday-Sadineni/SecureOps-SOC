import StatCard from "../components/StatCard";
import PulsingDot from "../components/PulsingDot";
import DetectionRuleBar from "../components/DetectionRule";
import DetectionDetails from "../components/detectionDetails";
import { useState } from "react";
import "./css/Management.css";
import { useEffect } from "react";

export default function Management() {
  const [data, setData] = useState([]);
  const [selectedDetector, setSelectedDetector] = useState(null);
  const [newRule, setNewRule] = useState(false);

  useEffect(() => {
    async function fetchDetectors() {
      try {
        const res = await fetch("/api/detectordata", {
          credentials: "include",
        });
        const json = await res.json();
        const detectors = Object.values(json.detectorConfig);
        setData(detectors);
      } catch (err) {
        console.error(err);
      }
    }

    fetchDetectors();
  }, []);

  return (
    <div className="mainpage-alerts">
      <div className="heading-wrap">
        <PulsingDot color="#39d98a" />
        <span className="live-alerts"> Management </span>
      </div>
      <div className="man-cards">
        <StatCard
          tit={"Detector Engine"}
          num={5}
          des={"Detectors online"}
          color={"#39d98a"}
          img={"🧩"}
        />
        <StatCard
          tit={"Detection Rules"}
          num={5}
          des={"Active Rules"}
          color={"#38bdf8"}
          img={"🫆"}
        />
        <StatCard
          tit={"Detection Rules"}
          num={0}
          des={"Inactive Rules"}
          color={"#f7c948"}
          img={"🚧"}
        />
      </div>
      <div className="rules-wrap">
        <div className="recent"> Detection Rules :</div>
        <div>
          <button className="add-rule" onClick={() => setNewRule(true)}>
            {" "}
            + new rule
          </button>
        </div>
        {newRule ? (
          <form className="new-rule-wrap">
            <div>
              <input
                className="rule-name"
                type="text"
                required
                placeholder="Rule name"
              />
            </div>
            <div>
              <textarea
                className="rule-des"
                placeholder="Provide rule description for new rule"
                required
              />
            </div>
            <div className="btn-div">
              <button
                onClick={() => setNewRule(false)}
                type="reset"
                className="rule-btn"
              >
                cancel
              </button>
              <button className="rule-submit" type="submit">
                Submit
              </button>
            </div>
          </form>
        ) : (
          ""
        )}
        <div>
          {data.length > 0 ? (
            data.map((item) => (
              <DetectionRuleBar
                key={item._id}
                detector={item}
                onClick={setSelectedDetector}
              />
            ))
          ) : (
            <p>Loading...</p>
          )}
        </div>
        <DetectionDetails
          detector={selectedDetector}
          onClose={() => setSelectedDetector(null)}
        />
      </div>
    </div>
  );
}
