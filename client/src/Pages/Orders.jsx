import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import AccountPageShell, { AccountEmptyState } from "../Components/AccountPageShell";
import { ACCOUNT_COLORS, ACCOUNT_SANS, ACCOUNT_SERIF } from "../Components/accountDesign";
import { replaceOrder, setOrders, setOrdersError, setOrdersLoading } from "../State/slices/ordersSlice";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function formatDate(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "Date unavailable";
}

export default function Orders() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.orders);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    dispatch(setOrdersLoading(true));
    AppAPI.getMyOrders.get()
      .then((result) => {
        if (active) dispatch(setOrders(result.data?.orders || []));
      })
      .catch((requestError) => {
        if (active) dispatch(setOrdersError(requestError.message));
      });
    return () => { active = false; };
  }, [dispatch, refreshVersion]);

  const cancelOrder = async (id) => {
    setCancellingId(id);
    try {
      const result = await AppAPI.cancelOrder.put(undefined, { id });
      if (result.data?.order) dispatch(replaceOrder(result.data.order));
    } catch (requestError) {
      dispatch(setOrdersError(requestError.message));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <AccountPageShell
      active="My orders"
      title="My orders"
      description="Every order you have placed with GSILKS."
    >
      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 0 }}>{error}</Alert>}
      {loading && !items.length ? (
        <Box role="status" sx={{ minHeight: 308, border: `1px dashed ${ACCOUNT_COLORS.border}`, display: "grid", placeItems: "center" }}>
          <Typography sx={{ color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 16 }}>Loading your orders…</Typography>
        </Box>
      ) : !items.length ? (
        <AccountEmptyState
          title="No orders yet"
          description="Your first saree is waiting in the catalogue."
          action={{ label: "Browse sarees", to: "/shop" }}
        />
      ) : (
        <Box sx={{ borderTop: `1px solid ${ACCOUNT_COLORS.border}` }}>
          {items.map((order) => {
            const canCancel = !["CANCELLED", "DELIVERED", "SHIPPED"].includes(order.order_status)
              && order.payment_status !== "PAID";
            return (
              <Box key={order.id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2.5, flexWrap: "wrap", py: 2.5, borderBottom: `1px solid ${ACCOUNT_COLORS.border}` }}>
                <Box>
                  <Typography sx={{ color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SERIF, fontSize: 23, lineHeight: 1.2 }}>
                    {order.order_number}
                  </Typography>
                  <Typography sx={{ mt: 0.75, color: ACCOUNT_COLORS.body, fontFamily: ACCOUNT_SANS, fontSize: 14 }}>
                    {formatDate(order.created_at)} · {String(order.order_status || "Processing").toLocaleLowerCase().replace(/\b\w/g, (letter) => letter.toLocaleUpperCase())}
                  </Typography>
                  <Typography sx={{ mt: 0.5, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SANS, fontSize: 15, fontWeight: 500 }}>
                    {money(order.total_amount)}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
                  <Button component={RouterLink} to={`/orders/${order.id}`} variant="outlined" sx={{ minHeight: 42, borderRadius: 0, borderColor: ACCOUNT_COLORS.border, color: ACCOUNT_COLORS.ink, fontFamily: ACCOUNT_SANS, textTransform: "none", "&:hover": { borderColor: ACCOUNT_COLORS.maroon, bgcolor: "transparent" } }}>
                    View order
                  </Button>
                  {canCancel && (
                    <Button disabled={cancellingId === order.id} onClick={() => cancelOrder(order.id)} sx={{ minHeight: 42, color: ACCOUNT_COLORS.maroon, fontFamily: ACCOUNT_SANS, textTransform: "none" }}>
                      {cancellingId === order.id ? "Cancelling…" : "Cancel order"}
                    </Button>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </AccountPageShell>
  );
}
