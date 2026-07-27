import "./css/StatCard.css";

export default function StatCard({ tit, num, des, color, img }) {
  return (
    <div
      className="StatCard"
      style={{
        background: `linear-gradient(90deg, transparent, ${color}33)`,
      }}
    >
      <div>
        <div className="card-title"> {tit}</div>
        <div className="card-Number" style={{ color: `${color}` }}>
          {num}
        </div>
        <div className="description"> {des}</div>
      </div>
      <div>
        <div className="card-img">{img}</div>
      </div>
    </div>
  );
}
