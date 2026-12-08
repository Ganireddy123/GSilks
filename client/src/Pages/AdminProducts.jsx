import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Switch from "@mui/material/Switch";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import AppAPI, { resolveAssetUrl } from "../API";
import { setAdminError, setAdminLoading, setAdminResource } from "../State/slices/adminSlice";
import { AdminCard, AdminEmpty, AdminPage, AdminPageHeader } from "../Components/Admin/adminUi";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

/* ---------- design tokens (from the screenshots) ---------- */
const BRAND = adminColors.maroon;
const INK = adminColors.ink;
const MUTED = adminColors.muted;
const LABEL = adminColors.muted;
const BORDER = adminColors.border;
const FONT = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const cardLabelSx = {
  color: MUTED,
  fontFamily: FONT,
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: "0.16em",
  textTransform: "uppercase",
};

const emptyProduct = {
  category_id: "", name: "", price: "", original_price: "", stock: "1",
  description: "", image_url: "", images: [], material: "", fabric: "", weave: "", occasion: "",
  color: "", saree_length: "", blouse_piece: "", care_instructions: "", weight_grams: "",
  is_featured: false, is_new_arrival: false, status: "active",
};

const productToForm = (product) => ({
  ...emptyProduct,
  ...product,
  images: Array.isArray(product.images) ? product.images : product.image_url ? [product.image_url] : [],
  category_id: String(product.category_id),
  price: String(product.price),
  original_price: String(product.compare_at_price ?? product.original_price ?? ""),
  stock: String(product.stock_quantity ?? product.stock ?? 0),
  material: product.material || product.fabric || "",
  fabric: product.fabric || product.material || "",
  is_featured: Boolean(product.is_featured),
  is_new_arrival: Boolean(product.is_new_arrival),
  status: product.status || (product.is_active ? "active" : "archived"),
});

const savedImageOrder = (images) => (images || []).map((image) => ({
  type: "saved",
  url: typeof image === "string" ? image : image?.url || image?.image_url,
})).filter((image) => image.url);

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const fetchAdminResource = (dispatch, resource, endpoint, responseKey) => {
  dispatch(setAdminLoading(true));
  try {
    AppAPI[endpoint].get()
      .then((result) => dispatch(setAdminResource({ resource, items: result.data?.[responseKey] || [] })))
      .catch((e) => dispatch(setAdminError(e.message)));
  } catch (err) {
    dispatch(setAdminError(err.message));
  }
};

/* ---------- small building blocks ---------- */
const inputSx = {
  width: "100%",
  boxSizing: "border-box",
  fontFamily: FONT,
  fontSize: 15.5,
  color: INK,
  bgcolor: "#fff",
  border: `1px solid ${BORDER}`,
  borderRadius: 0,
  px: "16px",
  height: 48,
  outline: "none",
  "&::placeholder": { color: MUTED },
  "&:focus": { borderColor: BRAND },
};

function Field({ label, required, children, full }) {
  return (
    <Box sx={{ gridColumn: full ? { sm: "1 / -1" } : "auto" }}>
      <Typography
        component="label"
        sx={{
          display: "block", mb: "10px", fontFamily: FONT, fontSize: 17, fontWeight: 500,
          color: LABEL,
        }}
      >
        {label}{required ? " *" : ""}
      </Typography>
      {children}
    </Box>
  );
}

