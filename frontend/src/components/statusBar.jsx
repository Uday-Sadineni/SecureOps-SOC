import "./css/statusBar.css";

export default function statusBar({
  heading,
  head1,
  head2,
  resolved,
  threats,
}) {
  const total = resolved + threats;
  const resolvedPercentage = total ? (resolved / total) * 100 : 0;
  const threatPercentage = total ? (threats / total) * 100 : 0;

  return (
    <div className="statusBar">
      <div className="stat-tit"> {heading}</div>
      <div className="stat-progressbar">
        <div className="done" style={{ width: `${resolvedPercentage}%` }}></div>
        <div className="undone" style={{ width: `${threatPercentage}%` }}></div>
      </div>
      <div className="stat-des">
        <div className="stat-done-set">
          <span className="stat-done-box"></span>
          <div className="stat-done-tit"> {head1} </div>
          <div className="stat-done-num">{resolved}</div>
        </div>
        <div className="stat-undone-set">
          <span className="stat-undone-box"></span>
          <div className="stat-undone-tit"> {head2} </div>
          <div className="stat-undone-num">{threats}</div>
        </div>
      </div>
    </div>
  );
}
