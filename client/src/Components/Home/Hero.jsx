import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import heroImage from "../../assets/hero.png";
import AppAPI, { resolveAssetUrl } from "../../API";
import { usePageRefresh } from "../PageRefreshContext";

const intro = "Handpicked Kanchipuram, Banarasi and Mysore sarees for weddings, festivals and the people we love. Each piece chosen on the loom, never in a catalogue.";

export default function Hero() {
  const refreshVersion = usePageRefresh();
  const [image, setImage] = useState(heroImage);

  useEffect(() => {
    let active = true;
    AppAPI.getProducts.get({ featured: true, limit: 1 })
      .then((result) => {
        const product = result.data?.items?.[0];
        const productImage = product?.images?.[0] || product?.image_url;
        if (active && productImage) setImage(resolveAssetUrl(productImage));
      })
      .catch(() => {
        if (active) setImage(heroImage);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  return (
    <Box
      component="section"
      aria-labelledby="hero-title"
      sx={{
        minHeight: { xs: 560, md: 640 },
        display: "flex",
        alignItems: "flex-end",
        bgcolor: "var(--color-maroon)",
        backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0) 100%), linear-gradient(rgba(67,9,23,0.28), rgba(67,9,23,0.28)), url("${image}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: "#fff",
      }}
    >
      <Box className="gsilks-container" sx={{ width: "100%", pt: 12, pb: { xs: 8, md: 12 } }}>
        <Box sx={{ maxWidth: 672 }}>
          <Typography sx={{ mb: 2, color: "rgba(255,255,255,0.75)", fontSize: 11, letterSpacing: "0.34em", textTransform: "uppercase" }}>
            Woven in India
          </Typography>
          <Typography
            id="hero-title"
            component="h1"
            sx={{
              mb: 2.5,
              fontFamily: "var(--font-heading)",
              fontSize: { xs: 36, sm: 60, md: 72 },
              fontWeight: 300,
              lineHeight: 1.05,
              color: "#fff",
            }}
          >
            Silk that is kept,<br />not just worn.
          </Typography>
          <Typography sx={{ maxWidth: 448, mb: 4, color: "rgba(255,255,255,0.85)", fontSize: { xs: 14, sm: 16 }, lineHeight: 1.65 }}>
            {intro}
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            <Button component={RouterLink} to="/shop" variant="contained" sx={{ minHeight: 40, px: 2.5, borderRadius: 0, bgcolor: "var(--color-ivory)", color: "var(--color-maroon)", fontSize: 14, fontWeight: 500, "&:hover": { bgcolor: "var(--color-cream)" } }}>
              Shop the collection
            </Button>
            <Button component={RouterLink} to="/about" variant="outlined" sx={{ minHeight: 40, px: 2.5, borderRadius: 0, borderColor: "rgba(255,255,255,0.5)", color: "#fff", fontSize: 14, fontWeight: 500, "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" } }}>
              Our story
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
