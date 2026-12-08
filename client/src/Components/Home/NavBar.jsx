import { useEffect, useState } from "react";
import { Link as RouterLink, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import AppBar from "@mui/material/AppBar";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import logo from "../../assets/Logo.png";
import AppAPI from "../../API";
import { logoutUser } from "../../State/slices/authSlice";
import { usePageRefresh } from "../PageRefreshContext";

const DESKTOP_LINKS = [
  { label: "Shop all", to: "/shop" },
  { label: "Collections", to: "/collections" },
  { label: "Our story", to: "/about" },
  { label: "Contact", to: "/contact" },
];

const MOBILE_LINKS = [
  ...DESKTOP_LINKS.slice(0, 2),
  { label: "Our story", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "My orders", to: "/orders" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "FAQ", to: "/faq" },
];

const navLinkSx = {
  color: "rgba(35, 29, 27, 0.8)",
  fontSize: 11,
  letterSpacing: "0.22em",
  textDecoration: "none",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
  transition: "color 180ms ease",
  "&:hover, &.active": { color: "var(--color-maroon)" },
};

function SearchForm({ onSearch, mobile = false }) {
  const [query, setQuery] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={submit}
      sx={{
        display: "flex",
        alignItems: "center",
        width: mobile ? "100%" : 256,
        height: 36,
        border: "1px solid var(--color-border)",
        borderRadius: mobile ? 0 : 999,
        bgcolor: "rgba(255,255,255,0.42)",
        px: 1.25,
      }}
    >
      <SearchIcon aria-hidden="true" sx={{ fontSize: 17, color: "var(--color-muted)", mr: 1 }} />
      <TextField
        variant="standard"
        placeholder="Search sarees"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        slotProps={{ htmlInput: { "aria-label": "Search sarees" } }}
        sx={{
          flex: 1,
          "& .MuiInput-root:before, & .MuiInput-root:after": { display: "none" },
          "& input": { p: 0, fontSize: 12, color: "var(--color-ink)" },
        }}
      />
      {mobile && (
        <IconButton type="submit" aria-label="Submit saree search" size="small" sx={{ color: "var(--color-maroon)" }}>
          <SearchIcon sx={{ fontSize: 17 }} />
        </IconButton>
      )}
    </Box>
  );
}

