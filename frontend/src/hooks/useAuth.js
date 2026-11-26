import { useEffect, useState } from "react";
import api from "../services/api";

export function useAuth(onAuthenticated) {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("studymate_token");
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
        onAuthenticated?.();
      })
      .catch(() => {
        localStorage.removeItem("studymate_token");
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const loginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    onAuthenticated?.();
  };

  const logout = () => {
    localStorage.removeItem("studymate_token");
    setUser(null);
  };

  return { user, checkingAuth, loginSuccess, logout };
}
