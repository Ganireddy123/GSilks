import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import AppAPI, { resolveAssetUrl } from "../../API";
import { setCategories } from "../../State/slices/productsSlice";
import { useDispatch, useSelector } from "react-redux";
import { usePageRefresh } from "../PageRefreshContext";

function CollectionTile({ category }) {
  const [image, setImage] = useState(resolveAssetUrl(category.image_url || category.image));

  return (
    <Box
      component={RouterLink}
      to={`/collections/${encodeURIComponent(category.slug || category.id)}`}
      sx={{
        position: "relative",
        display: "block",
        aspectRatio: "3 / 4",
        overflow: "hidden",
        bgcolor: "var(--color-cream)",
        textDecoration: "none",
        "&:hover img": { transform: "scale(1.05)" },
      }}
    >
      {image ? (
        <Box
          component="img"
          src={image}
          alt={`${category.name} silk saree collection`}
          loading="lazy"
          onError={() => setImage("")}
          sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 900ms ease" }}
        />
      ) : (
        <Skeleton variant="rectangular" animation="wave" sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: "none", bgcolor: "rgba(255,255,255,0.5)" }} />
      )}
      <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.1) 46%, transparent 76%)" }} />
      <Typography sx={{ position: "absolute", left: { xs: 12, sm: 20 }, bottom: { xs: 14, sm: 20 }, color: "#fff", fontFamily: "var(--font-heading)", fontSize: { xs: 20, sm: 24 }, lineHeight: 1.15 }}>
        {category.name}
      </Typography>
    </Box>
  );
}

export default function FeaturedCollections() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const allCategories = useSelector((state) => state.products.categories);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    AppAPI.getCategories.get()
      .then((result) => {
        if (active) dispatch(setCategories(result.data?.categories || []));
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message);
      });
    return () => { active = false; };
  }, [dispatch, refreshVersion]);

  const collections = useMemo(() => allCategories
    .filter((category) => [undefined, true, 1, "1"].includes(category.is_active)
      && [undefined, true, 1, "1"].includes(category.is_visible))
    .slice(0, 4), [allCategories]);

  if (!collections.length) return null;

  return (
    <Box component="section" sx={{ bgcolor: "var(--color-ivory)", py: { xs: 7, sm: 8, md: 10 } }}>
      <Box className="gsilks-container">
        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        <Box sx={{ display: "flex", alignItems: { xs: "flex-start", md: "flex-end" }, justifyContent: "space-between", gap: 3, mb: 4, flexWrap: "wrap" }}>
          <Box sx={{ maxWidth: 760 }}>
            <Typography sx={{ mb: 1.25, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>
              The collections
            </Typography>
            <Typography component="h2" sx={{ mb: 1.25, fontFamily: "var(--font-heading)", fontSize: { xs: 30, sm: 36 }, fontWeight: 300, lineHeight: 1.1 }}>
              Four looms, four hands, four moods
            </Typography>
            <Typography sx={{ maxWidth: 690, color: "var(--color-muted)", fontSize: 14, lineHeight: 1.6 }}>
              Each collection is bought directly from weaving families we work with, in the weave they have practised for generations.
            </Typography>
          </Box>
          <Typography component={RouterLink} to="/shop" sx={{ flexShrink: 0, color: "var(--color-ink)", fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", textDecoration: "none", borderBottom: "1px solid var(--color-gold)", pb: 0.5, "&:hover": { color: "var(--color-maroon)" } }}>
            View all sarees
          </Typography>
        </Box>
        <Grid container spacing={{ xs: 1.5, sm: 3 }}>
          {collections.map((category) => (
            <Grid key={category.id || category.slug} size={{ xs: 6, md: 3 }}>
              <CollectionTile category={category} />
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
}
