import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import AppAPI, { resolveAssetUrl } from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

export default function Collections() {
  const refreshVersion = usePageRefresh();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    AppAPI.getCategories.get()
      .then((result) => setCategories(result.data?.categories || []))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [refreshVersion]);

  return <>
    <Navbar />
    <Box sx={{ bgcolor: "#F6F2EA", minHeight: "65vh", px: { xs: 3, md: 6 }, py: 6 }}>
      <Typography component="h1" sx={{ fontFamily: "Georgia, serif", color: "#5C1620", fontSize: { xs: 34, md: 44 }, mb: 3 }}>Collections</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Typography>Loading collections…</Typography>}
      {!loading && !categories.length && <Typography>No collections are available right now.</Typography>}
      <Grid container spacing={3}>
        {categories.map((category) => <Grid key={category.id} size={{ xs: 12, sm: 6, md: 4 }}>
          <Box sx={{ bgcolor: "#fff", border: "1px solid #e8e1d5", height: "100%" }}>
            {category.image_url && <Box component="img" src={resolveAssetUrl(category.image_url)} alt={category.name} sx={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block" }} />}
            <Box sx={{ p: 2.5 }}>
              <Typography component="h2" sx={{ color: "#5C1620", fontFamily: "Georgia, serif", fontSize: 24 }}>{category.name}</Typography>
              {category.description && <Typography sx={{ my: 1.5, color: "text.secondary" }}>{category.description}</Typography>}
              <Button component={Link} to={`/collections/${encodeURIComponent(category.slug)}`} sx={{ mt: 1 }}>Explore collection</Button>
            </Box>
          </Box>
        </Grid>)}
      </Grid>
    </Box>
    <Footer />
  </>;
}
