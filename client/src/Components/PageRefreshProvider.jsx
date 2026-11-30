import { useEffect, useState } from "react";
import { PageRefreshContext } from "./PageRefreshContext";

export default function PageRefreshProvider({ children }) {
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let inactive = document.visibilityState === "hidden" || !document.hasFocus();
    let lastRefresh = 0;

    const markInactive = () => {
      inactive = true;
    };

    const refreshWhenActive = () => {
      if (!inactive || document.visibilityState === "hidden") return;
      inactive = false;
      const now = Date.now();
      if (now - lastRefresh < 800) return;
      lastRefresh = now;
      setRefreshVersion((version) => version + 1);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") markInactive();
      else refreshWhenActive();
    };

    window.addEventListener("blur", markInactive);
    window.addEventListener("focus", refreshWhenActive);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("blur", markInactive);
      window.removeEventListener("focus", refreshWhenActive);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return <PageRefreshContext.Provider value={refreshVersion}>{children}</PageRefreshContext.Provider>;
}
