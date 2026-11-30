import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const headingFont = "var(--font-heading, Georgia, 'Times New Roman', serif)";

export default function ForgotPassword() {
  const refreshVersion = usePageRefresh();
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    AppAPI.getStoreSettings.get()
      .then((result) => setSettings(result.data?.settings || {}))
      .catch((requestError) => setError(requestError.message));
  }, [refreshVersion]);

  return <Box sx={{ minHeight: "100vh", bgcolor: "#F7F3EC", display: "flex", alignItems: "center", justifyContent: "center", px: 3 }}>
    <Box sx={{ width: "100%", maxWidth: 480 }}>
      <Typography component={RouterLink} to="/" sx={{ display: "block", fontFamily: headingFont, fontSize: 28, color: "#7A1F2B", textDecoration: "none", textAlign: "center", mb: 5 }}>
        {settings?.brand_name || "GSilks"}
      </Typography>
      <Typography component="h1" sx={{ fontFamily: headingFont, color: "#7A1F2B", fontSize: 32, mb: 2 }}>Password assistance</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Alert severity="info" sx={{ mb: 2 }}>
        Email password reset is not configured for this store yet. No reset email has been sent.
      </Alert>
      {settings?.support_email
        ? <Typography sx={{ mb: 3 }}>Please contact <Box component="a" href={`mailto:${settings.support_email}`} sx={{ color: "#5C1620" }}>{settings.support_email}</Box> for help with account access.</Typography>
        : <Typography sx={{ mb: 3 }}>Store support contact details have not been published yet.</Typography>}
      <Typography component={RouterLink} to="/login" sx={{ color: "#5C1620" }}>Back to sign in</Typography>
    </Box>
  </Box>;
}
