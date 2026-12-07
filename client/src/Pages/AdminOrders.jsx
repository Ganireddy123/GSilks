import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import { replaceAdminOrder, setAdminError, setAdminLoading, setAdminResource } from "../State/slices/adminSlice";
import AppAPI, { resolveAssetUrl } from "../API";
import { AdminCard, AdminEmpty, AdminPage, AdminPageHeader } from "../Components/Admin/adminUi";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"];
const STATUS_LABELS = {
  PENDING: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  SHIPPED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
const PAYMENT_LABELS = { PENDING: "Awaiting payment", PAID: "Paid", REFUNDED: "Refunded", FAILED: "Failed" };
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const dateLabel = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
};
const fetchOrders = (dispatch) => {
  dispatch(setAdminLoading(true));
  try {
    AppAPI.adminGetOrders.get()
      .then((result) => dispatch(setAdminResource({ resource: "orders", items: result.data?.orders || [] })))
      .catch((requestError) => dispatch(setAdminError(requestError.message)));
  } catch (requestError) {
    dispatch(setAdminError(requestError.message));
  }
};

function OrderStatus({ status }) {
  const color = status === "CANCELLED" ? adminColors.error : adminColors.muted;
  return <Typography component="span" sx={{ color, fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase" }}>{STATUS_LABELS[status] || status || "—"}</Typography>;
}

function PaymentStatus({ status }) {
  const color = status === "PAID" ? adminColors.green : status === "PENDING" || status === "FAILED" ? adminColors.error : adminColors.muted;
  return <Typography component="span" sx={{ color, fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase" }}>{PAYMENT_LABELS[status] || status || "—"}</Typography>;
}

export default function AdminOrders() {
  const refreshVersion = usePageRefresh();
  const { id: orderId } = useParams();
  const dispatch = useDispatch();
  const { orders, loading, error } = useSelector((state) => state.admin);
  const [detailRecord, setDetailRecord] = useState(null);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [refunding, setRefunding] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => { fetchOrders(dispatch); }, [dispatch, refreshVersion]);

  useEffect(() => {
    if (!orderId) return undefined;
    let active = true;
    AppAPI.adminGetOrder.get({ id: orderId })
      .then((result) => { if (active) setDetailRecord({ id: String(orderId), data: result.data?.order || null, error: "" }); })
      .catch((requestError) => { if (active) setDetailRecord({ id: String(orderId), data: null, error: requestError.message }); });
    return () => { active = false; };
  }, [orderId, refreshVersion]);

  const detailState = orderId
    ? detailRecord?.id === String(orderId) ? detailRecord : { id: String(orderId), data: null, error: "", loading: true }
    : null;
  const detail = detailState?.data || null;

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter && order.order_status !== statusFilter) return false;
      if (paymentFilter && order.payment_status !== paymentFilter) return false;
      if (!needle) return true;
      return [order.order_number, order.customer_name, order.customer_email, order.customer_phone, order.shipping_phone]
        .some((value) => String(value || "").toLowerCase().includes(needle));
    });
  }, [orders, query, statusFilter, paymentFilter]);

  const applyOrderUpdate = (updated) => {
    if (!updated) return;
    dispatch(replaceAdminOrder(updated));
    setDetailRecord((current) => current && String(current.id) === String(updated.id)
      ? { ...current, data: updated }
      : current);
  };

  const updateStatus = async (status) => {
    if (!detail) return;
    const note = window.prompt("Add an optional note for this status change:", "");
    if (note === null) return;
    setActionError("");
    try {
      const result = await AppAPI.adminUpdateOrderStatus.put(undefined, { id: detail.id, status, note });
      applyOrderUpdate(result.data?.order || { ...detail, order_status: status });
      setNotice(`Order marked ${STATUS_LABELS[status] || status.toLowerCase()}.`);
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const updatePayment = async (paymentStatus) => {
    if (!detail) return;
    const note = window.prompt(`Add an optional note for marking this payment ${paymentStatus.toLowerCase()}:`, "");
    if (note === null) return;
    setActionError("");
    try {
      const result = await AppAPI.updatePaymentStatus.put(undefined, { id: detail.id, payment_status: paymentStatus, note });
      applyOrderUpdate(result.data?.order || { ...detail, payment_status: paymentStatus });
      setNotice(paymentStatus === "PAID" ? "Payment confirmed." : `Payment marked ${paymentStatus.toLowerCase()}.`);
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const refund = async () => {
    if (!detail) return;
    setRefunding(true);
    setActionError("");
    try {
      const result = await AppAPI.refundStripeOrder.post({ id: detail.id });
      applyOrderUpdate(result.data?.order || { ...detail, payment_status: "REFUNDED" });
      setNotice("Refund processed.");
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setRefunding(false);
    }
  };

  const phone = detail?.customer_phone || detail?.shipping_phone || "";
  const whatsappNumber = String(phone).replace(/\D/g, "");
  const address = detail && [
    detail.shipping_address_line1,
    detail.shipping_address_line2,
    detail.shipping_city,
    detail.shipping_state,
    detail.shipping_postal_code,
    detail.shipping_country,
  ].filter(Boolean).join(", ");
  const detailTitle = detail?.order_number || detail?.id || orderId;
  const orderTotals = detail ? [
    ["Subtotal", detail.subtotal],
    ["Shipping", detail.shipping_fee],
  ].filter(([, value]) => value !== undefined && value !== null) : [];

  if (orderId) {
    const nextStatus = {
      PENDING: "CONFIRMED",
      CONFIRMED: "PACKED",
      PACKED: "SHIPPED",
      SHIPPED: "DELIVERED",
    }[detail?.order_status];
    return (
      <AdminPage>
        <Box component={Link} to="/admin/orders" sx={{ color: adminColors.muted, fontSize: 13, letterSpacing: "0.15em", textDecoration: "none", textTransform: "uppercase", "&:hover": { color: adminColors.maroon } }}>
          ‹ All orders
        </Box>
        <AdminPageHeader eyebrow="Fulfilment" title={`Order ${detailTitle}`} />
        {(error || actionError || detailState?.error) && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{actionError || detailState?.error || error}</Alert>}
        {detailState?.loading ? (
          <Box sx={{ mt: "30px" }}><Skeleton animation={false} height={180} /><Skeleton animation={false} height={250} sx={{ mt: 2 }} /></Box>
        ) : detail ? (
          <>
            <Box sx={{ mt: "30px", display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: "30px" }}>
              <AdminCard sx={{ p: "30px" }}>
                <Typography sx={{ mb: "20px", color: adminColors.muted, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase" }}>Customer &amp; delivery</Typography>
                <Typography sx={{ fontSize: 17, fontWeight: 500 }}>{detail.customer_name || "—"}</Typography>
                <Typography sx={{ mt: "6px", color: adminColors.muted, fontSize: 15 }}>{detail.customer_email || "—"}</Typography>
                <Typography sx={{ mt: "6px", color: adminColors.muted, fontSize: 15 }}>{phone || "—"}</Typography>
                <Typography sx={{ mt: "20px", color: adminColors.ink, fontSize: 17, lineHeight: 1.6 }}>{address || "No delivery address provided."}</Typography>
                {detail.notes && <Typography sx={{ mt: "20px", color: adminColors.muted, fontSize: 15 }}>Notes: {detail.notes}</Typography>}
              </AdminCard>
              <AdminCard sx={{ p: "30px" }}>
                <Typography sx={{ mb: "20px", color: adminColors.muted, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase" }}>Order summary</Typography>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: "12px", borderBottom: `1px solid ${adminColors.border}` }}>
                  <Typography sx={{ color: adminColors.muted }}>Order date</Typography>
                  <Typography>{dateLabel(detail.created_at)}</Typography>
                </Box>
                {orderTotals.map(([label, value]) => (
                  <Box key={label} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: "12px", borderBottom: `1px solid ${adminColors.border}` }}>
                    <Typography sx={{ color: adminColors.muted }}>{label}</Typography>
                    <Typography>{money(value)}</Typography>
                  </Box>
                ))}
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: "12px", borderBottom: `1px solid ${adminColors.border}` }}>
                  <Typography sx={{ color: adminColors.muted }}>Payment</Typography>
                  <PaymentStatus status={detail.payment_status} />
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: "12px" }}>
                  <Typography sx={{ fontWeight: 500 }}>Total</Typography>
                  <Typography sx={{ fontWeight: 500 }}>{money(detail.total_amount)}</Typography>
                </Box>
              </AdminCard>
            </Box>
            <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
              <Typography sx={{ px: "30px", pt: "28px", pb: "18px", color: adminColors.muted, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase" }}>Items</Typography>
              {detail.items?.length ? detail.items.map((item) => {
                const imageUrl = item.image_url ? resolveAssetUrl(item.image_url) : "";
                const productName = item.product_name || "Ordered product";
                return (
                  <Box key={item.id} sx={{ px: "30px", py: "18px", borderTop: `1px solid ${adminColors.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: "16px", minWidth: 0, flex: 1 }}>
                      {imageUrl ? (
                        <Box
                          component="button"
                          type="button"
                          onClick={() => setPreviewImage({ src: imageUrl, alt: productName })}
                          aria-label={`View larger image of ${productName}`}
                          sx={{
                            display: "block",
                            p: 0,
                            border: 0,
                            bgcolor: "transparent",
                            lineHeight: 0,
                            cursor: "zoom-in",
                            "&:focus-visible": { outline: `2px solid ${adminColors.gold}`, outlineOffset: 3 },
                          }}
                        >
                          <Box
                            component="img"
                            src={imageUrl}
                            alt={productName}
                            loading="lazy"
                            sx={{ width: 72, height: 90, display: "block", objectFit: "cover", bgcolor: "#F1EAE0" }}
                          />
                        </Box>
                      ) : (
                        <Box sx={{ width: 72, height: 90, flexShrink: 0, display: "grid", placeItems: "center", bgcolor: "#F1EAE0", color: adminColors.muted, textAlign: "center", fontSize: 11 }}>
                          Image unavailable
                        </Box>
                      )}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 17 }}>{productName}</Typography>
                        <Typography sx={{ mt: "4px", color: adminColors.muted, fontSize: 14 }}>Quantity: {item.quantity}</Typography>
                      </Box>
                    </Box>
                    <Typography sx={{ fontSize: 17, whiteSpace: "nowrap" }}>{money(item.line_total ?? item.subtotal)}</Typography>
                  </Box>
                );
              }) : <AdminEmpty>No items found for this order.</AdminEmpty>}
            </AdminCard>
            <Dialog
              open={Boolean(previewImage)}
              onClose={() => setPreviewImage(null)}
              maxWidth="lg"
              fullWidth
              aria-label={previewImage ? `Image preview: ${previewImage.alt}` : "Product image preview"}
              PaperProps={{ sx: { position: "relative", m: { xs: 1, sm: 3 }, bgcolor: "#1A1512", borderRadius: 0 } }}
            >
              {previewImage && (
                <>
                  <IconButton
                    onClick={() => setPreviewImage(null)}
                    aria-label="Close image preview"
                    sx={{ position: "absolute", top: 8, right: 8, zIndex: 1, color: "#fff", bgcolor: "rgba(26, 21, 18, 0.65)", "&:hover": { bgcolor: "rgba(26, 21, 18, 0.85)" } }}
                  >
                    <CloseIcon />
                  </IconButton>
                  <Box
                    component="img"
                    src={previewImage.src}
                    alt={previewImage.alt}
                    sx={{ display: "block", width: "100%", maxHeight: "85vh", objectFit: "contain" }}
                  />
                </>
              )}
            </Dialog>
            <Box sx={{ mt: "30px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
              {detail.payment_status === "PENDING" && detail.payment_method !== "stripe" && <Button onClick={() => updatePayment("PAID")} variant="contained" sx={{ height: 45, px: "20px" }}>Confirm payment</Button>}
              {whatsappNumber && <Button component="a" href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" variant="outlined" sx={{ height: 45, px: "20px", color: adminColors.ink, borderColor: adminColors.border }}>WhatsApp customer</Button>}
              {nextStatus && <Button onClick={() => updateStatus(nextStatus)} variant="outlined" sx={{ height: 45, px: "20px", color: adminColors.ink, borderColor: adminColors.border }}>Mark {STATUS_LABELS[nextStatus]}</Button>}
              {detail.order_status !== "CANCELLED" && detail.order_status !== "DELIVERED" && <Button onClick={() => updateStatus("CANCELLED")} variant="outlined" color="error" sx={{ height: 45, px: "20px" }}>Cancel order</Button>}
              {detail.payment_status === "PAID" && detail.payment_method === "stripe" && <Button onClick={refund} disabled={refunding} variant="outlined" color="error" sx={{ height: 45, px: "20px" }}>{refunding ? "Refunding…" : "Refund payment"}</Button>}
            </Box>
          </>
        ) : (
          <AdminCard sx={{ mt: "30px" }}><AdminEmpty>Order not found.</AdminEmpty></AdminCard>
        )}
        <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
          <Alert onClose={() => setNotice("")} severity="success" sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
        </Snackbar>
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Fulfilment"
        title="Orders"
        description="Review new orders, confirm payment after WhatsApp, and move each order through packing and dispatch."
      />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{error}</Alert>}
      <Box component="form" onSubmit={(event) => { event.preventDefault(); setQuery(queryInput); }} sx={{ mt: "30px", display: "flex", alignItems: "center", gap: "10px 15px", flexWrap: "wrap" }}>
        <Box component="input" type="search" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Order number, name or phone" aria-label="Search order number, name or phone" sx={{ width: { xs: "100%", sm: 360 }, height: 50, boxSizing: "border-box", px: "16px", color: adminColors.ink, fontFamily: '"Inter", Arial, sans-serif', fontSize: 17, border: `1px solid ${adminColors.border}`, bgcolor: "transparent", outline: "none", "&::placeholder": { color: "#7B706A" } }} />
        <Button type="submit" variant="outlined" sx={{ width: { xs: "100%", sm: 100 }, height: 50, color: adminColors.ink, borderColor: adminColors.border, fontSize: 17 }}>Search</Button>
        <Box component="select" aria-label="Filter by order status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} sx={{ width: { xs: "100%", sm: 212 }, height: 50, boxSizing: "border-box", px: "16px", color: adminColors.ink, fontFamily: '"Inter", Arial, sans-serif', fontSize: 17, border: `1px solid ${adminColors.border}`, bgcolor: "transparent" }}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
        </Box>
        <Box component="select" aria-label="Filter by payment status" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} sx={{ width: { xs: "100%", sm: 212 }, height: 50, boxSizing: "border-box", px: "16px", color: adminColors.ink, fontFamily: '"Inter", Arial, sans-serif', fontSize: 17, border: `1px solid ${adminColors.border}`, bgcolor: "transparent" }}>
          <option value="">All payments</option>
          {["PENDING", "PAID", "REFUNDED"].map((status) => <option key={status} value={status}>{PAYMENT_LABELS[status]}</option>)}
        </Box>
      </Box>
      {actionError && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, bgcolor: "#fff", color: adminColors.error }}>{actionError}</Alert>}
      <AdminCard sx={{ mt: "30px", overflow: "hidden" }}>
        {loading && !orders.length ? (
          <Box sx={{ p: "25px" }}>{[0, 1, 2, 3].map((row) => <Skeleton key={row} animation={false} height={76} />)}</Box>
        ) : !rows.length ? (
          <AdminEmpty sx={{ minHeight: 126, display: "grid", placeItems: "center", boxSizing: "border-box" }}>No orders match these filters.</AdminEmpty>
        ) : (
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", minWidth: 1050, borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  {["Order", "Customer", "Date", "Total", "Payment", "Status", "Actions"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${adminColors.border}`, textAlign: heading === "Actions" ? "right" : "left", color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                </Box>
              </Box>
              <tbody>
                {rows.map((order) => (
                  <Box component="tr" key={order.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17, fontWeight: 500, whiteSpace: "nowrap" }}>{order.order_number || order.id}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}` }}>
                      <Typography sx={{ fontSize: 17 }}>{order.customer_name || order.customer_email || "—"}</Typography>
                      <Typography sx={{ mt: "4px", color: adminColors.muted, fontSize: 14 }}>{order.customer_phone || order.shipping_phone || "—"}</Typography>
                    </Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17, whiteSpace: "nowrap" }}>{dateLabel(order.created_at)}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17, whiteSpace: "nowrap" }}>{money(order.total_amount)}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, whiteSpace: "nowrap" }}><PaymentStatus status={order.payment_status} /></Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, whiteSpace: "nowrap" }}><OrderStatus status={order.order_status} /></Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, textAlign: "right" }}>
                      <Box component={Link} to={`/admin/orders/${order.id}`} sx={{ color: adminColors.ink, fontSize: 13, letterSpacing: "0.15em", textDecoration: "none", textTransform: "uppercase", "&:hover": { color: adminColors.maroon } }}>View</Box>
                    </Box>
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
        )}
      </AdminCard>
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Alert onClose={() => setNotice("")} severity="success" sx={{ bgcolor: adminColors.ink, color: "#fff", borderRadius: 0 }}>{notice}</Alert>
      </Snackbar>
    </AdminPage>
  );
}
