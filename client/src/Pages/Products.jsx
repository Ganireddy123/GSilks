import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import RemoveIcon from "@mui/icons-material/Remove";
import ShareOutlinedIcon from "@mui/icons-material/ShareOutlined";
import { setCart } from "../State/slices/cartSlice";
import { setProductsError } from "../State/slices/productsSlice";
import AppAPI, { resolveAssetUrl } from "../API";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import { usePageRefresh } from "../Components/PageRefreshContext";

const COLORS = {
  page: "#FAF6F1",
  maroon: "#5C0A14",
  heading: "#1A1512",
  body: "#6E625C",
  divider: "#E6DDD0",
  green: "#1F6B4A",
  share: "#4A3F3A",
};

const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = '"Inter", "Segoe UI", Arial, sans-serif';
const money = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

const imageList = (product) => {
  const images = Array.isArray(product?.images)
    ? product.images
      .map((image) => (typeof image === "string" ? image : image?.url || image?.image_url))
      .filter((image) => image && !image.includes("example.com"))
      .map(resolveAssetUrl)
    : [];
  const primaryImage = product?.image_url && !product.image_url.includes("example.com")
    ? resolveAssetUrl(product.image_url)
    : "";
  if (primaryImage && !images.includes(primaryImage)) images.unshift(primaryImage);
  return images;
};

const isProductActive = (product) => product && !(
  product.is_active === false
  || product.is_active === 0
  || product.is_active === "0"
  || product.status === "archived"
  || product.status === "draft"
);

function ProductAccordion({ product, expandedPanel, onChange }) {
  const details = [
    product.fabric || product.material ? `Fabric: ${product.fabric || product.material}` : "",
    product.weave ? `Weave: ${product.weave}` : "",
    product.saree_length ? `Length: ${product.saree_length}` : "",
    product.blouse_piece ? `Blouse piece: ${product.blouse_piece}` : "",
    product.color ? `Colour: ${product.color}` : "",
    product.occasion ? `Occasion: ${product.occasion}` : "",
    product.weight_grams ? `Weight: ${product.weight_grams} g` : "",
  ].filter(Boolean).join(" · ");
  const panels = [
    { id: "description", label: "Description", text: product.description?.trim() },
    { id: "details", label: "Saree details", text: details },
    { id: "care", label: "Care", text: product.care_instructions?.trim() },
  ];

  return (
    <Box sx={{ mt: { xs: 5, md: 8 }, borderTop: `1px solid ${COLORS.divider}` }}>
      {panels.map((panel) => {
        const expanded = expandedPanel === panel.id;
        return (
          <Accordion
            key={panel.id}
            disableGutters
            elevation={0}
            expanded={expanded}
            onChange={(_, isExpanded) => onChange(isExpanded ? panel.id : false)}
            slotProps={{ transition: { timeout: 200 } }}
            sx={{
              m: 0,
              bgcolor: "transparent",
              borderBottom: `1px solid ${COLORS.divider}`,
              borderRadius: 0,
              "&:before": { display: "none" },
              boxShadow: "none",
            }}
          >
            <AccordionSummary
              aria-controls={`${panel.id}-content`}
              id={`${panel.id}-header`}
              expandIcon={expanded
                ? <KeyboardArrowUpIcon sx={{ color: COLORS.body, fontSize: 20 }} />
                : <KeyboardArrowDownIcon sx={{ color: COLORS.body, fontSize: 20 }} />}
              sx={{
                minHeight: 0,
                px: 0,
                py: 3,
                "&.Mui-expanded": { minHeight: 0 },
                "& .MuiAccordionSummary-content": { my: 0 },
                "& .MuiAccordionSummary-content.Mui-expanded": { my: 0 },
                "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 2 },
              }}
            >
              <Typography sx={{ color: COLORS.heading, fontFamily: SERIF, fontSize: 17, fontWeight: 500, letterSpacing: "0.18em", textTransform: "uppercase" }}>
                {panel.label}
              </Typography>
            </AccordionSummary>
            <AccordionDetails id={`${panel.id}-content`} sx={{ px: 0, pt: 0, pb: 3.5 }}>
              <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 17, fontWeight: 400, lineHeight: 1.7 }}>
                {panel.text || "No information has been provided."}
              </Typography>
            </AccordionDetails>
          </Accordion>
        );
      })}
    </Box>
  );
}

