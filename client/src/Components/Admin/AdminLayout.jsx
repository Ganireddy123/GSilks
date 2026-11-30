import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import { ThemeProvider } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import AdminSidebar from "./AdminSidebar";
import adminTheme, { adminColors } from "./adminTheme";
import { logoutUser } from "../../State/slices/authSlice";

export default function AdminLayout() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const signOut = () => {
    dispatch(logoutUser());
    navigate("/admin/login", { replace: true });
  };

  return (
    <ThemeProvider theme={adminTheme}>
      <GlobalStyles styles={{
        ".admin-shell *:focus-visible": {
          outline: `1px solid ${adminColors.maroon}`,
          outlineOffset: 2,
        },
      }} />
      <Box className="admin-shell" sx={{ minHeight: "100vh", bgcolor: adminColors.page, color: adminColors.ink }}>
        <Box component="header" sx={{ height: { xs: "auto", md: 131 }, minHeight: 131, bgcolor: "#fff", borderBottom: `1px solid ${adminColors.border}`, px: { xs: "20px", md: "48px" }, boxSizing: "border-box" }}>
          <Box sx={{ minHeight: 70, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
            <Link to="/admin" style={{ display: "inline-flex", alignItems: "baseline", gap: 20, color: "inherit", textDecoration: "none", flexShrink: 0 }}>
              <Typography component="span" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 24, fontWeight: 400, letterSpacing: "0.4em", color: adminColors.maroon }}>
                GSILKS
              </Typography>
              <Typography component="span" sx={{ fontFamily: '"Inter", Arial, sans-serif', fontSize: 11, letterSpacing: "0.2em", color: adminColors.muted }}>
                ADMIN
              </Typography>
            </Link>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: { xs: 1.5, sm: 2.5 }, ml: "auto" }}>
              <Button component="a" href="/" target="_blank" rel="noreferrer" sx={{ minWidth: 0, p: 0, color: adminColors.muted, fontSize: 13, letterSpacing: "0.15em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                View store
              </Button>
              <Typography sx={{ display: { xs: "none", sm: "block" }, color: adminColors.muted, fontSize: 14, whiteSpace: "nowrap" }}>
                {user?.email || ""}
              </Typography>
              <Button onClick={signOut} sx={{ minWidth: 0, p: 0, color: adminColors.ink, fontSize: 13, letterSpacing: "0.15em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                Sign out
              </Button>
            </Box>
          </Box>
          <AdminSidebar />
        </Box>
        <Box component="main" sx={{ minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>
    </ThemeProvider>
  );
}
