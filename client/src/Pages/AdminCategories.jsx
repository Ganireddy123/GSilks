import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import AddIcon from "@mui/icons-material/Add";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Snackbar from "@mui/material/Snackbar";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AppAPI, { resolveAssetUrl } from "../API";
import { setAdminError, setAdminLoading, setAdminResource } from "../State/slices/adminSlice";
import { AdminCard, AdminEmpty, AdminPage, AdminPageHeader } from "../Components/Admin/adminUi";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const emptyCategory = { name: "", slug: "", description: "", image_url: "", sort_order: 0, is_active: true };
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const fetchCategories = (dispatch) => {
  dispatch(setAdminLoading(true));
  try {
    AppAPI.adminCategories.get()
      .then((result) => dispatch(setAdminResource({ resource: "categories", items: result.data?.categories || [] })))
      .catch((requestError) => dispatch(setAdminError(requestError.message)));
  } catch (requestError) {
    dispatch(setAdminError(requestError.message));
  }
};

export default function AdminCategories() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const { categories, loading, error } = useSelector((state) => state.admin);
  const imageInputRef = useRef(null);
  const [form, setForm] = useState(emptyCategory);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  useEffect(() => { fetchCategories(dispatch); }, [dispatch, refreshVersion]);
  useEffect(() => {
    if (!imagePreview.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)),
    [categories],
  );

  const closeDialog = () => {
    setOpen(false);
    setEditingId(null);
    setSlugEdited(false);
    setForm(emptyCategory);
    setSelectedImage(null);
    setImagePreview("");
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyCategory);
    setSlugEdited(false);
    setSelectedImage(null);
    setImagePreview("");
    setOpen(true);
  };

  const edit = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      image_url: category.image_url || "",
      sort_order: category.sort_order ?? 0,
      is_active: Boolean(category.is_active),
    });
    setSelectedImage(null);
    setImagePreview(category.image_url ? resolveAssetUrl(category.image_url) : "");
    setSlugEdited(true);
    setOpen(true);
  };

  const chooseImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setNoticeError(true);
      setNotice("Choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setNoticeError(true);
      setNotice("Collection images must be 5 MB or smaller.");
      return;
    }
    setNotice("");
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (selectedImage) {
      setSelectedImage(null);
      setImagePreview(form.image_url ? resolveAssetUrl(form.image_url) : "");
      return;
    }
    setForm((current) => ({ ...current, image_url: "" }));
    setImagePreview("");
  };

  const setName = (name) => {
    setForm((current) => ({ ...current, name, slug: slugEdited ? current.slug : slugify(name) }));
  };

  const submit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const slug = form.slug.trim();
    const duplicateName = categories.some((category) => String(category.id) !== String(editingId) && category.name.trim().toLowerCase() === name.toLowerCase());
    const duplicateSlug = categories.some((category) => String(category.id) !== String(editingId) && category.slug.trim().toLowerCase() === slug.toLowerCase());
    if (!name || !slug) {
      setNoticeError(true);
      setNotice("Name and web address are required.");
      return;
    }
    if (duplicateName || duplicateSlug) {
      setNoticeError(true);
      setNotice(duplicateName ? "A collection with this name already exists." : "This web address is already in use.");
      return;
    }

    const payload = { ...form, name, slug, sort_order: Number(form.sort_order) || 0 };
    let requestBody = payload;
    if (selectedImage) {
      requestBody = new FormData();
      Object.entries(payload).forEach(([field, value]) => {
        requestBody.append(field, String(value ?? ""));
      });
      requestBody.append("image", selectedImage);
    }
    setSaving(true);
    try {
      const request = editingId
        ? AppAPI.updateCategory.put({ id: editingId }, requestBody)
        : AppAPI.insertCategory.post(undefined, requestBody);
      request.then((result) => {
        const saved = result.data?.category;
        if (saved && editingId) {
          dispatch(setAdminResource({ resource: "categories", items: categories.map((item) => String(item.id) === String(saved.id) ? saved : item) }));
        } else {
          fetchCategories(dispatch);
        }
        closeDialog();
        setNoticeError(false);
        setNotice(editingId ? "Collection updated." : "Collection added.");
      }).catch((requestError) => {
        setNoticeError(true);
        setNotice(requestError.message);
      }).finally(() => setSaving(false));
    } catch (requestError) {
      setSaving(false);
      setNoticeError(true);
      setNotice(requestError.message);
    }
  };

  const remove = () => {
    if (!deleteTarget) return;
    try {
      AppAPI.deleteCategory.delete({ id: deleteTarget.id })
        .then(() => {
          setDeleteTarget(null);
          fetchCategories(dispatch);
          setNoticeError(false);
          setNotice("Collection deleted.");
        })
        .catch((requestError) => {
          setDeleteTarget(null);
          setNoticeError(true);
          setNotice(requestError.message);
        });
    } catch (requestError) {
      setNoticeError(true);
      setNotice(requestError.message);
    }
  };

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Collections"
        description="The weaves shown across the storefront. A collection can only be deleted once no sarees belong to it."
        action={<Button onClick={openAdd} startIcon={<AddIcon />} variant="contained" sx={{ height: 45, px: "22px", fontSize: 17, fontWeight: 500, "& .MuiButton-startIcon": { mr: "22px" } }}>Add collection</Button>}
      />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{error}</Alert>}

      <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
        {loading && !categories.length ? (
          <Box sx={{ p: "25px" }}>{[0, 1, 2, 3].map((row) => <Box key={row} sx={{ height: 76, display: "flex", alignItems: "center", borderBottom: `1px solid ${adminColors.border}` }}><Box sx={{ width: "45%", height: 18, bgcolor: "#F1EAE0" }} /></Box>)}</Box>
        ) : sortedCategories.length ? (
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", minWidth: 720, borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  {["Collection", "Sarees", "Order", "Visible", "Actions"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${adminColors.border}`, textAlign: heading === "Actions" ? "right" : "left", color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                </Box>
              </Box>
              <tbody>
                {sortedCategories.map((category) => {
                  const productCount = Number(category.product_count || 0);
                  return (
                    <Box component="tr" key={category.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}` }}>
                        <Typography sx={{ fontSize: 17, fontWeight: 500, color: adminColors.ink }}>{category.name}</Typography>
                        <Typography sx={{ mt: "4px", fontSize: 14, color: adminColors.muted }}>/{category.slug}</Typography>
                      </Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17 }}>{productCount}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17 }}>{Number(category.sort_order || 0)}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase" }}>{category.is_active ? "Visible" : "Hidden"}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, textAlign: "right", whiteSpace: "nowrap" }}>
                        <Box sx={{ display: "inline-flex", alignItems: "center", gap: "20px" }}>
                          <Box component="button" type="button" onClick={() => edit(category)} sx={{ border: 0, p: 0, bgcolor: "transparent", color: adminColors.ink, fontSize: 14, letterSpacing: "0.05em", cursor: "pointer" }}>Edit</Box>
                          <Tooltip title={productCount > 0 ? "Move or delete its sarees first" : ""}>
                            <span>
                              <Box component="button" type="button" onClick={() => setDeleteTarget(category)} disabled={productCount > 0} sx={{ border: 0, p: 0, bgcolor: "transparent", color: adminColors.muted, fontSize: 14, letterSpacing: "0.05em", cursor: productCount > 0 ? "default" : "pointer", opacity: productCount > 0 ? 0.4 : 1 }}>
                                Delete
                              </Box>
                            </span>
                          </Tooltip>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </tbody>
            </Box>
          </Box>
        ) : <AdminEmpty>No collections found.</AdminEmpty>}
      </AdminCard>

      <Dialog open={open} onClose={closeDialog} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { maxWidth: 640, bgcolor: adminColors.page, p: { xs: "22px", sm: "30px" }, borderRadius: "4px" } } }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: "24px" }}>
          <Typography component="h2" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 30, fontWeight: 500, color: adminColors.ink }}>
            {editingId ? "Edit collection" : "Add collection"}
          </Typography>
          <Box component="button" type="button" aria-label="Close dialog" onClick={closeDialog} sx={{ border: 0, bgcolor: "transparent", color: adminColors.muted, fontSize: 24, cursor: "pointer" }}>×</Box>
        </Box>
        <Box component="form" onSubmit={submit} sx={{ display: "grid", gap: "24px" }}>
          <TextField autoFocus required label="Name" value={form.name} onChange={(event) => setName(event.target.value)} />
          <TextField required label="Web address" value={form.slug} onChange={(event) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: slugify(event.target.value) })); }} />
          <TextField label="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} multiline minRows={4} />
          <Box>
            <Typography sx={{ mb: "10px", color: adminColors.ink, fontSize: 15, fontWeight: 500 }}>Collection image</Typography>
            {imagePreview ? (
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                <Box component="img" src={imagePreview} alt={`${form.name || "Collection"} preview`} sx={{ width: 120, height: 150, objectFit: "cover", border: `1px solid ${adminColors.border}`, bgcolor: "#fff" }} />
                <Button type="button" onClick={removeImage} variant="outlined" sx={{ color: adminColors.ink, borderColor: adminColors.border }}>Remove image</Button>
              </Box>
            ) : (
              <Button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                startIcon={<AddPhotoAlternateOutlinedIcon />}
                variant="outlined"
                sx={{ minHeight: 48, color: adminColors.ink, borderColor: adminColors.border }}
              >
                Upload image
              </Button>
            )}
            <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={chooseImage} />
            <Typography sx={{ mt: "8px", color: adminColors.muted, fontSize: 13 }}>JPG, PNG or WEBP. Maximum file size 5 MB.</Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
            <TextField label="Display order" type="number" value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: event.target.value }))} sx={{ width: 280, maxWidth: "65%" }} />
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography sx={{ fontSize: 17, color: adminColors.ink }}>Visible</Typography>
              <Switch checked={Boolean(form.is_active)} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} slotProps={{ input: { "aria-label": "Visible on storefront" } }} />
            </Box>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: "4px" }}>
            <Button type="submit" variant="contained" disabled={saving} sx={{ width: 167, height: 45, fontSize: 17, fontWeight: 600 }}>
              {saving ? "Saving…" : "Save collection"}
            </Button>
          </Box>
        </Box>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <Box sx={{ p: "28px", bgcolor: "#fff" }}>
          <Typography component="h2" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 30 }}>Delete collection</Typography>
          <Typography sx={{ mt: "12px", color: adminColors.muted, fontSize: 17 }}>Delete {deleteTarget?.name}? This cannot be undone.</Typography>
          <Box sx={{ mt: "28px", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <Button onClick={() => setDeleteTarget(null)} variant="outlined" sx={{ color: adminColors.ink, borderColor: adminColors.border }}>Cancel</Button>
            <Button onClick={remove} variant="contained" color="error" disabled={loading}>Delete</Button>
          </Box>
        </Box>
      </Dialog>

      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity={noticeError ? "error" : "success"} sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>
          {notice}
        </Alert>
      </Snackbar>
    </AdminPage>
  );
}
