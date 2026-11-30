import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link as RouterLink, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import AppAPI, { resolveAssetUrl } from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const PAGE_SIZE = 100;
const COLORS = {
  page: "#FAF6F1",
  maroon: "#5C0A14",
  ink: "#1A1512",
  muted: "#6E625C",
  divider: "#E6DDD0",
  placeholder: "#F1EAE0",
  soldOut: "#1A1512",
  heart: "rgba(240,235,229,0.92)",
};
const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = '"Inter", "Segoe UI", Arial, sans-serif';
const formatINR = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(Number(value || 0));
const normalize = (value) => String(value || "").trim().toLocaleLowerCase();
const titleCase = (value) => String(value || "")
  .toLocaleLowerCase()
  .replace(/\b\w/g, (letter) => letter.toLocaleUpperCase());

async function fetchCatalogue() {
  const firstPage = await AppAPI.getProducts.get({ limit: PAGE_SIZE, page: 1, sort: "newest" });
  const pages = Number(firstPage.data?.pagination?.totalPages || 1);
  const remaining = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
      AppAPI.getProducts.get({ limit: PAGE_SIZE, page: index + 2, sort: "newest" }),
    ),
  );
  return {
    products: [
      ...(firstPage.data?.items || []),
      ...remaining.flatMap((result) => result.data?.items || []),
    ],
    total: Number(firstPage.data?.pagination?.totalItems || 0),
  };
}

function getImage(product) {
  const image = product.images?.[0] || product.image_url;
  if (!image || String(image).includes("example.com")) return "";
  return resolveAssetUrl(typeof image === "string" ? image : image.url || image.image_url);
}

