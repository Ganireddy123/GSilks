import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AppAPI from "../API";
import { AdminCard, AdminPage, AdminPageHeader } from "../Components/Admin/adminUi";
import { cardLabelSx } from "../Components/Admin/adminUiStyles";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const contactFields = [
  ["brand_name", "Store name"],
  ["whatsapp_number", "WhatsApp number"],
  ["support_email", "Support email"],
  ["support_phone", "Phone"],
  ["instagram_url", "Instagram URL"],
  ["announcement", "Announcement strip"],
];
const shippingFields = [
  ["shipping_fee", "Shipping fee (₹)", "number", "Set 0 for free shipping within India."],
  ["free_shipping_threshold", "Free shipping above (₹)", "number", "Set 0 to always charge the fee above."],
  ["order_prefix", "Order number prefix", "text", "Example: GS-251128-AB12"],
  ["tagline", "Tagline"],
];
const policyFields = [
  ["shipping_policy", "Shipping & delivery policy"],
  ["return_policy", "Returns & refunds policy"],
  ["privacy_policy", "Privacy policy"],
  ["terms_text", "Terms of service"],
];

function SettingField({ field, label, value, onChange, helper, type = "text", multiline = false, rows = 1, placeholder }) {
  const id = `store-setting-${field}`;
  return (
    <Box>
      <Typography component="label" htmlFor={id} sx={{ display: "block", mb: "10px", color: adminColors.ink, fontSize: 17, fontWeight: 500 }}>
        {label}
      </Typography>
      <TextField
        id={id}
        fullWidth
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={onChange}
        multiline={multiline}
        minRows={multiline ? rows : undefined}
        slotProps={{ htmlInput: type === "number" ? { min: 0, step: "0.01" } : undefined }}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: multiline ? "auto" : 45,
            bgcolor: "#fff",
            alignItems: multiline ? "flex-start" : "center",
          },
          "& textarea": { resize: "vertical", minHeight: multiline ? 138 : undefined, fontSize: 17 },
          "& input": { fontSize: 17 },
        }}
      />
      {helper && <Typography sx={{ mt: "8px", color: adminColors.muted, fontSize: 14 }}>{helper}</Typography>}
    </Box>
  );
}

export default function AdminSettings() {
  const refreshVersion = usePageRefresh();
  const [form, setForm] = useState({});
  const hasUnsavedChanges = useRef(false);
  const hasLoadedSettings = useRef(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (refreshVersion > 0 && hasLoadedSettings.current && hasUnsavedChanges.current) return undefined;
    let active = true;
    AppAPI.getStoreSettings.get()
      .then((result) => {
        if (active) {
          setForm(result.data?.settings || {});
          hasLoadedSettings.current = true;
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  const setField = (field) => (event) => {
    hasUnsavedChanges.current = true;
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };
  const save = (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    AppAPI.updateStoreSettings.put(undefined, form)
      .then((result) => {
        setForm(result.data?.settings || form);
        hasUnsavedChanges.current = false;
        setNotice("Settings saved");
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setSaving(false));
  };

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Store"
        title="Settings"
        description="These details appear across the storefront, on order confirmations and on your policy pages. Nothing here is invented for you — enter your real details."
      />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{error}</Alert>}
      {loading ? (
        <Box sx={{ mt: "40px", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: "40px" }}>
          {[0, 1].map((card) => <AdminCard key={card} sx={{ p: "30px" }}><Skeleton animation={false} height={26} width="35%" />{[0, 1, 2, 3, 4].map((field) => <Skeleton key={field} animation={false} height={62} sx={{ mt: "18px" }} />)}</AdminCard>)}
        </Box>
      ) : (
        <Box component="form" onSubmit={save}>
          <Box sx={{ mt: "40px", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: "40px", alignItems: "stretch" }}>
            <AdminCard sx={{ p: "30px", display: "flex", flexDirection: "column", gap: "28px" }}>
              <Typography sx={cardLabelSx}>Contact</Typography>
              {contactFields.map(([field, label]) => (
                <SettingField
                  key={field}
                  field={field}
                  label={label}
                  value={form[field]}
                  onChange={setField(field)}
                  placeholder={field === "whatsapp_number" ? "+91 98765 43210" : field === "instagram_url" ? "https://instagram.com/..." : ""}
                  helper={field === "whatsapp_number" ? "Used for order confirmation links and the contact page." : undefined}
                />
              ))}
              <SettingField field="brand_story" label="Brand story" value={form.brand_story} onChange={setField("brand_story")} multiline rows={3} />
            </AdminCard>

            <AdminCard sx={{ p: "30px", display: "flex", flexDirection: "column", gap: "28px" }}>
              <Typography sx={cardLabelSx}>Shipping &amp; orders</Typography>
              {shippingFields.map(([field, label, type, helper]) => (
                <Box key={field}>
                  <SettingField field={field} label={label} type={type || "text"} value={form[field]} onChange={setField(field)} helper={helper} />
                  {field === "order_prefix" && (
                    <Typography sx={{ mt: "8px", color: adminColors.muted, fontSize: 14 }}>
                      Preview: {form.order_prefix || ""}251128-AB12
                    </Typography>
                  )}
                </Box>
              ))}
            </AdminCard>
          </Box>

          <AdminCard sx={{ mt: "40px", p: "30px" }}>
            <Typography sx={cardLabelSx}>Policies</Typography>
            <Typography sx={{ mb: "30px", maxWidth: 850, color: adminColors.muted, fontSize: 17, lineHeight: 1.5 }}>
              These are shown on your storefront policy pages. Leave a field empty and the page will say the policy is not published yet, rather than showing invented terms.
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: "25px" }}>
              {policyFields.map(([field, label]) => (
                <SettingField key={field} field={field} label={label} value={form[field]} onChange={setField(field)} multiline rows={5} />
              ))}
            </Box>
          </AdminCard>
          <Button type="submit" variant="contained" disabled={saving} sx={{ mt: "40px", width: 192, height: 55, fontSize: 17, fontWeight: 600 }}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </Box>
      )}

      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity="success" sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
      </Snackbar>
    </AdminPage>
  );
}
