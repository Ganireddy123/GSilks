import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import Alert from "@mui/material/Alert";
import { setCart } from "../../State/slices/cartSlice";
import { setProducts, setProductsError, setProductsLoading } from "../../State/slices/productsSlice";
import { resolveAssetUrl } from "../../API";
import AppAPI from "../../API";
import { usePageRefresh } from "../PageRefreshContext";

const COLORS = {
  bg: "#F6F2EA",
  maroon: "#7A1F2B",
  maroonDark: "#5C1620",
  gold: "#B98A3D",
  ink: "#2B2620",
  green: "#2E7D4F",
};

const formatINR = (n) => `\u20B9${n.toLocaleString("en-IN")}`;

export function ProductCard({ product }) {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => Boolean(state.auth.token));
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState("");
  const category = product.category_name || product.category || "SILK SAREE";
  const name = product.name;
  const price = Number(product.price);
  const originalPrice = Number(product.compare_at_price || product.original_price || 0);
  const hasDiscount = originalPrice > price;
  const discount = originalPrice > price
    ? `${Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF`
    : product.is_new_arrival ? "NEW ARRIVAL" : "";
  const inStock = Number(product.stock_quantity ?? product.stock ?? 0) > 0;
  const imageUrl = product.images?.[0] || product.image_url || product.image;
  const image = imageUrl?.includes("example.com") ? "" : resolveAssetUrl(imageUrl);
  const detailsPath = `/product/${encodeURIComponent(product.slug || product.id)}`;

  const handleAddToCart = () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    setFeedback("");
    try {
      setAdding(true);
      AppAPI.addToCart.post(undefined, { productId: product.id, quantity: 1 })
        .then((result) => {
          dispatch(setCart(result.data?.cart));
          setFeedback("Added to cart");
        })
        .catch((e) => setFeedback(e.message))
        .finally(() => setAdding(false));
    } catch (error) {
      setFeedback(error.message);
      setAdding(false);
    }
  };

  const handleWishlist = () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    AppAPI.addWishlistItem.post(undefined, { productId: product.id })
      .then(() => setFeedback("Saved to wishlist"))
      .catch((e) => setFeedback(e.message));
  };

  return (
    <Box>
      {/* Image */}
      <Box sx={{ position: "relative", aspectRatio: "3 / 4", mb: 1.5, overflow: "hidden", bgcolor: "#EEE9DF" }}>
        <Box component={Link} to={detailsPath} aria-label={`View ${name}`} sx={{ position: "absolute", inset: 0 }}>
          {image
            ? <Box component="img" src={image} alt={name} loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 300ms ease", "&:hover": { transform: "scale(1.025)" } }} />
            : <Box role="img" aria-label={`${name}: image unavailable`} sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "text.secondary" }}>Image unavailable</Box>}
        </Box>
        {discount && <Chip
          label={discount}
          size="small"
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            bgcolor: COLORS.maroonDark,
            color: "#fff",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.05em",
            height: 24,
          }}
        />}
        <IconButton
          aria-label="Save to wishlist"
          onClick={handleWishlist}
          sx={{
            position: "absolute",
            top: 10,
            right: 10,
            bgcolor: "rgba(255,255,255,0.9)",
            width: 32,
            height: 32,
            "&:hover": { bgcolor: "#fff" },
          }}
        >
          <FavoriteBorderIcon sx={{ fontSize: 16, color: COLORS.ink }} />
        </IconButton>
      </Box>

      {/* Details */}
      <Typography
        sx={{
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: "0.14em",
          color: COLORS.gold,
          mb: 0.75,
        }}
      >
        {category}
      </Typography>

      <Typography
        component={Link}
        to={detailsPath}
        sx={{
          fontFamily: "var(--font-heading, Georgia, 'Times New Roman', serif)",
          fontSize: { xs: 18, md: 19 },
          color: COLORS.maroonDark,
          mb: 1,
          textDecoration: "none",
          "&:hover": { textDecoration: "underline", textUnderlineOffset: "3px" },
        }}
      >
        {name}
      </Typography>

      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 0.5 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600, color: COLORS.ink }}>
          {formatINR(price)}
        </Typography>
        {hasDiscount && <Typography
          sx={{
            fontSize: 14,
            color: "text.secondary",
            textDecoration: "line-through",
          }}
        >
          {formatINR(originalPrice)}
        </Typography>}
      </Box>

      <Typography sx={{ fontSize: 13, color: COLORS.green, mb: 2 }}>
        {inStock ? "In stock" : "Out of stock"}
      </Typography>

      <Box sx={{ display: "flex", gap: 1.5 }}>
        <Button
          onClick={handleAddToCart}
          disabled={adding || !inStock}
          variant="contained"
          disableElevation
          fullWidth
          sx={{
            bgcolor: COLORS.maroonDark,
            fontSize: 13,
            fontWeight: 600,
            py: 1,
            borderRadius: 0.5,
            "&:hover": { bgcolor: COLORS.maroon },
          }}
        >
          {adding ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}
        </Button>
        <Button
          onClick={() => product.id && navigate(detailsPath)}
          disabled={!product.id}
          variant="outlined"
          fullWidth
          sx={{
            borderColor: "rgba(43,38,32,0.25)",
            color: COLORS.ink,
            fontSize: 13,
            fontWeight: 600,
            py: 1,
            borderRadius: 0.5,
            "&:hover": {
              borderColor: COLORS.ink,
              bgcolor: "rgba(43,38,32,0.04)",
            },
          }}
        >
          View Details
        </Button>
      </Box>
      {feedback && <Alert severity={feedback === "Added to cart" ? "success" : "error"} sx={{ mt: 1 }}>{feedback}</Alert>}
    </Box>
  );
}

export default function NewArrivals() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const items = useSelector((state) => state.products.items);
  const products = items;

  useEffect(() => {
    dispatch(setProductsLoading(true));
    try {
      AppAPI.getProducts.get({ limit: 12, isNewArrival: true })
        .then((result) => dispatch(setProducts(result.data)))
        .catch((e) => dispatch(setProductsError(e.message)));
    } catch (err) {
      dispatch(setProductsError(err.message));
    }
  }, [dispatch, refreshVersion]);

  return (
    <Box sx={{ bgcolor: COLORS.bg, py: { xs: 6, md: 8 }, px: { xs: 3, md: 6 } }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          mb: 4,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.2em",
              color: COLORS.gold,
              mb: 1,
            }}
          >
            Just Arrived
          </Typography>
          <Typography
            component="h2"
            sx={{
              fontFamily: "var(--font-heading, Georgia, 'Times New Roman', serif)",
              color: COLORS.maroon,
              fontSize: { xs: 34, md: 46 },
              lineHeight: 1.1,
            }}
          >
            New Arrivals
          </Typography>
        </Box>

        <Box
          component={Link}
          to="/shop"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.75,
            color: COLORS.maroon,
            textDecoration: "none",
            fontSize: 15,
            "&:hover": { opacity: 0.75 },
          }}
        >
          View all
          <ArrowForwardIcon sx={{ fontSize: 18 }} />
        </Box>
      </Box>

      {/* Grid */}
      <Grid container spacing={{ xs: 2, md: 2.5 }}>
        {products.map((p) => (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={p.id || p.name}>
            <ProductCard product={p} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}