import "./css/logbar.css";

export default function logBar({ time, logTitle, logComment, managed }) {
  return (
    <div className="logBar">
      <div className="timestamp"> {time} </div>
      <div className="log-tit"> {logTitle} </div>
      <div className="comment"> {logComment} </div>
      <div className="managed"> {managed} </div>
    </div>
  );
}
