import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import AppAPI, { resolveAssetUrl } from "../../API";

const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function HomeProductCard({ product, eager = false }) {
  const navigate = useNavigate();
  const isLoggedIn = useSelector((state) => Boolean(state.auth.token));
  const [feedback, setFeedback] = useState("");
  const price = Number(product.price || 0);
  const compareAt = Number(product.compare_at_price || product.original_price || 0);
  const stock = Number(product.stock_quantity ?? product.stock ?? 0);
  const soldOut = stock < 1;
  const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const isNewArrival = product.is_new_arrival === true || Number(product.is_new_arrival) === 1;
  const images = Array.isArray(product.images)
    ? product.images
    : typeof product.images === "string"
      ? (() => { try { return JSON.parse(product.images); } catch { return []; } })()
      : [];
  const image = resolveAssetUrl(images[0] || product.image_url || product.image);
  const productPath = `/product/${encodeURIComponent(product.slug || product.id)}`;

  const addToWishlist = () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    AppAPI.addWishlistItem.post(undefined, { productId: product.id })
      .then(() => setFeedback("Saved to your wishlist."))
      .catch((error) => setFeedback(error.message));
  };

  return (
    <Box>
      <Box sx={{ position: "relative", aspectRatio: "3 / 4", overflow: "hidden", bgcolor: "var(--color-cream)" }}>
        <Box component={RouterLink} to={productPath} aria-label={`View ${product.name}`} sx={{ position: "absolute", inset: 0 }}>
          {image && !image.includes("example.com") ? (
            <Box component="img" src={image} alt={product.name} loading={eager ? "eager" : "lazy"} sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 900ms ease", "&:hover": { transform: "scale(1.04)" } }} />
          ) : (
            <Box aria-hidden="true" sx={{ width: "100%", height: "100%", bgcolor: "var(--color-cream)" }} />
          )}
        </Box>
        <Box sx={{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.75 }}>
          {soldOut && <Typography sx={{ px: 1, py: 0.6, bgcolor: "#fff", color: "var(--color-ink)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" }}>Sold out</Typography>}
          {discount > 0 && <Typography sx={{ px: 1, py: 0.6, bgcolor: "var(--color-ivory)", color: "var(--color-maroon)", fontSize: 10, letterSpacing: "0.12em" }}>{discount}% off</Typography>}
          {isNewArrival && <Typography sx={{ px: 1, py: 0.55, border: "1px solid var(--color-gold)", bgcolor: "rgba(250,248,241,0.92)", color: "var(--color-maroon)", fontSize: 10, letterSpacing: "0.12em" }}>New</Typography>}
        </Box>
        <IconButton
          aria-label={`Add ${product.name} to wishlist`}
          onClick={addToWishlist}
          sx={{ position: "absolute", top: 8, right: 8, width: 34, height: 34, borderRadius: 0, bgcolor: "rgba(255,255,255,0.92)", color: "var(--color-ink)", "&:hover": { bgcolor: "#fff", color: "var(--color-maroon)" } }}
        >
          <FavoriteBorderIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
      <Box sx={{ pt: 1.5 }}>
        <Typography sx={{ mb: 0.5, color: "var(--color-muted)", fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase" }}>
          {product.fabric || product.material || product.category_name || "Handloom silk"}
        </Typography>
        <Typography component={RouterLink} to={productPath} sx={{ display: "block", mb: 0.6, color: "var(--color-ink)", fontFamily: "var(--font-heading)", fontSize: 18, lineHeight: 1.2, textDecoration: "none", "&:hover": { color: "var(--color-maroon)" } }}>
          {product.name}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
          <Typography sx={{ color: "var(--color-ink)", fontSize: 14, fontWeight: 500 }}>{formatINR(price)}</Typography>
          {compareAt > price && <Typography sx={{ color: "var(--color-muted)", fontSize: 12, textDecoration: "line-through" }}>{formatINR(compareAt)}</Typography>}
        </Box>
        {stock > 0 && stock <= 2 && <Typography sx={{ mt: 0.6, color: "var(--color-maroon)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase" }}>Only {stock} left</Typography>}
        {feedback && <Alert severity={feedback === "Saved to your wishlist." ? "success" : "error"} sx={{ mt: 1, py: 0 }}>{feedback}</Alert>}
      </Box>
    </Box>
  );
}
