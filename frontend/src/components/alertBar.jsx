import Badge from "./badge";
import "./css/alertBar.css";

export default function AlertBar({
  alertno,
  alerttype,
  score,
  isopen,
  timestamp,
  onClick,
}) {
  return (
    <div>
      <div className="alertbar" onClick={onClick}>
        <div className="alertnum">{alertno}</div>
        <div className="alerttype">{alerttype}</div>
        <div className="need-gap">
          <Badge sevs={score} />
          <span className="isopen"> {isopen ? "OPEN" : "CLOSED"} </span>
        </div>
        <div className="timestamp"> {timestamp}</div>
      </div>
    </div>
  );
}
