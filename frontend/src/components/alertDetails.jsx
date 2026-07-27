import "./css/alertDetails.css";
import { useState } from "react";

export default function AlertDetails({ alert, onClose }) {
  const [isClosed, setIsClosed] = useState(false);
  const [assignTo, setAssignTo] = useState("me");
  const [report, setReport] = useState("");
  if (!alert) return null;
  async function sendChanges(e) {
    e.preventDefault();
    try {
      const res = await fetch("/api/update/alert", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: alert._id, isClosed, assignTo, report }),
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
          <h2>Alert Details</h2>
          <button onClick={onClose} className="aled-btn">
            ✕
          </button>
        </div>
        <p>
          <b>Type:</b> {alert.type}
        </p>
        <p>
          <b>IP: </b> {alert.ip}
        </p>
        <p>
          <b>Score:</b> {alert.score}
        </p>
        <p>
          <b>Status:</b> {alert.isopen ? "OPEN" : "CLOSED"}
        </p>
        <p>
          <b>Timestamp:</b> {new Date(alert.timestamp).toLocaleString()}
        </p>
        <form onSubmit={sendChanges}>
          <div className="act-div">
            <div className="actions">
              Open
              <label className="switch">
                <input
                  type="checkbox"
                  aria-label="Toggle Switch"
                  onChange={(e) => setIsClosed(e.target.checked)}
                />
                <span className="slider"></span>
              </label>
              Close
            </div>
            <div className="assigne">
              Assign to :
              <select
                className="assign"
                onChange={(e) => setAssignTo(e.target.value)}
                required
              >
                <option value={"me"}>me</option>
                <option value={"l2"}>soc L2</option>
                <option value={"admin"}> admin</option>
              </select>
            </div>
          </div>
          <div className="report">
            <textarea
              placeholder="write report for alert"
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
