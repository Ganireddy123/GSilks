import { useCallback, useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AppAPI from "../API";
import { AdminCard, AdminEmpty, AdminPage, AdminPageHeader } from "../Components/Admin/adminUi";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const dateLabel = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
};
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function AdminSubscribers() {
  const refreshVersion = usePageRefresh();
  const [subscribers, setSubscribers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback((query = "") => {
    setLoading(true);
    setError("");
    AppAPI.getSubscribers.get(query ? { search: query } : undefined)
      .then((result) => setSubscribers(result.data?.subscribers || []))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => load(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [load, search, refreshVersion]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return needle ? subscribers.filter((item) => item.email.toLowerCase().includes(needle)) : subscribers;
  }, [subscribers, search]);

  const exportCsv = () => {
    const csv = [
      ["Email", "Subscribed", "Status"].map(csvCell).join(","),
      ...filtered.map((item) => [item.email, dateLabel(item.created_at), "Active"].map(csvCell).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gsilks-subscribers.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    setNoticeError(false);
    setNotice(`${filtered.length} subscribers exported.`);
  };

  const remove = () => {
    if (!deleteTarget) return;
    AppAPI.deleteSubscriber.delete({ id: deleteTarget.id })
      .then(() => {
        setSubscribers((current) => current.filter((item) => item.id !== deleteTarget.id));
        setDeleteTarget(null);
        setNoticeError(false);
        setNotice("Subscriber removed.");
      })
      .catch((requestError) => {
        setDeleteTarget(null);
        setNoticeError(true);
        setNotice(requestError.message);
      });
  };

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Audience"
        title="Subscribers"
        description="People who signed up for updates from the storefront."
        action={<Button onClick={exportCsv} variant="outlined" disabled={!filtered.length} sx={{ height: 45, px: "20px", color: adminColors.ink, borderColor: adminColors.border, fontSize: 13, letterSpacing: "0.15em", textTransform: "uppercase" }}>Export CSV</Button>}
      />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{error}</Alert>}
      <TextField
        fullWidth
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search email"
        inputProps={{ "aria-label": "Search subscribers by email" }}
        sx={{ mt: "30px", width: { xs: "100%", sm: 480 }, "& .MuiOutlinedInput-root": { bgcolor: "transparent", height: 50 } }}
      />
      <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
        {loading ? (
          <Box sx={{ p: "25px" }}>{[0, 1, 2, 3].map((row) => <Box key={row} sx={{ height: 70, display: "flex", alignItems: "center", borderBottom: `1px solid ${adminColors.border}` }}><Box sx={{ width: "50%", height: 16, bgcolor: "#F1EAE0" }} /></Box>)}</Box>
        ) : !filtered.length ? (
          <AdminEmpty>No subscribers yet.</AdminEmpty>
        ) : (
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", minWidth: 720, borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  {["Email", "Subscribed", "Status", "Actions"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${adminColors.border}`, textAlign: heading === "Actions" ? "right" : "left", color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                </Box>
              </Box>
              <tbody>
                {filtered.map((subscriber) => (
                  <Box component="tr" key={subscriber.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17, fontWeight: 500 }}>{subscriber.email}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17, whiteSpace: "nowrap" }}>{dateLabel(subscriber.created_at)}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase" }}>Active</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, textAlign: "right" }}>
                      <Box component="button" type="button" onClick={() => setDeleteTarget(subscriber)} sx={{ border: 0, p: 0, bgcolor: "transparent", color: adminColors.muted, fontSize: 14, cursor: "pointer", "&:hover": { color: adminColors.error } }}>Delete</Box>
                    </Box>
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
        )}
      </AdminCard>
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <Box sx={{ p: "28px", bgcolor: "#fff" }}>
          <Typography component="h2" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 30 }}>Delete subscriber</Typography>
          <Typography sx={{ mt: "12px", color: adminColors.muted, fontSize: 17 }}>Remove {deleteTarget?.email} from the newsletter list?</Typography>
          <Box sx={{ mt: "28px", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <Button onClick={() => setDeleteTarget(null)} variant="outlined" sx={{ color: adminColors.ink, borderColor: adminColors.border }}>Cancel</Button>
            <Button onClick={remove} variant="contained" color="error">Delete</Button>
          </Box>
        </Box>
      </Dialog>
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity={noticeError ? "error" : "success"} sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
      </Snackbar>
    </AdminPage>
  );
}
