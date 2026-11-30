import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router-dom";
import Navbar from "./Home/NavBar";
import Footer from "./Home/Footer";
import { ACCOUNT_COLORS, ACCOUNT_SERIF, ACCOUNT_SANS, accountPrimaryButtonSx } from "./accountDesign";

const navigation = [
  { label: "Profile", to: "/profile" },
  { label: "My orders", to: "/orders" },
  { label: "Address book", to: "/account/addresses" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "Password", to: "/profile?tab=security" },
];

export default function AccountPageShell({ active, title, description, actions, children }) {
  return (
    <>
      <Navbar />
      <Box component="main" sx={{ minHeight: "65vh", bgcolor: ACCOUNT_COLORS.page, color: ACCOUNT_COLORS.ink }}>
        <Box sx={{ width: "100%", maxWidth: 1340, mx: "auto", px: { xs: 2.5, md: 0 }, pt: { xs: 2, md: 2 }, pb: 8 }}>
          <Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 13, letterSpacing: "0.28em", textTransform: "uppercase" }}>
            Your account
          </Typography>
          <Typography component="h1" sx={{ mt: 2, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: { xs: 36, md: 40 }, fontWeight: 400, lineHeight: 1.1 }}>
            My GSILKS
          </Typography>

          <Box sx={{ mt: { xs: 4, md: 7.25 }, display: "grid", gridTemplateColumns: { xs: "1fr", md: "220px minmax(0, 1fr)" }, columnGap: { md: 3.5, lg: 10 }, alignItems: "start" }}>
            <Box component="nav" aria-label="Your account" sx={{ display: "flex", flexDirection: { xs: "row", md: "column" }, flexWrap: "wrap", columnGap: { xs: 2.5, md: 0 }, rowGap: { xs: 1.5, md: 0 }, mb: { xs: 3, md: 0 }, pt: { md: 0.5 }, pl: { md: 2.5 } }}>
              {navigation.map((item) => {
                const selected = item.label === active;
                return (
                  <Typography
                    key={item.label}
                    component={RouterLink}
                    to={item.to}
                    aria-current={selected ? "page" : undefined}
                    sx={{
                      display: "block",
                      py: { md: 1.25 },
                      color: selected ? ACCOUNT_COLORS.maroon : ACCOUNT_COLORS.body,
                      fontFamily: ACCOUNT_SANS,
                      fontSize: 13,
                      letterSpacing: "0.18em",
                      textDecoration: "none",
                      textTransform: "uppercase",
                      "&:hover": { color: ACCOUNT_COLORS.maroon },
                      "&:focus-visible": { outline: "2px solid #B8893C", outlineOffset: 3 },
                    }}
                  >
                    {item.label}
                  </Typography>
                );
              })}
            </Box>

            <Box component="section" sx={{ minWidth: 0 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                <Box>
                  <Typography component="h2" sx={{ color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 30, fontWeight: 400, lineHeight: 1.15 }}>
                    {title}
                  </Typography>
                  {description && (
                    <Typography sx={{ mt: 1, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 17, lineHeight: 1.5 }}>
                      {description}
                    </Typography>
                  )}
                </Box>
                {actions}
              </Box>
              <Box sx={{ mt: 4 }}>{children}</Box>
            </Box>
          </Box>
        </Box>
      </Box>
      <Footer />
    </>
  );
}

export function AccountEmptyState({ title, description, action, icon }) {
  return (
    <Box sx={{ minHeight: { xs: 280, md: 308 }, border: `1px dashed ${ACCOUNT_COLORS.border}`, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", px: 2.5, textAlign: "center" }}>
      {icon}
      <Typography component="h3" sx={{ mt: icon ? 2 : 0, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 27, fontWeight: 400, lineHeight: 1.2 }}>
        {title}
      </Typography>
      <Typography sx={{ mt: 1.25, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 17, lineHeight: 1.5 }}>
        {description}
      </Typography>
      {action && (
        <Button component={RouterLink} to={action.to} sx={{ ...accountPrimaryButtonSx, mt: 3.5 }}>
          {action.label}
        </Button>
      )}
    </Box>
  );
}