function CollectionCard({ item, saved, updating, onToggle, eyebrow }) {
  const images = imageList(item);
  const image = images[0];
  const originalPrice = Number(item.compare_at_price ?? item.original_price ?? 0);
  const price = Number(item.price || 0);
  const discount = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const badge = item.is_new_arrival ? "New" : discount > 0 ? `${discount}% off` : "";
  const detailPath = `/product/${encodeURIComponent(item.slug || item.id)}`;
  return (
    <Box sx={{ width: "100%", maxWidth: 309 }}>
      <Box sx={{ position: "relative", aspectRatio: "3 / 4", overflow: "hidden", bgcolor: "#EDE4D9" }}>
        <Box component={RouterLink} to={detailPath} aria-label={`View ${item.name}`} sx={{ position: "absolute", inset: 0 }}>
          {image
            ? <Box component="img" src={image} alt={`${item.name} silk saree`} loading="lazy" sx={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
            : <Box role="img" aria-label={`${item.name}: image unavailable`} sx={{ width: "100%", height: "100%" }} />}
        </Box>
        {badge && <Box sx={{ position: "absolute", top: 16, left: 16, px: 1.75, py: 0.5, bgcolor: COLORS.page, color: COLORS.heading, fontFamily: SANS, fontSize: 14, fontWeight: 600 }}>
          {badge}
        </Box>}
        <IconButton
          type="button"
          aria-label={saved ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
          aria-pressed={saved}
          disabled={updating}
          onClick={onToggle}
          sx={{
            position: "absolute",
            top: 16,
            right: 16,
            width: 40,
            height: 40,
            bgcolor: "#F3EEE8",
            color: saved ? COLORS.maroon : COLORS.heading,
            "&:hover": { bgcolor: "#F3EEE8" },
            "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 2 },
          }}
        >
          {saved ? <FavoriteIcon sx={{ fontSize: 20 }} /> : <FavoriteBorderIcon sx={{ fontSize: 20 }} />}
        </IconButton>
      </Box>
      {eyebrow && <Typography sx={{ mt: 2.5, color: COLORS.body, fontFamily: SANS, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase" }}>
        {eyebrow}
      </Typography>}
      <Typography component={RouterLink} to={detailPath} sx={{ display: "block", mt: 1, color: COLORS.heading, fontFamily: SERIF, fontSize: 24, fontWeight: 400, lineHeight: 1.1, textDecoration: "none", "&:hover": { color: COLORS.maroon } }}>
        {item.name}
      </Typography>
      <Typography sx={{ mt: 1.25, color: COLORS.heading, fontFamily: SANS, fontSize: 18, fontWeight: 500 }}>
        {money(price)}
      </Typography>
      {discount > 0 && <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 14, textDecoration: "line-through" }}>{money(originalPrice)}</Typography>}
    </Box>
  );
}

export default function ProductDetail() {
  const refreshVersion = usePageRefresh();
  const { id } = useParams();
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const storeItems = useSelector((state) => state.products.items);
  const isLoggedIn = useSelector((state) => Boolean(state.auth.token));
  const [fetched, setFetched] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [updatingWishlistIds, setUpdatingWishlistIds] = useState([]);
  const [cartBusy, setCartBusy] = useState(false);
  const [expandedPanel, setExpandedPanel] = useState("description");
  const [storeSettings, setStoreSettings] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [toast, setToast] = useState("");

  const fromStore = useMemo(
    () => storeItems.find((item) => String(item.id) === String(id) || String(item.slug) === String(id)),
    [storeItems, id],
  );
  const fetchedMatchesRoute = fetched && (String(fetched.id) === String(id) || String(fetched.slug) === String(id));
  const candidate = fetchedMatchesRoute ? fetched : fromStore;
  const product = isProductActive(candidate) ? candidate : null;
  const currentProductId = product?.id;
  const productCategorySlug = product?.category_slug;
  const stockValue = Number(product?.stock_quantity ?? product?.stock ?? 0);
  const stock = Number.isFinite(stockValue) ? Math.max(0, Math.floor(stockValue)) : 0;
  const wishlistIdsKey = String(currentProductId ?? "");
  const wished = Boolean(currentProductId && wishlistIds.includes(wishlistIdsKey));
  const updatingWishlist = updatingWishlistIds.includes(wishlistIdsKey);
  const price = Number(product?.price || 0);
  const compareAtPrice = Number(product?.compare_at_price ?? product?.original_price ?? 0);
  const discount = compareAtPrice > price ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : 0;
  const productEyebrow = String(product?.fabric || product?.material || product?.category_name || "").trim();
  const shippingPolicy = String(storeSettings?.shipping_policy || "").trim();
  const whatsappNumber = String(storeSettings?.whatsapp_number || "").trim();
  const whatsappDigits = whatsappNumber.replace(/\D/g, "");

  useEffect(() => {
    if (fromStore && refreshVersion === 0) {
      if (!isProductActive(fromStore)) Promise.resolve().then(() => setLoading(false));
      return undefined;
    }
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setFetched(null);
        setLoadError("");
        setLoading(true);
      }
    });
    AppAPI.getProductById.get({ id })
      .then((result) => {
        if (!active) return;
        const nextProduct = result.data?.product || null;
        setFetched(nextProduct);
        if (!nextProduct || !isProductActive(nextProduct)) setLoadError("This piece may no longer be available.");
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error.message);
        dispatch(setProductsError(error.message));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dispatch, fromStore, id, refreshVersion]);

  useEffect(() => {
    if (!isLoggedIn || !currentProductId) {
      Promise.resolve().then(() => setWishlistIds([]));
      return undefined;
    }
    let active = true;
    AppAPI.getWishlist.get()
      .then((result) => {
        if (!active) return;
        setWishlistIds((result.data?.items || []).map((item) => String(item.product_id)));
      })
      .catch((error) => { if (active) setToast(error.message); });
    return () => { active = false; };
  }, [currentProductId, isLoggedIn, refreshVersion]);

  useEffect(() => {
    let active = true;
    AppAPI.getStoreSettings.get()
      .then((result) => { if (active) setStoreSettings(result.data?.settings || null); })
      .catch((error) => { if (active) setToast(error.message); });
    return () => { active = false; };
  }, [refreshVersion]);

  useEffect(() => {
    if (!productCategorySlug) {
      Promise.resolve().then(() => setRelatedProducts([]));
      return undefined;
    }
    let active = true;
    AppAPI.getProducts.get({ category: productCategorySlug, limit: 5 })
      .then((result) => {
        if (!active) return;
        setRelatedProducts((result.data?.items || [])
          .filter((item) => String(item.id) !== String(currentProductId) && isProductActive(item))
          .slice(0, 4));
      })
      .catch((error) => { if (active) setToast(error.message); });
    return () => { active = false; };
  }, [currentProductId, productCategorySlug, refreshVersion]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setQuantity(stock > 0 ? (current) => Math.min(current, stock) : 1);
    });
  }, [currentProductId, stock]);

  if (!product) {
    return (
      <>
        <Navbar />
        <Box component="main" sx={{ minHeight: "65vh", bgcolor: COLORS.page, borderTop: `1px solid ${COLORS.divider}`, display: "grid", placeItems: "center", px: 2 }}>
          {loading ? (
            <Box role="status" aria-label="Loading saree"><CircularProgress size={26} sx={{ color: COLORS.maroon }} /></Box>
          ) : (
            <Box sx={{ textAlign: "center", maxWidth: 420 }}>
              <Typography component="h1" sx={{ color: COLORS.heading, fontFamily: SERIF, fontSize: 40 }}>Saree not found</Typography>
              <Typography sx={{ mt: 1, color: COLORS.body, fontFamily: SANS }}>This piece may no longer be available.</Typography>
              {loadError && <Alert severity="error" sx={{ mt: 2 }}>{loadError}</Alert>}
              <Button component={RouterLink} to="/sarees" variant="outlined" sx={{ mt: 3, borderRadius: 0, borderColor: COLORS.maroon, color: COLORS.maroon }}>
                Browse sarees
              </Button>
            </Box>
          )}
        </Box>
        <Footer />
      </>
    );
  }

  const productImages = imageList(product);
  const productImage = productImages[0];
  const canAdd = stock > 0;
  const cartPayload = { productId: product.id, quantity };

  const toggleWishlist = (targetProduct = product) => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: location } });
      return;
    }
    const targetId = String(targetProduct.id);
    const alreadySaved = wishlistIds.includes(targetId);
    if (updatingWishlistIds.includes(targetId)) return;
    setUpdatingWishlistIds((current) => [...current, targetId]);
    const request = alreadySaved
      ? AppAPI.removeWishlistItem.delete({ productId: targetProduct.id })
      : AppAPI.addWishlistItem.post(undefined, { productId: targetProduct.id });
    request
      .then(() => {
        setWishlistIds((current) => alreadySaved
          ? current.filter((savedId) => savedId !== targetId)
          : [...current, targetId]);
        setToast(alreadySaved ? "Removed from wishlist" : "Saved to wishlist");
      })
      .catch((error) => setToast(error.message))
      .finally(() => setUpdatingWishlistIds((current) => current.filter((updatingId) => updatingId !== targetId)));
  };

  const purchase = async (checkout = false) => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setCartBusy(true);
    try {
      const result = await AppAPI.addToCart.post(undefined, cartPayload);
      dispatch(setCart(result.data?.cart));
      if (checkout) navigate("/checkout");
      else setToast("Added to bag");
    } catch (error) {
      setToast(error.message);
    } finally {
      setCartBusy(false);
    }
  };

  const shareProduct = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: window.location.href });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setToast("Product link copied");
      } else {
        setToast("Sharing is unavailable in this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setToast(error.message);
    }
  };

  return (
    <>
      <Navbar />
      <Box component="main" sx={{ minHeight: "100vh", bgcolor: COLORS.page, color: COLORS.heading, borderTop: `1px solid ${COLORS.divider}`, fontFamily: SANS }}>
      <Box sx={{ width: "100%", maxWidth: 1420, mx: "auto", px: { xs: 2.5, md: 5 }, pt: { xs: 3.5, md: 5.5 }, pb: 10 }}>
        <Box
          component={RouterLink}
          to="/sarees"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            color: COLORS.body,
            fontFamily: SANS,
            fontSize: 13,
            letterSpacing: "0.15em",
            textDecoration: "none",
            textTransform: "uppercase",
            "&:hover": { color: COLORS.maroon },
            "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 3 },
          }}
        >
          <Box component="span" aria-hidden="true" sx={{ fontSize: 22, lineHeight: 1 }}>‹</Box>
          All sarees
        </Box>

        <Box
          sx={{
            mt: { xs: 3.5, md: 4.5 },
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" },
            gap: { xs: 4, md: 10 },
            alignItems: "start",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ aspectRatio: "4 / 5", overflow: "hidden", bgcolor: "#EDE4D9" }}>
              {productImage
                ? <Box component="img" src={productImage} alt={`${product.name}${productEyebrow ? `, ${productEyebrow}` : ""}`} sx={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                : <Box role="img" aria-label={`${product.name}: image unavailable`} sx={{ width: "100%", height: "100%" }} />}
            </Box>
          </Box>

          <Box sx={{ minWidth: 0 }}>
            {productEyebrow && <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 13, fontWeight: 400, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              {productEyebrow}
            </Typography>}
            <Typography component="h1" sx={{ mt: 1.5, color: COLORS.heading, fontFamily: SERIF, fontSize: { xs: 34, md: 44 }, fontWeight: 400, lineHeight: 1.1 }}>
              {product.name}
            </Typography>

            <Box sx={{ mt: 2, display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 1.75 }}>
              <Typography sx={{ color: COLORS.heading, fontFamily: SANS, fontSize: 28, fontWeight: 500 }}>{money(price)}</Typography>
              {discount > 0 && <>
                <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 17, textDecoration: "line-through" }}>{money(compareAtPrice)}</Typography>
                <Box sx={{ px: 1.5, py: 0.5, bgcolor: COLORS.maroon, color: "#FFFFFF", fontFamily: SANS, fontSize: 14, fontWeight: 600 }}>
                  {discount}% off
                </Box>
              </>}
            </Box>
            <Typography sx={{ mt: 1.25, color: COLORS.body, fontFamily: SANS, fontSize: 14 }}>
              Inclusive of all taxes. Shipping shown at checkout.
            </Typography>

            <Box sx={{ mt: 2.5, display: "flex", alignItems: "center", gap: 0.5, color: COLORS.green }}>
              {stock > 0 && <CheckIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
              <Typography sx={{ fontFamily: SANS, fontSize: 14, fontWeight: 400, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                {stock > 0 ? `In stock · ${stock} available` : "Out of stock"}
              </Typography>
            </Box>

            <Box sx={{ mt: 4, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2.5 }}>
              <Box sx={{ width: 162, height: 56, flex: "0 0 162px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", border: `1px solid ${COLORS.divider}` }}>
                <Button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={!canAdd || quantity <= 1}
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  sx={{ minWidth: 0, p: 0, color: COLORS.heading, borderRadius: 0, "&:hover": { bgcolor: "transparent", color: COLORS.maroon }, "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: -2 } }}
                >
                  <RemoveIcon sx={{ fontSize: 16, strokeWidth: 1 }} />
                </Button>
                <Typography aria-live="polite" aria-atomic="true" sx={{ display: "grid", placeItems: "center", fontFamily: SANS, fontSize: 16, fontVariantNumeric: "tabular-nums" }}>
                  {quantity}
                </Typography>
                <Button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!canAdd || quantity >= stock}
                  onClick={() => setQuantity((current) => Math.min(stock, current + 1))}
                  sx={{ minWidth: 0, p: 0, color: COLORS.heading, borderRadius: 0, "&:hover": { bgcolor: "transparent", color: COLORS.maroon }, "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: -2 } }}
                >
                  <AddIcon sx={{ fontSize: 16, strokeWidth: 1 }} />
                </Button>
              </Box>
              {stock > 0 && <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 14 }}>
                Only {stock} in this weave
              </Typography>}
            </Box>

            <Button
              type="button"
              variant="contained"
              disabled={!canAdd || cartBusy}
              onClick={() => purchase(false)}
              sx={{
                mt: 4,
                width: "100%",
                height: 60,
                bgcolor: COLORS.maroon,
                color: "#FFFFFF",
                borderRadius: 0,
                fontFamily: SANS,
                fontSize: 17,
                fontWeight: 500,
                textTransform: "none",
                "&:hover": { bgcolor: COLORS.maroon, opacity: 0.92 },
                "&:disabled": { bgcolor: "#B7AEA8", color: "#FFFFFF" },
                "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 3 },
              }}
            >
              {cartBusy ? "Adding…" : "Add to bag"}
            </Button>

            <Box sx={{ mt: 2, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 2 }}>
              <Button
                type="button"
                disabled={!canAdd || cartBusy}
                onClick={() => purchase(true)}
                sx={{
                  height: 60,
                  border: `1px solid ${COLORS.maroon}`,
                  borderRadius: 0,
                  bgcolor: "transparent",
                  color: COLORS.maroon,
                  fontFamily: SANS,
                  fontSize: 17,
                  fontWeight: 500,
                  textTransform: "none",
                  "&:hover": { bgcolor: "rgba(92,10,20,0.06)" },
                  "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 3 },
                }}
              >
                Buy now
              </Button>
              <Box sx={{ height: 60, border: `1px solid ${COLORS.divider}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 1.25 }}>
                <IconButton
                  type="button"
                  aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
                  aria-pressed={wished}
                  disabled={updatingWishlist}
                  onClick={toggleWishlist}
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: "#F3EEE8",
                    color: wished ? COLORS.maroon : COLORS.heading,
                    "&:hover": { bgcolor: "#F3EEE8" },
                    "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 2 },
                  }}
                >
                  {wished ? <FavoriteIcon sx={{ fontSize: 18 }} /> : <FavoriteBorderIcon sx={{ fontSize: 18 }} />}
                </IconButton>
                <Button
                  type="button"
                  onClick={shareProduct}
                  startIcon={<ShareOutlinedIcon sx={{ fontSize: 18 }} />}
                  sx={{
                    minWidth: 0,
                    p: 0,
                    color: COLORS.share,
                    borderRadius: 0,
                    fontFamily: SANS,
                    fontSize: 14,
                    fontWeight: 400,
                    letterSpacing: "0.15em",
                    "&:hover": { bgcolor: "transparent", opacity: 0.75 },
                    "&:focus-visible": { outline: `2px solid ${COLORS.maroon}`, outlineOffset: 2 },
                  }}
                >
                  Share
                </Button>
              </Box>
            </Box>

            {(shippingPolicy || whatsappDigits) && <Box sx={{ mt: 3.75, p: { xs: 2, sm: "20px 22px" }, border: `1px solid ${COLORS.divider}`, bgcolor: "rgba(255,255,255,0.6)", display: "flex", alignItems: "center", gap: 2 }}>
              <LocalShippingOutlinedIcon aria-hidden="true" sx={{ flex: "0 0 auto", color: COLORS.share, fontSize: 20 }} />
              <Box>
                {shippingPolicy && <Typography sx={{ color: COLORS.body, fontFamily: SANS, fontSize: 15, lineHeight: 1.5 }}>
                  {shippingPolicy}
                </Typography>}
                {whatsappDigits && <Typography component="a" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer" sx={{ display: "inline-block", mt: shippingPolicy ? 1 : 0, color: COLORS.maroon, fontFamily: SANS, fontSize: 14, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                  WhatsApp: {whatsappNumber}
                </Typography>}
              </Box>
            </Box>}

            <ProductAccordion product={product} expandedPanel={expandedPanel} onChange={setExpandedPanel} />
          </Box>
        </Box>

        {relatedProducts.length > 0 && <Box sx={{ mt: { xs: 6, md: 10 }, pt: { xs: 5, md: 9 }, borderTop: `1px solid ${COLORS.divider}` }}>
          <Typography component="h2" sx={{ color: COLORS.heading, fontFamily: SERIF, fontSize: 32, fontWeight: 400, lineHeight: 1.1 }}>
            From the same collection
          </Typography>
          <Box sx={{ mt: 5, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 309px))" }, gap: { xs: 2, md: 3 } }}>
            {relatedProducts.map((item) => {
              const saved = wishlistIds.includes(String(item.id));
              const updating = updatingWishlistIds.includes(String(item.id));
              const eyebrow = item.fabric || item.material || item.category_name || "";
              return (
                <CollectionCard
                  key={item.id}
                  item={item}
                  saved={saved}
                  updating={updating}
                  onToggle={() => toggleWishlist(item)}
                  eyebrow={eyebrow}
                />
              );
            })}
          </Box>
        </Box>}
        </Box>
      <Snackbar open={Boolean(toast)} autoHideDuration={2800} onClose={() => setToast("")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert
          severity={["Added to bag", "Product link copied", "Saved to wishlist", "Removed from wishlist"].includes(toast) ? "success" : "error"}
          onClose={() => setToast("")}
          sx={{ borderRadius: 0, boxShadow: "none" }}
        >
          {toast}
        </Alert>
      </Snackbar>
      </Box>
      <Footer />
    </>
  );
}
