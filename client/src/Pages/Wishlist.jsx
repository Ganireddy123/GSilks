import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import ProductImageGallery from "../Components/ProductImageGallery";
import AppAPI from "../API";
import { setCart } from "../State/slices/cartSlice";
import { ACCOUNT_COLORS, ACCOUNT_SANS, ACCOUNT_SERIF, accountPrimaryButtonSx } from "../Components/accountDesign";
import useWishlist from "../State/useWishlist";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function Wishlist() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const token = useSelector((state) => state.auth.token);
  const syncing = useSelector((state) => state.wishlist.syncing);
  const initialized = useSelector((state) => state.wishlist.initialized);
  const { items, pendingIds, removeFromWishlist } = useWishlist();
  const [busyIds, setBusyIds] = useState([]);
  const [error, setError] = useState("");
  const loading = Boolean(token && (syncing || !initialized));

  const remove = async (productId) => {
    setError("");
    setBusyIds((current) => [...current, String(productId)]);
    try {
      await removeFromWishlist(productId);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyIds((current) => current.filter((id) => id !== String(productId)));
    }
  };

  const moveToBag = async (item) => {
    if (!token) {
      navigate("/login", { state: { from: location } });
      return;
    }
    const productId = item.product_id ?? item.id;
    setError("");
    setBusyIds((current) => [...current, String(productId)]);
    try {
      const result = await AppAPI.addToCart.post(undefined, { productId, quantity: 1 });
      if (!result.data?.cart) throw new Error("The cart could not be updated. Please try again.");
      dispatch(setCart(result.data.cart));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyIds((current) => current.filter((id) => id !== String(productId)));
    }
  };

  return (
    <>
      <Navbar />
      <Box component="main" sx={{ minHeight: "65vh", bgcolor: ACCOUNT_COLORS.page, color: ACCOUNT_COLORS.ink }}>
        <Box sx={{ width: "100%", maxWidth: 1340, mx: "auto", px: { xs: 2.5, md: 0 }, pt: { xs: 4, md: 5.5 }, pb: 8 }}>
          <Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 13, letterSpacing: "0.28em", textTransform: "uppercase" }}>
            Saved
          </Typography>
          <Typography component="h1" sx={{ mt: 2, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: { xs: 38, md: 42 }, fontWeight: 400, lineHeight: 1.1 }}>
            Your wishlist
          </Typography>

          {error && <Alert severity="error" onClose={() => setError("")} sx={{ mt: 3, borderRadius: 0 }}>{error}</Alert>}
          {loading ? (
            <Box role="status" sx={{ mt: 7.5, minHeight: 408, border: `1px dashed ${ACCOUNT_COLORS.border}`, display: "grid", placeItems: "center" }}>
              <Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS }}>Loading saved sarees…</Typography>
            </Box>
          ) : !items.length ? (
            <Box sx={{ mt: 7.5, minHeight: { xs: 320, md: 408 }, border: `1px dashed ${ACCOUNT_COLORS.border}`, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", px: 2.5, textAlign: "center" }}>
              <FavoriteBorderIcon aria-hidden="true" sx={{ color: ACCOUNT_COLORS.ink, fontSize: 30 }} />
              <Typography component="h2" sx={{ mt: 2, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 29, fontWeight: 400, lineHeight: 1.2 }}>
                Nothing saved yet
              </Typography>
              <Typography sx={{ mt: 1.25, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 17, lineHeight: 1.5 }}>
                Tap the heart on any saree to keep it here for later.
              </Typography>
              <Button component={RouterLink} to="/shop" sx={{ ...accountPrimaryButtonSx, mt: 4 }}>
                Browse the catalogue
              </Button>
            </Box>
          ) : (
            <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mt: { xs: 3, md: 4 } }}>
              {items.map((item) => {
                const id = String(item.product_id ?? item.id);
                const stock = Number(item.stock_quantity || 0);
                const name = item.product_name || item.name || "GSILKS saree";
                const product = { ...item, id, name, slug: item.product_slug || item.slug };
                return (
                  <Grid key={item.id} size={{ xs: 6, sm: 4, md: 3 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Box sx={{ position: "relative", bgcolor: "#F1ECE5", overflow: "hidden" }}>
                        <ProductImageGallery product={product} aspectRatio="3 / 4" />
                        <IconButton
                          aria-label={`Remove ${name} from wishlist`}
                          disabled={busyIds.includes(id) || pendingIds.includes(id)}
                          onClick={() => remove(item.product_id ?? item.id)}
                          sx={{ position: "absolute", top: 12, right: 12, width: 40, height: 40, bgcolor: "rgba(250,247,242,0.94)", color: ACCOUNT_COLORS.maroon, "&:hover": { bgcolor: "#FFFFFF" } }}
                        >
                          <FavoriteBorderIcon sx={{ fontSize: 20 }} />
                        </IconButton>
                      </Box>
                      <Typography component={RouterLink} to={`/product/${product.slug || id}`} sx={{ display: "block", mt: 2, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 23, lineHeight: 1.25, textDecoration: "none", "&:hover": { color: ACCOUNT_COLORS.maroon } }}>
                        {name}
                      </Typography>
                      <Typography sx={{ mt: 1, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SANS, fontSize: 16, fontWeight: 500 }}>
                        {money(item.price)}
                        {Number(item.compare_at_price) > Number(item.price) && (
                          <Box component="span" sx={{ ml: 1, color: ACCOUNT_COLORS.body, fontSize: 14, textDecoration: "line-through" }}>
                            {money(item.compare_at_price)}
                          </Box>
                        )}
                      </Typography>
                      <Typography sx={{ mt: 0.75, color: stock > 0 ? "#1F6B4A" : ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 13 }}>
                        {stock > 0 ? `${stock} in stock` : "Currently unavailable"}
                      </Typography>
                      <Button disabled={stock < 1 || busyIds.includes(id)} onClick={() => moveToBag(item)} sx={{ ...accountPrimaryButtonSx, mt: 1.75, width: "100%", px: 1, fontSize: 14 }}>
                        {busyIds.includes(id) ? "Adding…" : token ? "Add to bag" : "Sign in to add to bag"}
                      </Button>
                      <Button component={RouterLink} to={`/product/${product.slug || id}`} variant="outlined" sx={{ mt: 1, width: "100%", borderRadius: 0, borderColor: ACCOUNT_COLORS.border, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SANS, textTransform: "none" }}>
                        View product
                      </Button>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Box>
      </Box>
      <Footer />
    </>
  );
}
