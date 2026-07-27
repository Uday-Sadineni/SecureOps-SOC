import "./css/badge.css";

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

export default function Badge({ sevs }) {
  const sev = comps[sevs?.toLowerCase()];

  return (
    <button
      className="badge"
      style={{ backgroundColor: sev.bg, color: sev.color }}
    >
      {sev.label}
    </button>
  );
}
