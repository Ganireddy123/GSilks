import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import heroImage from "../../assets/hero.png";
import AppAPI from "../../API";
import { usePageRefresh } from "../PageRefreshContext";

const storyCopy = "GSILKS works with weaving families across Kanchipuram, Varanasi and Karnataka. We buy in small numbers, pay for the loom before the season, and keep the weaver's name with the saree. What reaches you is a piece with a place and a person behind it.";

export default function OurStory() {
  const refreshVersion = usePageRefresh();
  const [story, setStory] = useState(storyCopy);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    AppAPI.getStoreSettings.get()
      .then((result) => {
        const publishedStory = result.data?.settings?.brand_story;
        if (active && publishedStory?.trim()) setStory(publishedStory.trim());
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  return (
    <Box component="section" id="about" sx={{ bgcolor: "var(--color-maroon)", color: "var(--color-ivory)", py: { xs: 8, md: 12 }, scrollMarginTop: 80 }}>
      <Grid className="gsilks-container" container spacing={{ xs: 4, lg: 6 }} sx={{ alignItems: "center" }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Box component="img" src={heroImage} alt="Rich silk saree draped for a special occasion" loading="lazy" sx={{ display: "block", width: "100%", aspectRatio: "3 / 2", objectFit: "cover" }} />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Typography sx={{ mb: 1.5, color: "rgba(255,255,255,0.6)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>
            Our story
          </Typography>
          <Typography component="h2" sx={{ maxWidth: 520, mb: 2, color: "var(--color-ivory)", fontFamily: "var(--font-heading)", fontSize: { xs: 30, sm: 36 }, fontWeight: 300, lineHeight: 1.1 }}>
            A saree begins long before the shop.
          </Typography>
          {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
          <Typography sx={{ maxWidth: 550, mb: 3, color: "rgba(255,255,255,0.8)", fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
            {story}
          </Typography>
          <Button component={RouterLink} to="/about" variant="outlined" sx={{ minHeight: 42, px: 2.5, borderRadius: 0, borderColor: "rgba(255,255,255,0.4)", color: "var(--color-ivory)", fontSize: 14, fontWeight: 400, "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" } }}>
            Read our story
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}
