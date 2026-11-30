import { useCallback, useEffect, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AccountPageShell, { AccountEmptyState } from "../Components/AccountPageShell";
import { ACCOUNT_COLORS, ACCOUNT_SANS, ACCOUNT_SERIF, accountPrimaryButtonSx } from "../Components/accountDesign";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const blankAddress = {
  label: "Home", full_name: "", phone: "", line1: "", line2: "",
  city: "", state: "", pincode: "", is_default: false,
};

const addressFields = [
  ["label", "Address label"], ["full_name", "Full name"], ["phone", "Phone"],
  ["line1", "Address line 1"], ["line2", "Address line 2 (optional)"],
  ["city", "City"], ["state", "State"], ["pincode", "PIN code"],
];

const textFieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "transparent",
    fontFamily: ACCOUNT_SANS,
    "& fieldset": { borderColor: ACCOUNT_COLORS.border },
    "&:hover fieldset, &.Mui-focused fieldset": { borderColor: ACCOUNT_COLORS.maroon },
  },
  "& .MuiInputLabel-root": { fontFamily: ACCOUNT_SANS },
};

export default function Addresses() {
  const refreshVersion = usePageRefresh();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(blankAddress);
  const [editingId, setEditingId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAddresses = useCallback(() => {
    setLoading(true);
    AppAPI.getAddresses.get()
      .then((result) => setAddresses(result.data?.addresses || []))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { Promise.resolve().then(loadAddresses); }, [loadAddresses, refreshVersion]);

  const openNewAddress = () => {
    setEditingId(null);
    setForm({ ...blankAddress });
    setError("");
    setNotice("");
    setDialogOpen(true);
  };

  const edit = (address) => {
    setEditingId(address.id);
    setForm(Object.fromEntries(Object.keys(blankAddress).map((field) => [field, address[field] ?? blankAddress[field]])));
    setError("");
    setNotice("");
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setEditingId(null);
    setForm({ ...blankAddress });
  };

  const save = (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const request = editingId
      ? AppAPI.updateAddress.put({ id: editingId }, form)
      : AppAPI.createAddress.post(undefined, form);
    request
      .then((result) => {
        setAddresses(result.data?.addresses || []);
        setDialogOpen(false);
        setEditingId(null);
        setForm({ ...blankAddress });
        setNotice("Address saved.");
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setSaving(false));
  };

  const remove = (address) => {
    if (!window.confirm(`Delete the ${address.label || "selected"} address?`)) return;
    setError("");
    AppAPI.deleteAddress.delete({ id: address.id })
      .then((result) => setAddresses(result.data?.addresses || []))
      .catch((requestError) => setError(requestError.message));
  };

  const addButton = (
    <Button startIcon={<AddIcon />} onClick={openNewAddress} sx={{ ...accountPrimaryButtonSx, minWidth: { sm: 186 }, mt: { xs: 0, sm: 0.5 } }}>
      Add address
    </Button>
  );

  return (
    <>
      <AccountPageShell
        active="Address book"
        title="Address book"
        description="Saved delivery addresses for faster checkout."
        actions={addButton}
      >
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2, borderRadius: 0 }}>{error}</Alert>}
        {notice && <Alert severity="success" onClose={() => setNotice("")} sx={{ mb: 2, borderRadius: 0 }}>{notice}</Alert>}
        {loading ? (
          <Box role="status" sx={{ minHeight: 232, border: `1px dashed ${ACCOUNT_COLORS.border}`, display: "grid", placeItems: "center" }}>
            <Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS }}>Loading saved addresses…</Typography>
          </Box>
        ) : !addresses.length ? (
          <AccountEmptyState
            title="No addresses saved"
            description="Add one now, or save one during checkout."
          />
        ) : (
          <Box sx={{ borderTop: `1px solid ${ACCOUNT_COLORS.border}` }}>
            {addresses.map((address) => (
              <Box key={address.id} sx={{ py: 2.5, borderBottom: `1px solid ${ACCOUNT_COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
                <Box>
                  <Typography sx={{ color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 23 }}>
                    {address.label}{address.is_default ? " · Default" : ""}
                  </Typography>
                  <Typography sx={{ mt: 0.75, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 15 }}>
                    {address.full_name} · {address.phone}
                  </Typography>
                  <Typography sx={{ mt: 0.5, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 14, lineHeight: 1.6 }}>
                    {[address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(", ")}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", gap: 1 }}>
                  <Button onClick={() => edit(address)} sx={{ color: ACCOUNT_COLORS.maroon, fontFamily: ACCOUNT_SANS, textTransform: "none" }}>Edit</Button>
                  <Button onClick={() => remove(address)} sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, textTransform: "none" }}>Delete</Button>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </AccountPageShell>

      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 0, bgcolor: ACCOUNT_COLORS.page, boxShadow: "none", border: `1px solid ${ACCOUNT_COLORS.border}` } }}
      >
        <Box component="form" onSubmit={save}>
          <DialogTitle sx={{ px: { xs: 2.5, sm: 4 }, pt: 3, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 30 }}>
            {editingId ? "Edit address" : "Add address"}
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 2.5, sm: 4 }, pb: 1 }}>
            {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2, borderRadius: 0 }}>{error}</Alert>}
            <Grid container spacing={2} sx={{ pt: 1 }}>
              {addressFields.map(([field, label]) => (
                <Grid key={field} size={{ xs: 12, sm: field === "line1" || field === "line2" ? 12 : 6 }}>
                  <TextField
                    fullWidth
                    label={label}
                    required={field !== "line2"}
                    value={form[field]}
                    onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                    sx={textFieldSx}
                  />
                </Grid>
              ))}
              <Grid size={12}>
                <FormControlLabel
                  control={<Checkbox checked={Boolean(form.is_default)} onChange={(event) => setForm((current) => ({ ...current, is_default: event.target.checked }))} sx={{ color: ACCOUNT_COLORS.body, "&.Mui-checked": { color: ACCOUNT_COLORS.maroon } }} />}
                  label={<Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 14 }}>Make this my default address</Typography>}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 4 }, pb: 3, pt: 1 }}>
            <Button onClick={closeDialog} disabled={saving} sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, textTransform: "none" }}>Cancel</Button>
            <Button type="submit" disabled={saving} sx={accountPrimaryButtonSx}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Save address"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
