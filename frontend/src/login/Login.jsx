import "./login.css";
import { useState } from "react";

export default function Login({ setIsAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function checkAuth(e) {
    e.preventDefault();
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        setIsAuth(true);
      }
    } catch {
      console.log("error");
    }
  }
  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-heading-wrap">
          <div className="login-logo"> ⛉ </div>
          <div className="login-heading">SecureOPS Login</div>
          <div className="login-line">Surveillance & Monitoring Systems</div>
        </div>
        <form className="login-main-wrap" onSubmit={checkAuth}>
          <div className="labels">
            <label className="email"> COMPANY EMAIL </label>
            <input
              className="input-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
              placeholder="🖂     Email"
              required
            />
          </div>
          <div className="labels">
            <label className="email">PASSWORD </label>
            <input
              className="input-email"
              type="password"
              name="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              placeholder="⚿     Password"
              required
            />
          </div>
          <button className="submit" type="submit">
            AUTHORIZE ACCESS
          </button>
        </form>
        <div className="login-content-wrap">
          <div className="login-content">
            unauthorized access to strightly prohibited
            <br /> everything is logged and monitored
          </div>
        </div>
      </div>
    </div>
  );
}
