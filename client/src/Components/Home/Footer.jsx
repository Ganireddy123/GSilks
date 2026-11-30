import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import InstagramIcon from "@mui/icons-material/Instagram";
import LocalPhoneOutlinedIcon from "@mui/icons-material/LocalPhoneOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import AppAPI from "../../API";
import { usePageRefresh } from "../PageRefreshContext";

const columns = [
  {
    heading: "Shop",
    links: [
      { label: "Shop all sarees", to: "/shop" },
      { label: "Collections", to: "/collections" },
      { label: "Wishlist", to: "/wishlist" },
      { label: "My orders", to: "/orders" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "FAQ", to: "/faq" },
      { label: "Shipping & delivery", to: "/shipping-policy" },
      { label: "Returns & refunds", to: "/returns-policy" },
      { label: "Contact us", to: "/contact" },
    ],
  },
];

const legalLinks = [
  { label: "Privacy policy", to: "/privacy-policy" },
  { label: "Terms of service", to: "/terms" },
  { label: "Our story", to: "/about" },
];

const linkStyle = {
  color: "var(--color-muted)",
  fontSize: 13,
  textDecoration: "none",
  "&:hover": { color: "var(--color-maroon)" },
};

const iconStyle = { color: "var(--color-gold)", fontSize: 17 };

