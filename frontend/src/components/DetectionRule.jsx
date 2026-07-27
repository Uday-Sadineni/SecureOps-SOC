import "./css/DetectionRuleBar.css";

export default function DetectionRuleBar({ detector, onClick }) {
  return (
    <div className="detection-bar">
      <div className="det-num">{`0${detector.no}`}</div>
      <div className="det-name">{detector.name}</div>
      <div className="det-engine" style={{ fontFamily: "sans-serif" }}>
        {detector.isActive ? "Active" : "Inactive"}
      </div>
      <div className="det-edit">
        <button className="btn-edit" onClick={() => onClick(detector)}>
          <div className="btn-ed">
            <div>🖉 </div>
            <div>Edit </div>
          </div>
        </button>
      </div>
    </div>
  );
}