export default function Navbar() {
  const refreshVersion = usePageRefresh();
  const [settings, setSettings] = useState({});
  const [settingsError, setSettingsError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const auth = useSelector((state) => state.auth);
  const cartCount = useSelector((state) => Number(state.cart.itemCount || 0));
  const wishlistCount = useSelector((state) => state.wishlist.items.length);
  const isLoggedIn = Boolean(auth.token);
  const isAdmin = auth.user?.role === "ADMIN";

  useEffect(() => {
    let active = true;
    AppAPI.getStoreSettings.get()
      .then((result) => {
        if (active) setSettings(result.data?.settings || {});
      })
      .catch((requestError) => {
        if (active) setSettingsError(requestError.message);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  const search = (query) => {
    navigate(query.trim() ? `/shop?search=${encodeURIComponent(query.trim())}` : "/shop");
    setMenuOpen(false);
  };

  const signOut = () => {
    setAccountAnchor(null);
    setMenuOpen(false);
    dispatch(logoutUser());
    navigate("/");
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          top: 0,
          zIndex: (theme) => theme.zIndex.appBar,
          color: "var(--color-ink)",
          bgcolor: "rgba(250,248,241,0.9)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(202,194,179,0.7)",
        }}
      >
        {settings.announcement && (
          <Box sx={{ bgcolor: "var(--color-maroon)", color: "#fff", py: 0.6, px: 2, textAlign: "center", fontSize: 11, letterSpacing: "0.08em" }}>
            {settings.announcement}
          </Box>
        )}
        <Toolbar
          disableGutters
          className="gsilks-container"
          sx={{
            minHeight: { xs: "64px !important", md: "80px !important" },
            display: "flex",
            justifyContent: "space-between",
            gap: { xs: 0.5, md: 1 },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.5, sm: 1.5 } }}>
            <IconButton
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen(true)}
              sx={{ display: "inline-flex", color: "var(--color-ink)", "@media (min-width:1024px)": { display: "none" } }}
            >
              <MenuIcon />
            </IconButton>
            <Box component={RouterLink} to="/" sx={{ display: "flex", alignItems: "center", gap: { xs: 0.6, sm: 1 }, textDecoration: "none", color: "var(--color-maroon)", whiteSpace: "nowrap" }}>
              <Box component="img" src={logo} alt="" aria-hidden="true" sx={{ width: { xs: 40, sm: 48, md: 54 }, height: { xs: 40, sm: 48, md: 54 }, ml: { xs: "-4px", md: "-8px" }, objectFit: "contain", flexShrink: 0 }} />
              <Box>
                <Typography sx={{ fontFamily: "var(--font-heading)", fontSize: { xs: 21, sm: 24, md: 26 }, fontWeight: 500, letterSpacing: { xs: "0.2em", sm: "0.32em" }, lineHeight: 1 }}>
                  GSILKS
                </Typography>
                <Typography sx={{ display: "none", mt: 0.55, color: "var(--color-muted)", fontSize: 9, letterSpacing: "0.34em", textTransform: "uppercase", "@media (min-width:640px)": { display: "block" } }}>
                  Handloom Silk Sarees
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box component="nav" aria-label="Main navigation" sx={{ display: "none", alignItems: "center", gap: 1.5, "@media (min-width:1024px)": { display: "flex" }, "@media (min-width:1200px)": { gap: 3.5 } }}>
            {DESKTOP_LINKS.map((link) => (
              <Typography key={link.to} component={NavLink} to={link.to} sx={navLinkSx}>
                {link.label}
              </Typography>
            ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0, md: 1 } }}>
            <Box sx={{ display: "none", "@media (min-width:768px)": { display: "block" }, "@media (min-width:768px) and (max-width:1199px)": { "& form[role=search]": { width: 220 } } }}>
              <SearchForm onSearch={search} />
            </Box>
            <IconButton aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} saved` : ""}`} component={RouterLink} to="/wishlist" sx={{ color: "var(--color-ink)" }}>
              <Badge badgeContent={wishlistCount} color="primary" invisible={!wishlistCount} sx={{ "& .MuiBadge-badge": { minWidth: 16, height: 16, fontSize: 10, bgcolor: "var(--color-maroon)" } }}>
                <FavoriteBorderIcon sx={{ fontSize: 19 }} />
              </Badge>
            </IconButton>
            {isLoggedIn ? (
              <>
                <IconButton aria-label="Open account menu" onClick={(event) => setAccountAnchor(event.currentTarget)} sx={{ color: "var(--color-ink)" }}>
                  <AccountCircleOutlinedIcon sx={{ fontSize: 19 }} />
                </IconButton>
                <Menu anchorEl={accountAnchor} open={Boolean(accountAnchor)} onClose={() => setAccountAnchor(null)}>
                  <Box sx={{ px: 2, py: 1, minWidth: 200 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{auth.user?.name || "Your account"}</Typography>
                    <Typography sx={{ color: "var(--color-muted)", fontSize: 12 }}>{auth.user?.email}</Typography>
                  </Box>
                  <MenuItem component={RouterLink} to={isAdmin ? "/admin/profile" : "/profile"} onClick={() => setAccountAnchor(null)}>Profile</MenuItem>
                  <MenuItem component={RouterLink} to="/orders" onClick={() => setAccountAnchor(null)}>My orders</MenuItem>
                  <MenuItem component={RouterLink} to="/account/addresses" onClick={() => setAccountAnchor(null)}>Address book</MenuItem>
                  <MenuItem component={RouterLink} to="/wishlist" onClick={() => setAccountAnchor(null)}>Wishlist</MenuItem>
                  {isAdmin && <MenuItem component={RouterLink} to="/admin/dashboard" onClick={() => setAccountAnchor(null)}>Admin dashboard</MenuItem>}
                  <MenuItem onClick={signOut}>Sign out</MenuItem>
                </Menu>
              </>
            ) : (
              <Button component={RouterLink} to="/login" sx={{ display: { xs: "none", sm: "inline-flex" }, minWidth: 0, px: 1, color: "var(--color-ink)", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase" }}>
                Sign in
              </Button>
            )}
            <IconButton aria-label={`Shopping bag${cartCount ? `, ${cartCount} items` : ""}`} component={RouterLink} to="/cart" sx={{ color: "var(--color-ink)" }}>
              <Badge badgeContent={cartCount} color="primary" invisible={!cartCount} sx={{ "& .MuiBadge-badge": { minWidth: 16, height: 16, fontSize: 10, bgcolor: "var(--color-maroon)" } }}>
                <ShoppingBagOutlinedIcon sx={{ fontSize: 19 }} />
              </Badge>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      {settingsError && (
        <Box role="alert" sx={{ position: "fixed", zIndex: (theme) => theme.zIndex.appBar + 1, top: { xs: 64, md: 80 }, left: 0, right: 0, px: 2, py: 0.75, bgcolor: "#fff4f4", color: "var(--color-maroon)", textAlign: "center", fontSize: 12 }}>
          {settingsError}
        </Box>
      )}

      <Drawer
        anchor="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        slotProps={{ paper: { sx: { width: "86vw", maxWidth: 400, bgcolor: "var(--color-ivory)", px: 3, pt: 3 } } }}
      >
        <Box component={RouterLink} to="/" onClick={() => setMenuOpen(false)} sx={{ mb: 3, display: "flex", alignItems: "center", gap: 3, color: "var(--color-maroon)", textDecoration: "none" }}>
          <Box component="img" src={logo} alt="" aria-hidden="true" sx={{ width: 80, height: 80, objectFit: "contain", flexShrink: 0 }} />
          <Box>
            <Typography sx={{ fontFamily: "var(--font-heading)", fontSize: 25, letterSpacing: "0.32em" }}>GSILKS</Typography>
            <Typography sx={{ color: "var(--color-muted)", fontSize: 9, letterSpacing: "0.34em", textTransform: "uppercase" }}>Handloom Silk Sarees</Typography>
          </Box>
        </Box>
        <SearchForm mobile onSearch={search} />
        <List sx={{ mt: 2 }}>
          {MOBILE_LINKS.map((link) => (
            <ListItemButton key={link.to} component={RouterLink} to={link.to} onClick={() => setMenuOpen(false)} sx={{ px: 0, py: 1.2, borderBottom: "1px solid var(--color-border)", "& .MuiListItemText-primary": { fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase" } }}>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
          {isLoggedIn ? (
            <>
              <ListItemButton component={RouterLink} to={isAdmin ? "/admin/dashboard" : "/profile"} onClick={() => setMenuOpen(false)} sx={{ px: 0, py: 1.2 }}>
                <ListItemText primary={isAdmin ? "Admin dashboard" : "My profile"} />
              </ListItemButton>
              <ListItemButton onClick={signOut} sx={{ px: 0, py: 1.2, color: "var(--color-maroon)" }}>
                <ListItemText primary="Sign out" />
              </ListItemButton>
            </>
          ) : (
            <ListItemButton component={RouterLink} to="/login" onClick={() => setMenuOpen(false)} sx={{ px: 0, py: 1.2 }}>
              <ListItemText primary="Sign in" />
            </ListItemButton>
          )}
        </List>
      </Drawer>
    </>
  );
}