export default function Footer() {
  const refreshVersion = usePageRefresh();
  const [email, setEmail] = useState("");
  const [settings, setSettings] = useState({});
  const [settingsError, setSettingsError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toastOpen, setToastOpen] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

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

  const subscribe = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      setToastOpen(true);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await AppAPI.subscribeNewsletter.post(undefined, { email: normalizedEmail, source: "homepage" });
      setSubscribed(true);
      setEmail("");
    } catch (requestError) {
      setError(requestError.message);
      setToastOpen(true);
    } finally {
      setSaving(false);
    }
  };

  const whatsapp = String(settings.whatsapp_number || "").replace(/[^\d]/g, "");
  const hasContactDetails = Boolean(whatsapp || settings.support_phone || settings.support_email || settings.instagram_url);

  return (
    <>
      <Box component="section" aria-label="Newsletter and international orders" sx={{ bgcolor: "rgba(235,225,207,0.5)", borderTop: "1px solid var(--color-border)", py: 8 }}>
        <Box className="gsilks-container">
          {settingsError && <Alert severity="warning" sx={{ mb: 3 }}>{settingsError}</Alert>}
          <Grid container columnSpacing={{ lg: 6 }} rowSpacing={4}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={{ mb: 1.5, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>
                The GSILKS letter
              </Typography>
              <Typography component="h2" sx={{ mb: 1, fontFamily: "var(--font-heading)", fontSize: { xs: 30, sm: 36 }, fontWeight: 300, lineHeight: 1.1 }}>
                New weaves, first look
              </Typography>
              <Typography sx={{ maxWidth: 480, mb: 2.5, color: "var(--color-muted)", fontSize: 14, lineHeight: 1.6 }}>
                A short note when a new collection reaches us. No daily mail, no noise.
              </Typography>
              {subscribed ? (
                <Box role="status" sx={{ maxWidth: 520, border: "1px solid var(--color-gold)", bgcolor: "rgba(255,255,255,0.45)", px: 2, py: 1.5 }}>
                  <Typography sx={{ color: "var(--color-ink)", fontSize: 14 }}>
                    Your email is saved. The newsletter is not being sent yet — we will write to you once it starts.
                  </Typography>
                </Box>
              ) : (
                <Box component="form" noValidate onSubmit={subscribe} sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, maxWidth: 560 }}>
                  <TextField
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Your email address"
                    required
                    size="small"
                    slotProps={{ htmlInput: { "aria-label": "Newsletter email address" } }}
                    sx={{ flex: 1, "& .MuiOutlinedInput-root": { height: 44, borderRadius: 0, bgcolor: "rgba(255,255,255,0.65)" } }}
                  />
                  <Button type="submit" disabled={saving} variant="contained" sx={{ minWidth: 132, minHeight: 44, borderRadius: 0, bgcolor: "var(--color-maroon)", color: "#fff", fontSize: 13, fontWeight: 500, "&:hover": { bgcolor: "hsl(354 77% 18%)" } }}>
                    {saving ? "Saving…" : "Join the list"}
                  </Button>
                </Box>
              )}
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ borderLeft: { md: "1px solid var(--color-border)" }, borderTop: { xs: "1px solid var(--color-border)", md: "none" }, pl: { md: 6 }, pt: { xs: 4, md: 0 } }}>
              <Typography sx={{ mb: 1.5, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>
                Ordering from abroad?
              </Typography>
              <Typography component="h2" sx={{ mb: 1, fontFamily: "var(--font-heading)", fontSize: { xs: 30, sm: 36 }, fontWeight: 300, lineHeight: 1.1 }}>
                We ship internationally
              </Typography>
              <Typography sx={{ maxWidth: 500, mb: 2.5, color: "var(--color-muted)", fontSize: 14, lineHeight: 1.6 }}>
                For deliveries outside India, message us on WhatsApp with the saree you like and we will confirm shipping and payment with you personally.
              </Typography>
              <Button component={RouterLink} to="/contact" variant="contained" startIcon={<WhatsAppIcon />} sx={{ minHeight: 44, px: 2.5, borderRadius: 0, bgcolor: "var(--color-maroon)", color: "#fff", fontSize: 13, fontWeight: 500, "&:hover": { bgcolor: "hsl(354 77% 18%)" } }}>
                Talk to us
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Box>

      <Box component="footer" sx={{ mt: { xs: 8, md: 12 }, bgcolor: "rgba(235,225,207,0.4)", borderTop: "1px solid var(--color-border)" }}>
        <Box className="gsilks-container" sx={{ py: 8 }}>
          <Grid container spacing={{ xs: 4, lg: 6 }}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Typography component={RouterLink} to="/" sx={{ display: "inline-block", mb: 1.5, color: "var(--color-maroon)", fontFamily: "var(--font-heading)", fontSize: 24, fontWeight: 500, letterSpacing: "0.32em", textDecoration: "none" }}>
                GSILKS
              </Typography>
              <Typography sx={{ maxWidth: 280, mb: 1.5, color: "var(--color-muted)", fontSize: 14, lineHeight: 1.65 }}>
                Handloom silk sarees, chosen one loom at a time. Woven in India for weddings, festivals and the people we love.
              </Typography>
              <Typography sx={{ color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.18em", lineHeight: 1.7, textTransform: "uppercase" }}>
                Ships across India · International orders on WhatsApp
              </Typography>
            </Grid>
            {columns.map((column) => (
              <Grid key={column.heading} size={{ xs: 12, sm: 6, md: 3 }}>
                <Typography sx={{ mb: 2, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.24em", textTransform: "uppercase" }}>
                  {column.heading}
                </Typography>
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 1.5 }}>
                  {column.links.map((link) => <Typography key={link.to} component={RouterLink} to={link.to} sx={linkStyle}>{link.label}</Typography>)}
                </Box>
              </Grid>
            ))}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography sx={{ mb: 2, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.24em", textTransform: "uppercase" }}>
                Reach us
              </Typography>
              {hasContactDetails ? (
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 1.5 }}>
                  {whatsapp && <Box component="a" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" sx={{ display: "inline-flex", alignItems: "center", gap: 1, ...linkStyle }}><WhatsAppIcon sx={iconStyle} />WhatsApp</Box>}
                  {settings.support_phone && <Box component="a" href={`tel:${settings.support_phone}`} sx={{ display: "inline-flex", alignItems: "center", gap: 1, ...linkStyle }}><LocalPhoneOutlinedIcon sx={iconStyle} />{settings.support_phone}</Box>}
                  {settings.support_email && <Box component="a" href={`mailto:${settings.support_email}`} sx={{ display: "inline-flex", alignItems: "center", gap: 1, ...linkStyle }}><EmailOutlinedIcon sx={iconStyle} />{settings.support_email}</Box>}
                  {settings.instagram_url && <Box component="a" href={settings.instagram_url} target="_blank" rel="noreferrer" sx={{ display: "inline-flex", alignItems: "center", gap: 1, ...linkStyle }}><InstagramIcon sx={iconStyle} />Instagram</Box>}
                </Box>
              ) : (
                <Typography sx={{ maxWidth: 260, color: "var(--color-muted)", fontSize: 13, lineHeight: 1.6 }}>
                  Contact details will appear here once the store owner adds them in the admin settings.
                </Typography>
              )}
            </Grid>
          </Grid>
        </Box>
        <Box sx={{ borderTop: "1px solid var(--color-border)" }}>
          <Box className="gsilks-container" sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { md: "center" }, justifyContent: "space-between", gap: 1.5, py: 2.5 }}>
            <Typography sx={{ color: "var(--color-muted)", fontSize: 12 }}>© GSILKS {new Date().getFullYear()}. All rights reserved.</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 2, sm: 3 } }}>
              {legalLinks.map((link) => <Typography key={link.to} component={RouterLink} to={link.to} sx={{ ...linkStyle, fontSize: 12 }}>{link.label}</Typography>)}
            </Box>
            <Typography sx={{ color: "var(--color-muted)", fontSize: 12 }}>Every order packed with care.</Typography>
          </Box>
        </Box>
      </Box>
      <Snackbar open={toastOpen} autoHideDuration={4500} onClose={() => setToastOpen(false)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setToastOpen(false)} severity="error" variant="filled">{error}</Alert>
      </Snackbar>
    </>
  );
}
