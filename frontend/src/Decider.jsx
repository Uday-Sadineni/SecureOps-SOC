import { useState } from "react";
import { useEffect } from "react";
import { lazy, Suspense } from "react";
const App = lazy(() => import("./App.jsx"));
const Login = lazy(() => import("./login/Login.jsx"));

export default function Decider() {
  const [auth, setAuth] = useState(null);
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/me", {
          credentials: "include",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        });
        if (res.ok) {
          setAuth(true);
        } else {
          setAuth(false);
        }
      } catch {
        setAuth(false);
      }
    }
    checkAuth();
  }, []);
  if (auth === null) {
    return <div> checking cookies ....</div>;
  }
  return (
    <Suspense fallback={<div> loading ....</div>}>
      {auth ? <App setAuth={setAuth} /> : <Login setIsAuth={setAuth} />}
    </Suspense>
  );
}
