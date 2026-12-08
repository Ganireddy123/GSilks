import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ProductImageGallery from "../ProductImageGallery";
import WishlistButton from "../WishlistButton";

const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function HomeProductCard({ product, eager = false }) {
  const price = Number(product.price || 0);
  const compareAt = Number(product.compare_at_price || product.original_price || 0);
  const stock = Number(product.stock_quantity ?? product.stock ?? 0);
  const soldOut = stock < 1;
  const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const isNewArrival = product.is_new_arrival === true || Number(product.is_new_arrival) === 1;
  const productPath = `/product/${encodeURIComponent(product.slug || product.id)}`;

  return (
    <Box>
      <Box sx={{ position: "relative", aspectRatio: "3 / 4", overflow: "hidden", bgcolor: "var(--color-cream)" }}>
        <ProductImageGallery product={product} aspectRatio="3 / 4" loading={eager ? "eager" : "lazy"} enableViewer={false} />
        <Box sx={{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.75 }}>
          {soldOut && <Typography sx={{ px: 1, py: 0.6, bgcolor: "#fff", color: "var(--color-ink)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" }}>Sold out</Typography>}
          {discount > 0 && <Typography sx={{ px: 1, py: 0.6, bgcolor: "var(--color-ivory)", color: "var(--color-maroon)", fontSize: 10, letterSpacing: "0.12em" }}>{discount}% off</Typography>}
          {isNewArrival && <Typography sx={{ px: 1, py: 0.55, border: "1px solid var(--color-gold)", bgcolor: "rgba(250,248,241,0.92)", color: "var(--color-maroon)", fontSize: 10, letterSpacing: "0.12em" }}>New</Typography>}
        </Box>
        <WishlistButton product={product} sx={{ position: "absolute", top: 8, right: 8, width: 34, height: 34, borderRadius: 0, bgcolor: "rgba(255,255,255,0.92)", "&:hover": { bgcolor: "#fff" } }} iconSize={18} />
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
      </Box>
    </Box>
  );
}
