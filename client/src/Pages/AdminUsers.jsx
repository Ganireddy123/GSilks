import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { replaceAdminUser, setAdminError, setAdminLoading, setAdminResource } from "../State/slices/adminSlice";
import AppAPI from "../API";
import { AdminCard, AdminPage, AdminPageHeader, AdminEmpty } from "../Components/Admin/adminUi";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const dateLabel = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
};

const fetchUsers = (dispatch) => {
  dispatch(setAdminLoading(true));
  try {
    AppAPI.adminUsers.get()
      .then((result) => dispatch(setAdminResource({ resource: "users", items: result.data?.users || [] })))
      .catch((requestError) => dispatch(setAdminError(requestError.message)));
  } catch (requestError) {
    dispatch(setAdminError(requestError.message));
  }
};

export default function AdminUsers() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const { users, loading, error } = useSelector((state) => state.admin);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  useEffect(() => { fetchUsers(dispatch); }, [dispatch, refreshVersion]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const visibleUsers = useMemo(() => users.filter((user) => {
    const search = debouncedQuery;
    return !search || [user.name, user.email].some((value) => String(value || "").toLowerCase().includes(search));
  }), [users, debouncedQuery]);

  const changeOrdering = (user, canOrder) => {
    const optimistic = { ...user, can_order: canOrder };
    dispatch(replaceAdminUser(optimistic));
    try {
      AppAPI.restrictCustomerOrdering.patch({ id: user.id }, { can_order: canOrder })
        .then((result) => {
          dispatch(replaceAdminUser(result.data?.user || optimistic));
          setNoticeError(false);
          setNotice(canOrder ? "Ordering access restored." : "Ordering access restricted.");
        })
        .catch((requestError) => {
          dispatch(replaceAdminUser(user));
          setNoticeError(true);
          setNotice(requestError.message);
        });
    } catch (requestError) {
      dispatch(replaceAdminUser(user));
      setNoticeError(true);
      setNotice(requestError.message);
    }
  };

  const changeStatus = (user, isActive) => {
    const optimistic = { ...user, is_active: isActive };
    dispatch(replaceAdminUser(optimistic));
    try {
      AppAPI.adminUpdateUserStatus.put(undefined, { id: user.id, is_active: isActive })
        .then((result) => {
          dispatch(replaceAdminUser(result.data?.user || optimistic));
          setNoticeError(false);
          setNotice(isActive ? "Customer account activated." : "Customer account deactivated.");
        })
        .catch((requestError) => {
          dispatch(replaceAdminUser(user));
          setNoticeError(true);
          setNotice(requestError.message);
        });
    } catch (requestError) {
      dispatch(replaceAdminUser(user));
      setNoticeError(true);
      setNotice(requestError.message);
    }
  };

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="People"
        title="Customers"
        description="Everyone with an account. Restricting a customer stops them placing new orders in the store; their existing orders and account access stay as they are."
      />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{error}</Alert>}
      <TextField
        fullWidth
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name or email"
        inputProps={{ "aria-label": "Search by name or email" }}
        sx={{ mt: "30px", width: { xs: "100%", sm: 480 }, "& .MuiOutlinedInput-root": { bgcolor: "transparent", height: 50 } }}
      />

      <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
        {loading && !users.length ? (
          <Box sx={{ p: "25px" }}>{[0, 1, 2, 3, 4].map((row) => <Box key={row} sx={{ height: 76, display: "flex", alignItems: "center", borderBottom: `1px solid ${adminColors.border}` }}><Box sx={{ width: "45%", height: 18, bgcolor: "#F1EAE0" }} /></Box>)}</Box>
        ) : !visibleUsers.length ? (
          <AdminEmpty>{users.length ? "No customers match this search." : "No customers found."}</AdminEmpty>
        ) : (
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", minWidth: 850, borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  {["Customer", "Role", "Joined", "Orders", "Paid", "Ordering"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${adminColors.border}`, textAlign: heading === "Ordering" ? "right" : "left", color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                </Box>
              </Box>
              <tbody>
                {visibleUsers.map((user) => {
                  const isAdmin = user.role === "ADMIN";
                  const isOrdering = user.can_order !== false && user.can_order !== 0 && user.can_order !== "0";
                  return (
                    <Box component="tr" key={user.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}` }}>
                        <Typography sx={{ fontSize: 17, fontWeight: 500 }}>{user.name || "—"}</Typography>
                        <Typography sx={{ mt: "4px", fontSize: 14, color: adminColors.muted }}>{user.email}</Typography>
                      </Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17 }}>
                        {isAdmin ? "Admin" : "Customer"}
                        {!isAdmin && (
                          <Box component="button" type="button" onClick={() => changeStatus(user, !user.is_active)} sx={{ display: "block", mt: "5px", p: 0, border: 0, bgcolor: "transparent", color: user.is_active ? adminColors.muted : adminColors.error, fontSize: 12, cursor: "pointer", textDecoration: "underline" }}>
                            {user.is_active ? "Deactivate account" : "Activate account"}
                          </Box>
                        )}
                      </Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17, whiteSpace: "nowrap" }}>{dateLabel(user.created_at)}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17 }}>{Number(user.order_count || 0)}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17, whiteSpace: "nowrap" }}>{money(user.lifetime_paid)}</Box>
                      <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, textAlign: "right", whiteSpace: "nowrap" }}>
                        {!isAdmin && (
                          <Box sx={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
                            <Typography sx={{ fontSize: 12, letterSpacing: "0.15em", color: adminColors.muted }}>
                              {isOrdering ? "ACTIVE" : "RESTRICTED"}
                            </Typography>
                            <Switch
                              checked={isOrdering}
                              onChange={(event) => changeOrdering(user, event.target.checked)}
                              inputProps={{ "aria-label": `${isOrdering ? "Restrict" : "Allow"} ordering for ${user.name || user.email}` }}
                            />
                          </Box>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </tbody>
            </Box>
          </Box>
        )}
      </AdminCard>
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity={noticeError ? "error" : "success"} sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
      </Snackbar>
    </AdminPage>
  );
}