function FilterSection({ title, children }) {
  return (
    <Box sx={{ mb: 6.875 }}>
      <Typography sx={{ mb: 2.75, color: COLORS.muted, fontFamily: SANS, fontSize: 13, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function FilterOptions({ values, value, onChange, allLabel }) {
  const options = allLabel ? [{ label: allLabel, value: "" }, ...values] : values;
  return (
    <Box>
      {options.map((option) => (
        <Button
          key={option.value || option.label}
          type="button"
          disableRipple
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          sx={{
            display: "flex",
            justifyContent: "flex-start",
            width: "100%",
            minWidth: 0,
            minHeight: 40,
            p: 0,
            color: value === option.value ? COLORS.maroon : "#3A302B",
            fontFamily: SANS,
            fontSize: 17,
            fontWeight: 400,
            lineHeight: 1.2,
            textAlign: "left",
            textTransform: "none",
            "&:hover": { color: COLORS.maroon, bgcolor: "transparent" },
            "&:focus-visible": { outline: `1px solid ${COLORS.maroon}`, outlineOffset: 2 },
          }}
        >
          {option.label}
        </Button>
      ))}
    </Box>
  );
}

function FilterSidebar({
  collections,
  occasions,
  colours,
  filters,
  onChange,
  minDraft,
  maxDraft,
  minPrice,
  maxPrice,
  onApplyPrice,
  onClear,
  hasActiveFilters,
  priceError,
}) {
  return (
    <Box>
      <FilterSection title="Collection">
        <FilterOptions
          allLabel="All sarees"
          values={collections.map((item) => ({ label: item.name, value: item.slug }))}
          value={filters.collection}
          onChange={(value) => onChange({ collection: value })}
        />
      </FilterSection>
      <FilterSection title="Occasion">
        <FilterOptions
          values={occasions.map((value) => ({ label: titleCase(value), value }))}
          value={filters.occasion}
          onChange={(value) => onChange({ occasion: value === filters.occasion ? "" : value })}
        />
      </FilterSection>
      <FilterSection title="Colour">
        <FilterOptions
          values={colours.map((value) => ({ label: titleCase(value), value }))}
          value={filters.colour}
          onChange={(value) => onChange({ colour: value === filters.colour ? "" : value })}
        />
      </FilterSection>
      <FilterSection title="Price (₹)">
        <Box component="form" onSubmit={onApplyPrice}>
          <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 12px minmax(0,1fr)", gap: 1, alignItems: "center" }}>
            <TextField
              key={`min-${minDraft ?? minPrice}-${maxPrice}`}
              type="number"
              size="small"
              name="min"
              defaultValue={minDraft ?? minPrice}
              slotProps={{ htmlInput: { min: minPrice, max: maxPrice, step: 1, "aria-label": "Minimum price" } }}
              sx={priceInputSx}
            />
            <Typography sx={{ color: COLORS.muted, textAlign: "center" }}>–</Typography>
            <TextField
              key={`max-${maxDraft ?? maxPrice}-${minPrice}`}
              type="number"
              size="small"
              name="max"
              defaultValue={maxDraft ?? maxPrice}
              slotProps={{ htmlInput: { min: minPrice, max: maxPrice, step: 1, "aria-label": "Maximum price" } }}
              sx={priceInputSx}
            />
          </Box>
          {priceError && <Typography role="alert" sx={{ mt: 1, color: COLORS.maroon, fontSize: 12 }}>{priceError}</Typography>}
          <Button
            type="submit"
            disableRipple
            sx={{
              mt: 1.75,
              width: "100%",
              height: 45,
              border: `1px solid ${COLORS.divider}`,
              borderRadius: 0,
              color: COLORS.ink,
              fontFamily: SANS,
              fontSize: 16,
              fontWeight: 500,
              textTransform: "none",
              "&:hover": { borderColor: COLORS.ink, bgcolor: "transparent" },
            }}
          >
            Apply price
          </Button>
        </Box>
      </FilterSection>
      {hasActiveFilters && (
        <Button
          type="button"
          disableRipple
          onClick={onClear}
          sx={{ p: 0, color: COLORS.maroon, fontFamily: SANS, fontSize: 14, textDecoration: "underline", textTransform: "none", "&:hover": { bgcolor: "transparent" } }}
        >
          Clear all filters
        </Button>
      )}
    </Box>
  );
}

const priceInputSx = {
  width: "100%",
  "& .MuiOutlinedInput-root": {
    height: 45,
    borderRadius: 0,
    bgcolor: "transparent",
    fontFamily: SANS,
    fontSize: 16,
    color: COLORS.muted,
    "& fieldset": { borderColor: COLORS.divider },
    "&:hover fieldset": { borderColor: COLORS.ink },
    "&.Mui-focused fieldset": { borderColor: COLORS.ink, borderWidth: "1px" },
  },
};

function CatalogueCard({ product, saved, saving, onWishlist }) {
  const stock = Number(product.stock_quantity ?? product.stock ?? 0);
  const price = Number(product.price || 0);
  const mrp = Number(product.compare_at_price ?? product.original_price ?? 0);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const isNew = product.is_new_arrival === true || Number(product.is_new_arrival) === 1;
  const badge = stock <= 0
    ? { label: "Sold out", color: "#FFFFFF", background: COLORS.soldOut }
    : isNew
      ? { label: "New", color: COLORS.ink, background: "#F3EEE8" }
      : discount > 0
        ? { label: `${discount}% off`, color: "#FFFFFF", background: COLORS.maroon }
        : null;
  const title = product.name || "";
  const fabric = product.fabric || product.material || "";
  const image = getImage(product);
  const href = `/product/${encodeURIComponent(product.slug || product.id)}`;

  return (
    <Box
      component={RouterLink}
      to={href}
      sx={{
        display: "flex",
        minWidth: 0,
        flexDirection: "column",
        color: COLORS.ink,
        textDecoration: "none",
        "&:focus-visible": { outline: `1px solid ${COLORS.maroon}`, outlineOffset: 2 },
      }}
    >
      <Box sx={{ position: "relative", aspectRatio: "3 / 4", overflow: "hidden", bgcolor: COLORS.placeholder }}>
        {image
          ? <Box component="img" src={image} alt={title} loading="lazy" sx={{ display: "block", width: "100%", height: "100%", objectFit: "cover", transition: "opacity 160ms ease", "&:hover": { opacity: 0.95 } }} />
          : <Box role="img" aria-label={`${title}: image unavailable`} sx={{ width: "100%", height: "100%", bgcolor: COLORS.placeholder }} />}
        {badge && (
          <Box sx={{ position: "absolute", top: 16, left: 16, px: 1.75, py: 0.625, bgcolor: badge.background, color: badge.color, fontFamily: SANS, fontSize: 14, fontWeight: 600, lineHeight: 1.2 }}>
            {badge.label}
          </Box>
        )}
        <IconButton
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={saved}
          disabled={saving}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onWishlist(product);
          }}
          sx={{
            position: "absolute",
            top: 16,
            right: 16,
            width: 40,
            height: 40,
            bgcolor: COLORS.heart,
            color: saved ? COLORS.maroon : COLORS.ink,
            "&:hover": { bgcolor: COLORS.heart },
            "&:focus-visible": { outline: `1px solid ${COLORS.maroon}`, outlineOffset: 2 },
          }}
        >
          {saved ? <FavoriteIcon sx={{ fontSize: 20 }} /> : <FavoriteBorderIcon sx={{ fontSize: 20 }} />}
        </IconButton>
      </Box>

      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", mt: 2.5 }}>
        <Typography sx={{ color: COLORS.muted, fontFamily: SANS, fontSize: 13, fontWeight: 400, letterSpacing: "0.2em", lineHeight: 1.5, textTransform: "uppercase" }}>
          {fabric}
        </Typography>
        <Typography component="span" sx={{ mt: 1, color: COLORS.ink, fontFamily: SERIF, fontSize: 24, fontWeight: 400, lineHeight: 1.4 }}>
          {title}
        </Typography>
        <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 1.25 }}>
          <Typography component="span" sx={{ color: COLORS.ink, fontFamily: SANS, fontSize: 18, fontWeight: 500 }}>
            {formatINR(price)}
          </Typography>
          {mrp > price && (
            <Typography component="span" sx={{ color: COLORS.muted, fontFamily: SANS, fontSize: 15, textDecoration: "line-through" }}>
              {formatINR(mrp)}
            </Typography>
          )}
        </Box>
        {stock > 0 && stock <= 2 && (
          <Typography sx={{ mt: 1.25, color: COLORS.maroon, fontFamily: SANS, fontSize: 13, letterSpacing: "0.15em", textTransform: "uppercase" }}>
            Only {stock} left
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function ListingSkeleton() {
  return (
    <Box>
      <Skeleton animation={false} variant="rectangular" sx={{ width: "100%", aspectRatio: "3 / 4", bgcolor: COLORS.placeholder }} />
      <Skeleton animation={false} width="65%" sx={{ mt: 2 }} />
      <Skeleton animation={false} width="85%" height={32} />
      <Skeleton animation={false} width="45%" />
    </Box>
  );
}

export default function ProductListing() {
  const refreshVersion = usePageRefresh();
  const location = useLocation();
  const navigate = useNavigate();
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const isLoggedIn = useSelector((state) => Boolean(state.auth.token));
  const [products, setProducts] = useState([]);
  const [totalCatalogue, setTotalCatalogue] = useState(0);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [wishlistIds, setWishlistIds] = useState([]);
  const [savingWishlistIds, setSavingWishlistIds] = useState([]);
  const [priceError, setPriceError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters = useMemo(() => ({
    q: searchParams.get("q") || searchParams.get("search") || "",
    collection: searchParams.get("collection") || searchParams.get("category") || slug || "",
    occasion: searchParams.get("occasion") || "",
    colour: searchParams.get("colour") || searchParams.get("color") || "",
    min: searchParams.get("min") || searchParams.get("minPrice") || "",
    max: searchParams.get("max") || searchParams.get("maxPrice") || "",
    sort: searchParams.get("sort") || "newest",
  }), [searchParams, slug]);

  useEffect(() => {
    let active = true;
    fetchCatalogue()
      .then(({ products: catalogue, total }) => {
        if (!active) return;
        setProducts(catalogue);
        setTotalCatalogue(total);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message);
        setLoading(false);
      });
    AppAPI.getCategories.get()
      .then((result) => {
        if (active) setCategories(result.data?.categories || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  useEffect(() => {
    if (!isLoggedIn) {
      Promise.resolve().then(() => setWishlistIds([]));
      return undefined;
    }
    let active = true;
    AppAPI.getWishlist.get()
      .then((result) => {
        if (active) setWishlistIds((result.data?.items || []).map((item) => String(item.product_id)));
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [isLoggedIn, refreshVersion]);

  const collections = useMemo(() => {
    const collectionMap = new Map();
    categories.forEach((category) => {
      if (category.slug && category.name) collectionMap.set(category.slug, { slug: category.slug, name: category.name });
    });
    products.forEach((product) => {
      if (product.category_slug && product.category_name && !collectionMap.has(product.category_slug)) {
        collectionMap.set(product.category_slug, { slug: product.category_slug, name: product.category_name });
      }
    });
    return [...collectionMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, products]);

  const occasions = useMemo(() => [...new Set(products.map((product) => product.occasion).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b)), [products]);
  const colours = useMemo(() => [...new Set(products.map((product) => product.color || product.colour).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b)), [products]);
  const priceBounds = useMemo(() => {
    const prices = products.map((product) => Number(product.price)).filter(Number.isFinite);
    return {
      min: prices.length ? Math.floor(prices.reduce((minimum, price) => Math.min(minimum, price), Infinity)) : 0,
      max: prices.length ? Math.ceil(prices.reduce((maximum, price) => Math.max(maximum, price), -Infinity)) : 0,
    };
  }, [products]);

  const baseProducts = useMemo(() => (
    location.pathname === "/new-arrivals"
      ? products.filter((product) => product.is_new_arrival === true || Number(product.is_new_arrival) === 1)
      : products
  ), [location.pathname, products]);

  const visibleProducts = useMemo(() => {
    const query = normalize(filters.q);
    const filtered = baseProducts.filter((product) => {
      const matchesCollection = !filters.collection || String(product.category_slug) === String(filters.collection);
      const matchesOccasion = !filters.occasion || normalize(product.occasion) === normalize(filters.occasion);
      const matchesColour = !filters.colour || normalize(product.color || product.colour) === normalize(filters.colour);
      const matchesMin = !filters.min || Number(product.price) >= Number(filters.min);
      const matchesMax = !filters.max || Number(product.price) <= Number(filters.max);
      const searchable = [product.name, product.color, product.colour, product.fabric, product.material, product.category_name]
        .map(normalize)
        .join(" ");
      return matchesCollection && matchesOccasion && matchesColour && matchesMin && matchesMax && (!query || searchable.includes(query));
    });
    if (filters.sort === "price_asc") return filtered.sort((a, b) => Number(a.price) - Number(b.price));
    if (filters.sort === "price_desc") return filtered.sort((a, b) => Number(b.price) - Number(a.price));
    if (filters.sort === "name_asc") return filtered.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    if (filters.sort === "newest") {
      return filtered.sort((a, b) => {
        const aTime = Date.parse(a.created_at || a.createdAt || "") || 0;
        const bTime = Date.parse(b.created_at || b.createdAt || "") || 0;
        return bTime - aTime;
      });
    }
    return filtered;
  }, [baseProducts, filters]);

  const hasActiveFilters = Boolean(
    filters.q || filters.collection || filters.occasion || filters.colour || filters.min || filters.max || filters.sort !== "newest",
  );

  const writeFilters = (updates) => {
    setPriceError("");
    const next = { ...filters, ...updates };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.collection) params.set("collection", next.collection);
    if (next.occasion) params.set("occasion", next.occasion);
    if (next.colour) params.set("colour", next.colour);
    if (next.min) params.set("min", next.min);
    if (next.max) params.set("max", next.max);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    if (slug && Object.hasOwn(updates, "collection") && !updates.collection) {
      const query = params.toString();
      navigate(`/shop${query ? `?${query}` : ""}`);
    } else {
      setSearchParams(params);
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    writeFilters({ q: String(formData.get("q") || "").trim() });
  };

  const applyPrice = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const minValue = Number(formData.get("min") ?? priceBounds.min);
    const maxValue = Number(formData.get("max") ?? priceBounds.max);
    if (!Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
      setPriceError("Enter valid minimum and maximum prices.");
      return;
    }
    if (minValue > maxValue) {
      setPriceError("Minimum price must not exceed maximum price.");
      return;
    }
    const min = Math.max(priceBounds.min, Math.min(priceBounds.max, minValue));
    const max = Math.max(priceBounds.min, Math.min(priceBounds.max, maxValue));
    if (min > max) {
      setPriceError("The price range is outside the catalogue.");
      return;
    }
    setPriceError("");
    writeFilters({ min: String(min), max: String(max) });
  };

  const clearFilters = () => {
    setPriceError("");
    navigate(location.pathname === "/new-arrivals" ? "/new-arrivals" : "/shop");
    setFiltersOpen(false);
  };

  const changeFilter = (update) => {
    writeFilters(update);
    if (Object.hasOwn(update, "collection") && !update.collection && !slug) setFiltersOpen(false);
  };

  const toggleWishlist = async (product) => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: location } });
      return;
    }
    const productId = String(product.id);
    if (savingWishlistIds.includes(productId)) return;
    const alreadySaved = wishlistIds.includes(productId);
    setSavingWishlistIds((current) => [...current, productId]);
    try {
      if (alreadySaved) await AppAPI.removeWishlistItem.delete({ productId: product.id });
      else await AppAPI.addWishlistItem.post(undefined, { productId: product.id });
      setWishlistIds((current) => alreadySaved
        ? current.filter((savedId) => savedId !== productId)
        : [...current, productId]);
      window.dispatchEvent(new Event("gsilks:wishlist-updated"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingWishlistIds((current) => current.filter((savingId) => savingId !== productId));
    }
  };

  const selectedCollection = collections.find((item) => item.slug === filters.collection);
  const heading = location.pathname === "/new-arrivals"
    ? "New arrivals"
    : filters.collection
      ? selectedCollection?.name || baseProducts.find((product) => product.category_slug === filters.collection)?.category_name || "All sarees"
      : "All sarees";
  const categoryFilters = (
    <FilterSidebar
      collections={collections}
      occasions={occasions}
      colours={colours}
      filters={filters}
      onChange={changeFilter}
      minDraft={filters.min || null}
      maxDraft={filters.max || null}
      minPrice={priceBounds.min}
      maxPrice={priceBounds.max}
      onApplyPrice={applyPrice}
      onClear={clearFilters}
      hasActiveFilters={hasActiveFilters}
      priceError={priceError}
    />
  );

  return (
    <>
      <Navbar catalogue />
      <Box component="main" sx={{ minHeight: "65vh", bgcolor: COLORS.page, color: COLORS.ink, fontFamily: SANS }}>
        <Box sx={{ width: "100%", maxWidth: 1440, mx: "auto", px: { xs: 2.5, md: 6.25 }, pt: { xs: 5, md: 8.75 }, pb: 10 }}>
          <Box>
            <Typography sx={{ color: COLORS.muted, fontFamily: SANS, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              The catalogue
            </Typography>
            <Typography component="h1" sx={{ mt: 1.75, color: COLORS.ink, fontFamily: SERIF, fontSize: { xs: 36, md: 48 }, fontWeight: 400, lineHeight: 1.1 }}>
              {heading}
            </Typography>
            <Typography sx={{ mt: 2.25, maxWidth: 710, color: COLORS.muted, fontFamily: SANS, fontSize: 17, lineHeight: 1.5 }}>
              {totalCatalogue} {totalCatalogue === 1 ? "saree" : "sarees"} in the collection. Each one is a single piece, photographed as it arrived from the loom.
            </Typography>
          </Box>

          <Box sx={{ mt: 4.5, borderTop: `1px solid ${COLORS.divider}` }} />

          <Box sx={{ mt: 5, display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { sm: "center" }, justifyContent: "space-between", gap: 2 }}>
            <Box component="form" onSubmit={submitSearch} sx={{ display: "flex", width: { xs: "100%", sm: "auto" }, gap: 1.25 }}>
              <TextField
                key={filters.q}
                name="q"
                defaultValue={filters.q}
                placeholder="Search by name, colour or fabric"
                slotProps={{ htmlInput: { "aria-label": "Search by name, colour or fabric" } }}
                sx={{
                  width: { sm: 369 },
                  flex: { xs: "1 1 0", sm: "0 0 369px" },
                  minWidth: 0,
                  "& .MuiOutlinedInput-root": { height: 50, borderRadius: 0, bgcolor: "transparent", fontFamily: SANS, fontSize: 17, "& fieldset": { borderColor: COLORS.divider }, "&:hover fieldset, &.Mui-focused fieldset": { borderColor: COLORS.ink, borderWidth: "1px" } },
                  "& input::placeholder": { color: COLORS.muted, opacity: 1 },
                }}
              />
              <Button type="submit" disableRipple sx={{ width: { xs: 90, sm: 100 }, height: 50, flex: "0 0 auto", border: `1px solid ${COLORS.divider}`, borderRadius: 0, color: COLORS.ink, fontFamily: SANS, fontSize: 17, fontWeight: 500, textTransform: "none", "&:hover": { borderColor: COLORS.ink, bgcolor: "transparent" } }}>
                Search
              </Button>
            </Box>
            <FormControl sx={{ width: { xs: "100%", sm: 237 }, flex: "0 0 auto" }}>
              <Select
                value={filters.sort}
                onChange={(event) => writeFilters({ sort: event.target.value })}
                IconComponent={KeyboardArrowDownIcon}
                inputProps={{ "aria-label": "Sort sarees" }}
                sx={{
                  height: 50,
                  borderRadius: 0,
                  bgcolor: "transparent",
                  fontFamily: SANS,
                  fontSize: 17,
                  color: COLORS.ink,
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: COLORS.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline, &.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: COLORS.ink, borderWidth: "1px" },
                  "& .MuiSelect-icon": { color: COLORS.muted, fontSize: 20 },
                }}
                MenuProps={{ PaperProps: { sx: { border: `1px solid ${COLORS.divider}`, borderRadius: 0, bgcolor: COLORS.page, boxShadow: "none", "& .MuiMenuItem-root:hover": { bgcolor: COLORS.placeholder }, "& .MuiMenuItem-root.Mui-selected": { color: COLORS.maroon, bgcolor: "transparent" } } } }}
              >
                <MenuItem value="newest">Newest first</MenuItem>
                <MenuItem value="price_asc">Price: low to high</MenuItem>
                <MenuItem value="price_desc">Price: high to low</MenuItem>
                <MenuItem value="name_asc">Name A–Z</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {error && <Alert severity="error" sx={{ mt: 2, borderRadius: 0, boxShadow: "none" }}>{error}</Alert>}

          <Box sx={{ mt: 6.25, display: "grid", gridTemplateColumns: { xs: "minmax(0,1fr)", md: "220px minmax(0,1fr)", lg: "270px minmax(0,1fr)" }, columnGap: { md: 6.875 }, alignItems: "start" }}>
            <Box sx={{ display: { xs: "none", md: "block" } }}>
              {categoryFilters}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Button
                type="button"
                variant="outlined"
                startIcon={<FilterListOutlinedIcon />}
                onClick={() => setFiltersOpen(true)}
                sx={{ display: { xs: "inline-flex", md: "none" }, mb: 2.5, height: 44, borderColor: COLORS.divider, borderRadius: 0, color: COLORS.ink, fontFamily: SANS, textTransform: "none" }}
              >
                Filters
              </Button>
              {hasActiveFilters && !loading && (
                <Typography sx={{ mb: 2.5, color: COLORS.muted, fontFamily: SANS, fontSize: 14, textAlign: "right" }}>
                  Showing {visibleProducts.length} of {totalCatalogue}
                </Typography>
              )}
              {loading ? (
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))", lg: "repeat(4,minmax(0,1fr))" }, columnGap: { xs: 2, md: 4.375 }, rowGap: { xs: 4, md: 7.5 }}}>
                  {Array.from({ length: 8 }, (_, index) => <ListingSkeleton key={index} />)}
                </Box>
              ) : visibleProducts.length ? (
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))", lg: "repeat(4,minmax(0,1fr))" }, columnGap: { xs: 2, md: 4.375 }, rowGap: { xs: 4, md: 7.5 }, alignItems: "start" }}>
                  {visibleProducts.map((product) => (
                    <CatalogueCard
                      key={product.id}
                      product={product}
                      saved={wishlistIds.includes(String(product.id))}
                      saving={savingWishlistIds.includes(String(product.id))}
                      onWishlist={toggleWishlist}
                    />
                  ))}
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: "center" }}>
                  <Typography sx={{ color: COLORS.ink, fontFamily: SERIF, fontSize: 28 }}>
                    No sarees match your filters.
                  </Typography>
                  {hasActiveFilters && <Button onClick={clearFilters} sx={{ mt: 1, color: COLORS.maroon, textDecoration: "underline", textTransform: "none" }}>Clear all filters</Button>}
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
      <Drawer
        anchor="left"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        slotProps={{ paper: { sx: { width: 320, maxWidth: "90vw", px: 3, pt: 4, bgcolor: COLORS.page, borderRadius: 0, boxShadow: "none" } } }}
      >
        {categoryFilters}
      </Drawer>
      <Footer />
    </>
  );
}
