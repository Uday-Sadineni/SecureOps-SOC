import "./css/progressBar.css";

export default function progressBar({ heading, critical, high, medium, low }) {
  const total = critical + high + medium + low;
  const criticalPer = total ? (critical / total) * 100 : 0;
  const highPer = total ? (high / total) * 100 : 0;
  const mediumPer = total ? (medium / total) * 100 : 0;
  const lowPer = total ? (low / total) * 100 : 0;
  return (
    <div className="progressBar">
      <div className="pro-title">{heading}</div>
      <div className="pro-wrap">
        <div
          className="pro-critical"
          style={{ width: `${criticalPer}%` }}
        ></div>
        <div className="pro-high" style={{ width: `${highPer}%` }}></div>
        <div className="pro-medium" style={{ width: `${mediumPer}%` }}></div>
        <div className="pro-low" style={{ width: `${lowPer}%` }}></div>
      </div>
      <div className="pro-stats">
        <div>
          <div className="pro-des">
            <div className="pro-box-cri"></div>
            <div className="pro-tit"> Critical</div>
            <div className="pro-num"> {critical} </div>
          </div>
          <div className="pro-des">
            <div className="pro-box-hig"></div>
            <div className="pro-tit"> High</div>
            <div className="pro-num"> {high} </div>
          </div>
        </div>
        <div>
          <div className="pro-des">
            <div className="pro-box-med"></div>
            <div className="pro-tit"> Medium</div>
            <div className="pro-num"> {medium} </div>
          </div>
          <div className="pro-des">
            <div className="pro-box-low"></div>
            <div className="pro-tit"> Low</div>
            <div className="pro-num"> {low} </div>
          </div>
        </div>
      </div>
    </div>
  );
}
