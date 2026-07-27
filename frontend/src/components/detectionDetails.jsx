import "./css/detectionDetails.css";
import { useState } from "react";

export default function DetectionDetails({ detector, onClose }) {
  console.log(detector);
  const [isActive, setIsActive] = useState();
  const [report, setReport] = useState("");
  if (!detector) return null;
  async function sendChanges(e) {
    e.preventDefault();
    try {
      const res = await fetch("/api/update/detector", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: detector._id, isActive, report }),
      });

      if (res.ok) {
        onClose();
      }
    } catch (err) {
      console.log("error in posting", err);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="details-card" onClick={(e) => e.stopPropagation()}>
        <div className="aled-head">
          <h2>Detector Details</h2>
          <button onClick={onClose} className="aled-btn">
            ✕
          </button>
        </div>
        <p>
          <b>Name:</b> {detector.name}
        </p>
        <p>
          <b>Last edited by: </b> {detector.lastEditedBy}
        </p>
        <p>
          <b>Active:</b> {detector.isActive ? "OPEN" : "CLOSED"}
        </p>
        <p>
          <b>Last edited:</b> {new Date(detector.lastEdited).toLocaleString()}
        </p>
        <p>
          <b>Rules:</b>
        </p>
        {Object.entries(detector.rules).map(([key, value]) => (
          <p key={key}>
            <b>{key} :</b> {String(value)}
          </p>
        ))}
        <form onSubmit={sendChanges}>
          <div className="act-div">
            <div className="actions">
              Active
              <label className="switch">
                <input
                  type="checkbox"
                  aria-label="Toggle Switch"
                  onChange={(e) => setIsActive(!e.target.checked)}
                />
                <span className="slider"></span>
              </label>
              Inactive
            </div>
          </div>
          <div className="report">
            <textarea
              placeholder="write report for rule / edit request"
              onChange={(e) => setReport(e.target.value)}
              required
            />
          </div>
          <div className="send-updates">
            <button type="submit"> SUBMIT </button>
          </div>
        </form>
      </div>
    </div>
  );
}
