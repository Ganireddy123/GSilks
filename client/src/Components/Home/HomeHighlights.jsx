import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import AppAPI from "../../API";
import HomeProductCard from "./HomeProductCard";
import { usePageRefresh } from "../PageRefreshContext";

function ProductSkeleton() {
  return (
    <Box>
      <Skeleton variant="rectangular" animation="wave" sx={{ aspectRatio: "3 / 4", mb: 1.5, bgcolor: "var(--color-cream)" }} />
      <Skeleton width="42%" height={14} />
      <Skeleton width="78%" height={25} />
      <Skeleton width="35%" height={18} />
    </Box>
  );
}

function SectionHeading({ eyebrow, title, linkLabel, to }) {
  return (
    <Box sx={{ display: "flex", alignItems: { xs: "flex-start", sm: "flex-end" }, justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 3.5 }}>
      <Box>
        <Typography sx={{ mb: 1, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>{eyebrow}</Typography>
        <Typography component="h2" sx={{ fontFamily: "var(--font-heading)", fontSize: { xs: 30, sm: 36 }, fontWeight: 300, lineHeight: 1.1 }}>{title}</Typography>
      </Box>
      <Typography component={RouterLink} to={to} sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, color: "var(--color-ink)", fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", textDecoration: "none", borderBottom: "1px solid var(--color-gold)", pb: 0.5, "&:hover": { color: "var(--color-maroon)" } }}>
        {linkLabel}<ArrowForwardIcon sx={{ fontSize: 15 }} />
      </Typography>
    </Box>
  );
}

export default function HomeHighlights({ newArrivalsOnly = false }) {
  const refreshVersion = usePageRefresh();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const request = newArrivalsOnly
      ? AppAPI.getProducts.get({ isNewArrival: true, limit: 4 })
      : AppAPI.getProducts.get({ limit: 12 });
    request
      .then((result) => {
        if (active) setProducts(result.data?.items || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [newArrivalsOnly, refreshVersion]);

  if (newArrivalsOnly && !loading && products.length === 0) return null;

  const section = newArrivalsOnly
    ? { eyebrow: "Just off the loom", title: "New arrivals", linkLabel: "See everything new", to: "/new-arrivals" }
    : { eyebrow: "Chosen with care", title: "The pieces we would choose first", linkLabel: "Shop all", to: "/shop" };

  return (
    <Box component="section" className="gsilks-container" sx={{ bgcolor: "var(--color-ivory)", py: { xs: 7, md: 10 } }}>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      <SectionHeading {...section} />
      {loading ? (
        <Grid container spacing={{ xs: 2, sm: 3.5 }}>
          {[0, 1, 2, 3].map((item) => <Grid key={item} size={{ xs: 6, md: 3 }}><ProductSkeleton /></Grid>)}
        </Grid>
      ) : products.length ? (
        <Grid container spacing={{ xs: 2, sm: 3.5 }}>
          {products.map((product) => <Grid key={product.id} size={{ xs: 6, md: 3 }}><HomeProductCard product={product} eager={newArrivalsOnly} /></Grid>)}
        </Grid>
      ) : (
        <Box sx={{ border: "1px dashed var(--color-border)", py: 10, px: 2, textAlign: "center" }}>
          <Typography sx={{ mb: 1, fontFamily: "var(--font-heading)", fontSize: 24 }}>Nothing here yet</Typography>
          <Typography sx={{ color: "var(--color-muted)", fontSize: 14 }}>The catalogue is being prepared. Please check back shortly.</Typography>
        </Box>
      )}
    </Box>
  );
}
