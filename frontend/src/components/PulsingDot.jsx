// PulsingDot.jsx
import "./css/PulsingDot.css";

export default function PulsingDot({ color }) {
  return (
    <div className="pulse-container">
      <div className="pulse-ring" style={{ background: color }} />
      <div className="pulse-core" style={{ background: color }} />
    </div>
  );
}
