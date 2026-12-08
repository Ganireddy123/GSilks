import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import { AdminRoutes, DefaultRoutes } from "./Components/webRoutes/webroutes";
import PageRefreshProvider from "./Components/PageRefreshProvider";
import WishlistSync from "./Components/WishlistSync";

function PageBackButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const historyIndex = window.history.state?.idx;
  const hasPreviousEntry = Number.isInteger(historyIndex) && historyIndex > 0;
  const isAdminRoute = pathname.startsWith("/admin") && pathname !== "/admin/login";

  if (pathname === "/" || (pathname === "/admin" && !hasPreviousEntry)) return null;

  const goBack = () => {
    const currentIndex = window.history.state?.idx;
    if (Number.isInteger(currentIndex) && currentIndex > 0) {
      navigate(-1);
    } else {
      navigate(isAdminRoute ? "/admin" : "/", { replace: true });
    }
  };

  return (
    <Button
      onClick={goBack}
      startIcon={<ArrowBackIcon />}
      aria-label="Go back to the previous page"
      sx={{
        position: "fixed",
        left: 16,
        bottom: "calc(16px + env(safe-area-inset-bottom))",
        zIndex: (theme) => theme.zIndex.appBar - 1,
        px: 2,
        py: 1,
        border: "1px solid var(--color-border)",
        borderRadius: 999,
        bgcolor: "rgba(250,248,241,0.96)",
        color: "var(--color-maroon)",
        boxShadow: "0 4px 16px rgba(43, 38, 32, 0.16)",
        textTransform: "none",
        "&:hover": { bgcolor: "#fff" },
      }}
    >
      Back
    </Button>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <PageRefreshProvider>
        <ScrollToTop />
        <WishlistSync />
        <PageBackButton />
        <Routes>
          {DefaultRoutes.map(({ path, element }) => (
            <Route key={path} path={path} element={element} />
          ))}
          {AdminRoutes.map(({ path, element, children }) => (
            <Route key={path} path={path} element={element}>
              {children.map(({ path: childPath, element: childElement, index }) => (
                index
                  ? <Route key="admin-index" index element={childElement} />
                  : <Route key={childPath} path={childPath} element={childElement} />
              ))}
            </Route>
          ))}
        </Routes>
      </PageRefreshProvider>
    </BrowserRouter>
  );
}