/* ---------- page ---------- */
export default function AdminProducts() {
  const refreshVersion = usePageRefresh();
  const navigate = useNavigate();
  const location = useLocation();
  const { id: routeProductId } = useParams();
  const dispatch = useDispatch();
  const { products, categories, loading, error } = useSelector((state) => state.admin);
  const [form, setForm] = useState(emptyProduct);
  const [formEdited, setFormEdited] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileRef = useRef(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [previewImageUrls, setPreviewImageUrls] = useState([]);
  const [imageOrder, setImageOrder] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const isFormRoute = /\/products\/(new|add|[^/]+\/edit)$/.test(location.pathname);
  const routeProduct = routeProductId
    ? products.find((product) => String(product.id) === String(routeProductId))
    : null;
  const currentForm = routeProductId && !editingId && !formEdited && routeProduct
    ? productToForm(routeProduct)
    : form;
  const effectiveEditingId = editingId || routeProductId;
  const orderedImageEntries = imageOrder ?? savedImageOrder(currentForm.images);

  useEffect(() => {
    fetchAdminResource(dispatch, "products", "adminProducts", "products");
    fetchAdminResource(dispatch, "categories", "adminCategories", "categories");
  }, [dispatch, refreshVersion]);

  const categoryName = (id) => categories.find((c) => String(c.id) === String(id))?.name || "";
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
    const status = product.status || (product.is_active ? "active" : "archived");
    const stock = Number(product.stock_quantity ?? product.stock ?? 0);
    if (statusFilter === "sold_out" && stock > 0) return false;
    if (statusFilter && statusFilter !== "sold_out" && status !== statusFilter) return false;
      return !q || [product.name, product.sku, product.material, categoryName(product.category_id)]
        .some((value) => String(value || "").toLowerCase().includes(q));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, categories, query, statusFilter]);

  const setField = (field) => (event) => {
    setForm({ ...currentForm, [field]: event.target.value });
    setFormEdited(true);
  };
  const setFormField = (field, value) => {
    setForm({ ...currentForm, [field]: value });
    setFormEdited(true);
  };
  const removeImage = (index) => {
    const entry = orderedImageEntries[index];
    if (!entry) return;
    if (entry.type === "saved") {
      const images = (currentForm.images || []).filter((image) => {
        const url = typeof image === "string" ? image : image?.url || image?.image_url;
        return url !== entry.url;
      });
      setForm({ ...currentForm, images, image_url: images[0] || "" });
      setFormEdited(true);
      setImageOrder((current) => (current ?? savedImageOrder(currentForm.images))
        .filter((_, imageIndex) => imageIndex !== index));
      return;
    }
    const localIndex = entry.index;
    const previewUrl = previewImageUrls[localIndex];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImages((files) => files.filter((_, fileIndex) => fileIndex !== localIndex));
    setPreviewImageUrls((urls) => urls.filter((_, urlIndex) => urlIndex !== localIndex));
    setImageOrder((current) => (current ?? savedImageOrder(currentForm.images))
      .filter((_, imageIndex) => imageIndex !== index)
      .map((image) => image.type === "upload" && image.index > localIndex
        ? { ...image, index: image.index - 1 }
        : image));
  };
  const moveImage = (index, direction) => {
    const destination = index + direction;
    if (destination < 0 || destination >= orderedImageEntries.length) return;
    setImageOrder((current) => {
      const reordered = [...(current ?? savedImageOrder(currentForm.images))];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered;
    });
  };

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm(emptyProduct);
    setFormEdited(false);
    setSelectedImages([]);
    setPreviewImageUrls([]);
    setImageOrder([]);
    setUploadingImage(false);
    setNotice("");
    navigate("/admin/products/new");
  }, [navigate]);

  const closeModal = () => {
    previewImageUrls.forEach((url) => URL.revokeObjectURL(url));
    setEditingId(null);
    setForm(emptyProduct);
    setFormEdited(false);
    setSelectedImages([]);
    setPreviewImageUrls([]);
    setImageOrder(null);
    setUploadingImage(false);
    if (isFormRoute) navigate("/admin/products");
  };

  const edit = useCallback((product) => {
    setEditingId(product.id);
    setSelectedImages([]);
    setPreviewImageUrls([]);
    setUploadingImage(false);
    setNotice("");
    const nextForm = productToForm(product);
    setForm(nextForm);
    setImageOrder(savedImageOrder(nextForm.images));
    setFormEdited(false);
    navigate(`/admin/products/${product.id}/edit`);
  }, [navigate]);

  const onPickImage = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (currentForm.images.length + selectedImages.length + files.length > 6) return setNotice("A product can have up to 6 images.");
    if (files.some((file) => !/^image\/(jpeg|png|webp)$/.test(file.type))) return setNotice("Please choose JPG, PNG or WEBP images.");
    if (files.some((file) => file.size > MAX_IMAGE_BYTES)) return setNotice("Each image must be 5MB or smaller.");
    setNotice("");
    setSelectedImages((current) => [...current, ...files]);
    setPreviewImageUrls((current) => [...current, ...files.map((file) => URL.createObjectURL(file))]);
    setImageOrder((current) => [
      ...(current ?? savedImageOrder(currentForm.images)),
      ...files.map((_, index) => ({ type: "upload", index: selectedImages.length + index })),
    ]);
  };

  const submit = (event) => {
    event.preventDefault();
    setNotice("");
    setUploadingImage(true);
    const fields = { ...currentForm };
    if (!String(fields.original_price ?? "").trim()) fields.original_price = fields.price;
    if (Number(fields.original_price) < Number(fields.price)) {
      setUploadingImage(false);
      setNotice("Original price must be the same as or higher than the product price.");
      return;
    }

    const orderedSavedImages = orderedImageEntries
      .filter((entry) => entry.type === "saved")
      .map((entry) => entry.url);
    const productData = {
      category_id: fields.category_id,
      name: String(fields.name || "").trim(),
      price: fields.price,
      original_price: fields.original_price,
      compare_at_price: fields.original_price,
      stock: fields.stock,
      stock_quantity: fields.stock,
      description: fields.description || "",
      image_url: orderedSavedImages[0] || "",
      images: orderedSavedImages,
      material: fields.material || "",
      fabric: fields.fabric || fields.material || "",
      weave: fields.weave || "",
      occasion: fields.occasion || "",
      color: fields.color || "",
      saree_length: fields.saree_length || "",
      blouse_piece: fields.blouse_piece || "",
      care_instructions: fields.care_instructions || "",
      weight_grams: fields.weight_grams || "",
      is_featured: fields.is_featured,
      is_new_arrival: fields.is_new_arrival,
      status: fields.status,
    };
    try {
      let payload = productData;
      if (selectedImages.length) {
        payload = new FormData();
        payload.append("imageOrder", JSON.stringify(orderedImageEntries));
        Object.entries(productData).forEach(([key, value]) => payload.append(
          key,
          typeof value === "object" ? JSON.stringify(value) : String(value ?? "")
        ));
        selectedImages.forEach((image) => payload.append("images", image));
        if (effectiveEditingId) payload.append("id", String(effectiveEditingId));
      }
      const request = effectiveEditingId
        ? AppAPI.updateProduct.put(undefined, payload instanceof FormData ? payload : { id: effectiveEditingId, ...payload })
        : AppAPI.insertProduct.post(undefined, payload);
      request
        .then((result) => {
          const savedProduct = result.data?.product;
          if (savedProduct) {
            const nextProducts = effectiveEditingId
              ? products.map((product) => String(product.id) === String(savedProduct.id) ? savedProduct : product)
              : [savedProduct, ...products];
            dispatch(setAdminResource({ resource: "products", items: nextProducts }));
          } else {
            fetchAdminResource(dispatch, "products", "adminProducts", "products");
          }
          closeModal();
          setNotice(effectiveEditingId ? "Saree updated" : "Saree added");
        })
        .catch((e) => setNotice(e.message))
        .finally(() => setUploadingImage(false));
    } catch (err) {
      setNotice(err.message);
      setUploadingImage(false);
    }
  };

  const remove = () => {
    if (!deleteTarget) return;
    try {
      AppAPI.deleteProduct.delete({ id: deleteTarget.id })
        .then(() => {
          setDeleteTarget(null);
          fetchAdminResource(dispatch, "products", "adminProducts", "products");
        })
        .catch((e) => setNotice(e.message));
    } catch (err) {
      setNotice(err.message);
    }
  };

  const savedNotice = notice === "Saree added" || notice === "Saree updated";
  const alertBox = (error || (notice && !savedNotice)) && (
    <Alert severity="error" sx={{ mt: 3, border: `1px solid ${BORDER}`, bgcolor: "#fff", color: adminColors.error }}>{notice && !savedNotice ? notice : error}</Alert>
  );

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Catalogue"
        title={isFormRoute ? (editingId ? "Edit saree" : "Add a saree") : "Sarees"}
        action={!isFormRoute && (
          <Button onClick={openAdd} startIcon={<AddIcon />} variant="contained" sx={{ height: 45, px: "22px", fontSize: 17, fontWeight: 500, "& .MuiButton-startIcon": { mr: "22px" } }}>
            Add saree
          </Button>
        )}
      />
      {alertBox}
      {routeProductId && !loading && products.length > 0 && !routeProduct && (
        <Alert severity="error" sx={{ mt: 3, border: `1px solid ${BORDER}`, bgcolor: "#fff", color: adminColors.error }}>Product not found.</Alert>
      )}

      {!isFormRoute && (
        <>
          <Box component="form" onSubmit={(event) => { event.preventDefault(); setQuery(searchInput); }} sx={{ mt: "30px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <Box
              component="input"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && setQuery(searchInput)}
              placeholder="Search name, SKU or collection"
              aria-label="Search name, SKU or collection"
              sx={{ ...inputSx, width: { xs: "100%", sm: 320 }, height: 50, bgcolor: "transparent" }}
            />
            <Button type="submit" variant="outlined" sx={{ width: { xs: "100%", sm: 100 }, height: 50, color: INK, borderColor: BORDER, fontSize: 17 }}>
              Search
            </Button>
            <Box component="select" aria-label="Filter products by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} sx={{ ...inputSx, width: { xs: "100%", sm: 200 }, height: 50, bgcolor: "transparent", cursor: "pointer" }}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="sold_out">Sold out</option>
            </Box>
          </Box>

          <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
            {loading && !products.length ? (
              <Box sx={{ px: "25px", py: "18px" }}>
                {[0, 1, 2, 3, 4].map((row) => <Box key={row} sx={{ height: 91, display: "flex", alignItems: "center", gap: 2, borderBottom: `1px solid ${BORDER}` }}>
                  <Box sx={{ width: 45, height: 60, bgcolor: "#F1EAE0" }} />
                  <Box sx={{ flex: 1 }}><Box sx={{ height: 16, width: "45%", bgcolor: "#F1EAE0" }} /><Box sx={{ mt: 1, height: 12, width: "24%", bgcolor: "#F1EAE0" }} /></Box>
                </Box>)}
              </Box>
            ) : visible.length ? (
              <Box sx={{ overflowX: "auto" }}>
                <Box component="table" sx={{ width: "100%", minWidth: 900, borderCollapse: "collapse" }}>
                  <Box component="thead">
                    <Box component="tr">
                      {["Saree", "Collection", "Price", "Stock", "Status", "Actions"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${BORDER}`, textAlign: heading === "Actions" ? "right" : "left", color: MUTED, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                    </Box>
                  </Box>
                  <tbody>
                    {visible.map((product) => {
                      const stock = Number(product.stock_quantity ?? product.stock ?? 0);
                      const status = product.status || (product.is_active ? "active" : "draft");
                      const image = (Array.isArray(product.images) ? product.images[0] : null) || product.image_url;
                      return (
                        <Box component="tr" key={product.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}` }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: "16px", minWidth: 260 }}>
                              <Box component="img" src={image ? resolveAssetUrl(image) : undefined} alt="" sx={{ width: 45, height: 60, flexShrink: 0, objectFit: "cover", bgcolor: "#F1EAE0" }} />
                              <Box>
                                <Box component="button" type="button" onClick={() => edit(product)} sx={{ p: 0, border: 0, bgcolor: "transparent", color: INK, fontFamily: FONT, fontSize: 17, fontWeight: 500, textAlign: "left", cursor: "pointer", "&:hover": { color: BRAND } }}>
                                  {product.name}
                                </Box>
                                <Typography sx={{ mt: "4px", color: MUTED, fontSize: 14 }}>{product.sku || "SKU not assigned"}</Typography>
                              </Box>
                            </Box>
                          </Box>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}`, color: MUTED, fontSize: 17 }}>{product.category_name || categoryName(product.category_id) || "—"}</Box>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}`, color: INK, fontSize: 17, whiteSpace: "nowrap" }}>{inr(product.price)}</Box>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}`, color: stock <= 0 ? adminColors.error : INK, fontSize: stock <= 0 ? 14 : 17, letterSpacing: stock <= 0 ? "0.15em" : 0, textTransform: stock <= 0 ? "uppercase" : "none", whiteSpace: "nowrap" }}>{stock <= 0 ? "Sold out" : stock}</Box>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}`, color: MUTED, fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{status}</Box>
                          <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${BORDER}`, textAlign: "right", whiteSpace: "nowrap" }}>
                            <Box sx={{ display: "inline-flex", alignItems: "center", gap: "16px" }}>
                              <Box component="button" type="button" onClick={() => edit(product)} sx={{ p: 0, border: 0, bgcolor: "transparent", color: INK, fontFamily: FONT, fontSize: 13, fontWeight: 500, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer" }}>Edit</Box>
                              <Box component="button" type="button" onClick={() => setDeleteTarget(product)} aria-label={`Delete ${product.name}`} sx={{ p: 0, border: 0, bgcolor: "transparent", color: MUTED, fontFamily: FONT, fontSize: 14, letterSpacing: "0.1em", cursor: "pointer", "&:hover": { color: adminColors.error } }}>Delete</Box>
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </tbody>
                </Box>
              </Box>
            ) : (
              <AdminEmpty>No sarees found.</AdminEmpty>
            )}
          </AdminCard>
        </>
      )}

      {isFormRoute && routeProductId && !routeProduct && (
        <AdminCard sx={{ mt: "40px", maxWidth: 1200 }}>
          <AdminEmpty>{loading ? "Loading saree…" : "Saree not found."}</AdminEmpty>
        </AdminCard>
      )}
      {isFormRoute && (!routeProductId || routeProduct) && <AdminCard sx={{ mt: "40px", maxWidth: 1200, p: 0, overflow: "hidden" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", p: "28px 30px 20px", bgcolor: "#fff", borderBottom: `1px solid ${BORDER}` }}>
          <Box>
            <Typography component="h2" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 30, fontWeight: 500, color: INK }}>
              {effectiveEditingId ? "Edit saree" : "Add a saree"}
            </Typography>
          </Box>
          <Box
            component="button"
            type="button"
            onClick={closeModal}
            aria-label="Close"
            sx={{ width: 36, height: 36, bgcolor: "transparent", border: 0, color: MUTED, fontSize: 24, cursor: "pointer" }}
          >
            ×
          </Box>
        </Box>

        <Box component="form" onSubmit={submit} sx={{ p: { xs: "22px", sm: "30px" } }}>
          {notice && !savedNotice && <Alert severity="error" sx={{ mb: "24px" }}>{notice}</Alert>}
          {uploadingImage && <Alert severity="info" sx={{ mb: "24px" }}>Uploading image…</Alert>}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.5fr 1fr" }, gap: { xs: "24px", md: "40px" }, alignItems: "start" }}>
            <Box>
              <AdminCard sx={{ p: { xs: "20px", sm: "30px" } }}>
                <Typography sx={{ ...cardLabelSx, mb: "28px" }}>The saree</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "25px" }}>
                  <Field label="Name" required full>
                    <Box component="input" required value={currentForm.name} onChange={setField("name")} placeholder="Kumkum Maroon Kanjivaram" sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Web address" full>
                    <Box component="input" readOnly value={currentForm.slug || currentForm.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")} placeholder="Generated from the name" sx={{ ...inputSx, height: 55, color: MUTED }} />
                  </Field>
                  <Field label="SKU">
                    <Box component="input" readOnly value={currentForm.sku || "Assigned when saved"} sx={{ ...inputSx, height: 55, color: MUTED }} />
                  </Field>
                  <Field label="Fabric">
                    <Box component="input" value={currentForm.fabric || ""} onChange={setField("fabric")} placeholder="Pure Kanchipuram Silk" sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Weave">
                    <Box component="input" value={currentForm.weave || ""} onChange={setField("weave")} placeholder="Korvai border, pure zari" sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Colour">
                    <Box component="input" value={currentForm.color || ""} onChange={setField("color")} placeholder="Maroon" sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Collection" required>
                    <Box component="select" required value={currentForm.category_id} onChange={setField("category_id")} sx={{ ...inputSx, height: 55, cursor: "pointer" }}>
                      <option value="">Choose a collection</option>
                      {categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
                    </Box>
                  </Field>
                  <Field label="Occasion">
                    <Box component="select" value={currentForm.occasion || ""} onChange={setField("occasion")} sx={{ ...inputSx, height: 55, cursor: "pointer" }}>
                      <option value="">Any occasion</option>
                      {["bridal", "festive", "gifting"].map((occasion) => <option key={occasion} value={occasion}>{occasion[0].toUpperCase() + occasion.slice(1)}</option>)}
                    </Box>
                  </Field>
                  <Field label="Length">
                    <Box component="input" value={currentForm.saree_length || ""} onChange={setField("saree_length")} placeholder="5.5 m + blouse piece" sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Weight (g)">
                    <Box component="input" type="number" min="0" step="1" value={currentForm.weight_grams || ""} onChange={setField("weight_grams")} sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Description" full>
                    <Box component="textarea" value={currentForm.description || ""} onChange={setField("description")} placeholder="Describe the weave, zari and drape." sx={{ ...inputSx, height: 190, py: "14px", resize: "vertical", display: "block" }} />
                  </Field>
                  <Field label="Care instructions" full>
                    <Box component="textarea" value={currentForm.care_instructions || ""} onChange={setField("care_instructions")} placeholder="Dry clean only. Store folded in muslin, away from direct sunlight." sx={{ ...inputSx, height: 75, py: "14px", resize: "vertical", display: "block" }} />
                  </Field>
                </Box>
              </AdminCard>

              <AdminCard sx={{ mt: "30px", p: { xs: "20px", sm: "30px" } }}>
                <Typography sx={{ ...cardLabelSx, mb: "12px" }}>Photographs</Typography>
                <Typography sx={{ color: MUTED, fontSize: 14, lineHeight: 1.5 }}>
                  Up to 6 images. The first one is used on the catalogue card. Images are stored publicly so the storefront can display them.
                </Typography>
                <Box sx={{ mt: "20px", display: "flex", flexWrap: "wrap", gap: "16px" }}>
                  {orderedImageEntries.map((entry, index) => {
                    const image = entry.type === "saved"
                      ? resolveAssetUrl(entry.url)
                      : previewImageUrls[entry.index];
                    return (
                    <Box key={`${entry.type}-${entry.type === "saved" ? entry.url : entry.index}`} sx={{ position: "relative", width: 168, height: 224, bgcolor: "#F1EAE0" }}>
                      <Box component="img" src={image} alt={`Saree photograph ${index + 1}`} sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      {index === 0 && <Box sx={{ position: "absolute", left: 8, bottom: 8, px: "7px", py: "3px", bgcolor: "#fff", color: INK, fontSize: 10, letterSpacing: "0.12em" }}>COVER</Box>}
                      <Box sx={{ position: "absolute", right: 7, top: 7, display: "flex", gap: 0.5 }}>
                        <Box component="button" type="button" disabled={index === 0} onClick={() => moveImage(index, -1)} aria-label={`Move photograph ${index + 1} earlier`} sx={{ width: 26, height: 26, p: 0, border: 0, borderRadius: "50%", bgcolor: "#fff", color: INK, cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? 0.45 : 1 }}>
                          <ArrowUpwardIcon sx={{ fontSize: 15 }} />
                        </Box>
                        <Box component="button" type="button" disabled={index === orderedImageEntries.length - 1} onClick={() => moveImage(index, 1)} aria-label={`Move photograph ${index + 1} later`} sx={{ width: 26, height: 26, p: 0, border: 0, borderRadius: "50%", bgcolor: "#fff", color: INK, cursor: index === orderedImageEntries.length - 1 ? "default" : "pointer", opacity: index === orderedImageEntries.length - 1 ? 0.45 : 1 }}>
                          <ArrowDownwardIcon sx={{ fontSize: 15 }} />
                        </Box>
                        <Box component="button" type="button" onClick={() => removeImage(index)} aria-label={`Remove photograph ${index + 1}`} sx={{ width: 26, height: 26, p: 0, border: 0, borderRadius: "50%", bgcolor: "#fff", color: INK, cursor: "pointer" }}>×</Box>
                      </Box>
                    </Box>
                  );})}
                  {orderedImageEntries.length < 6 && (
                    <Box
                      role="button"
                      tabIndex={0}
                      onClick={() => fileRef.current?.click()}
                      onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && fileRef.current?.click()}
                      sx={{ width: 168, height: 224, border: "1px dashed #D8D2A8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", color: MUTED, cursor: "pointer", "&:hover": { borderColor: BRAND } }}
                    >
                      <AddPhotoAlternateOutlinedIcon sx={{ fontSize: 24 }} />
                      <Typography sx={{ fontSize: 12, letterSpacing: "0.15em" }}>ADD PHOTO</Typography>
                    </Box>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onPickImage} />
                </Box>
                <Typography sx={{ mt: "12px", color: MUTED, fontSize: 14 }}>
                  {`${orderedImageEntries.length} of 6 images selected`}
                </Typography>
              </AdminCard>
            </Box>

            <Box>
              <AdminCard sx={{ p: { xs: "20px", sm: "30px" } }}>
                <Typography sx={{ ...cardLabelSx, mb: "28px" }}>Pricing &amp; stock</Typography>
                <Box sx={{ display: "grid", gap: "25px" }}>
                  <Field label="Selling price (₹)" required>
                    <Box component="input" required type="number" min="0" value={currentForm.price} onChange={setField("price")} sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Compare-at price (₹)">
                    <Box component="input" type="number" min="0" value={currentForm.original_price} onChange={setField("original_price")} sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Stock">
                    <Box component="input" type="number" min="0" step="1" value={currentForm.stock} onChange={setField("stock")} sx={{ ...inputSx, height: 55 }} />
                  </Field>
                  <Field label="Status">
                    <Box component="select" value={currentForm.status || "active"} onChange={setField("status")} sx={{ ...inputSx, height: 55, cursor: "pointer" }}>
                      <option value="active">Active (visible in store)</option>
                      <option value="draft">Draft (hidden from store)</option>
                      <option value="archived">Archived</option>
                    </Box>
                  </Field>
                </Box>
                <Box sx={{ mt: "24px" }}>
                  {[
                    ["is_featured", "Featured on home", Boolean(currentForm.is_featured)],
                    ["is_new_arrival", "Mark as new arrival", Boolean(currentForm.is_new_arrival)],
                    ["blouse_piece", "Blouse piece included", Boolean(currentForm.blouse_piece)],
                  ].map(([field, label, checked]) => (
                    <Box key={field} sx={{ height: 45, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Typography sx={{ color: INK, fontSize: 17 }}>{label}</Typography>
                      <Switch
                        checked={checked}
                        onChange={(event) => setFormField(field, field === "blouse_piece" ? (event.target.checked ? currentForm.blouse_piece || "Included" : "") : event.target.checked)}
                        slotProps={{ input: { "aria-label": label } }}
                      />
                    </Box>
                  ))}
                </Box>
              </AdminCard>
              <Button type="submit" variant="contained" disabled={loading || uploadingImage} sx={{ mt: "30px", width: "100%", height: 55, fontSize: 17, fontWeight: 600 }}>
                {effectiveEditingId ? "Save changes" : "Add saree"}
              </Button>
              <Button type="button" onClick={closeModal} variant="outlined" sx={{ mt: "15px", width: "100%", height: 55, color: INK, borderColor: BORDER, fontSize: 17, fontWeight: 500 }}>
                Cancel
              </Button>
            </Box>
          </Box>
        </Box>
      </AdminCard>}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <Box sx={{ p: "28px", bgcolor: "#fff" }}>
          <Typography component="h2" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 30, color: INK }}>
            Delete saree
          </Typography>
          <Typography sx={{ mt: "12px", color: MUTED, fontSize: 17 }}>
            Delete {deleteTarget?.name}? This cannot be undone.
          </Typography>
          <Box sx={{ mt: "28px", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <Button onClick={() => setDeleteTarget(null)} variant="outlined" sx={{ px: "18px", color: INK, borderColor: BORDER }}>Cancel</Button>
            <Button onClick={remove} variant="contained" disabled={loading} sx={{ px: "18px", bgcolor: adminColors.error }}>Delete</Button>
          </Box>
        </Box>
      </Dialog>
      <Snackbar open={savedNotice} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity="success" sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
      </Snackbar>
    </AdminPage>
  );
}