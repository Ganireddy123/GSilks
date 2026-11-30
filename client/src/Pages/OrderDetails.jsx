import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function OrderDetails() {
  const refreshVersion = usePageRefresh();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const paymentResult = searchParams.get("payment");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const orderRef = useRef(null);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    AppAPI.getStoreSettings.get()
      .then((result) => setSettings(result.data?.settings || {}))
      .catch((requestError) => setError(requestError.message));
  }, [refreshVersion]);

  useEffect(() => {
    let active = true;
    const loadOrder = () => AppAPI.getOrder.get({ id })
      .then((result) => {
        if (active) {
          const nextOrder = result.data?.order || null;
          orderRef.current = nextOrder;
          setOrder(nextOrder);
          setError("");
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message);
          setLoading(false);
        }
      });

    Promise.resolve().then(loadOrder);
    let attempts = 0;
    let refresh = null;
    if (paymentResult === "success") {
      refresh = window.setInterval(() => {
        if (orderRef.current?.payment_status === "PAID" || attempts >= 15) {
          window.clearInterval(refresh);
          return;
        }
        attempts += 1;
        loadOrder();
      }, 3000);
    }
    return () => {
      active = false;
      if (refresh) window.clearInterval(refresh);
    };
  }, [id, paymentResult, refreshVersion]);

  const cancelOrder = async () => {
    setCancelling(true);
    setError("");
    try {
      const result = await AppAPI.cancelOrder.put(undefined, { id: order.id, reason: "Cancelled by customer." });
      const nextOrder = result.data?.order || order;
      orderRef.current = nextOrder;
      setOrder(nextOrder);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCancelling(false);
    }
  };

  const whatsappDigits = String(settings?.whatsapp_number || "").replace(/\D/g, "");
  const whatsappMessage = order ? [
    "New GSilks order",
    `Order: ${order.order_number}`,
    "",
    "Items:",
    ...(order.items || []).map((item) => `- ${item.product_name} x ${item.quantity}: ${money(item.line_total ?? item.subtotal)}`),
    "",
    `Total: ${money(order.total_amount)}`,
    `Customer: ${order.shipping_name}`,
    `Phone: ${order.shipping_phone}`,
    `Delivery address: ${[
      order.shipping_address_line1, order.shipping_address_line2, order.shipping_city,
      order.shipping_state, order.shipping_postal_code, order.shipping_country,
    ].filter(Boolean).join(", ")}`,
  ].join("\n") : "";
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappMessage)}`
    : "";

  return <>
    <Navbar />
    <Box sx={{ px: { xs: 3, md: 8 }, py: 6, bgcolor: "#F6F2EA", minHeight: "65vh" }}>
      <Typography component={Link} to="/orders" sx={{ color: "#7A1F2B", textDecoration: "none" }}>Back to orders</Typography>
      {paymentResult === "success" && <Alert severity={order?.payment_status === "PAID" ? "success" : "info"} sx={{ mt: 2 }}>
        {order?.payment_status === "PAID" ? "Payment confirmed." : "Payment was submitted. Waiting for secure payment confirmation from the payment provider."}
      </Alert>}
      {paymentResult === "cancelled" && <Alert severity="warning" sx={{ mt: 2 }}>The payment page was closed. This order has not been marked paid.</Alert>}
      {paymentResult === "whatsapp" && <Box sx={{ mt: 2 }}>
        {whatsappUrl
          ? <Button component="a" href={whatsappUrl} target="_blank" rel="noreferrer" variant="contained" sx={{ bgcolor: "#5C1620" }}>Continue on WhatsApp</Button>
          : <Alert severity="info">WhatsApp ordering is unavailable until the store configures its contact number. Visit <Link to="/contact">Contact</Link> for current support information.</Alert>}
      </Box>}
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {loading && <Typography sx={{ mt: 3 }}>Loading order…</Typography>}
      {order && <>
        <Typography component="h1" sx={{ fontFamily: "var(--font-heading, Georgia, serif)", color: "#5C1620", fontSize: 36, mt: 3 }}>{order.order_number}</Typography>
        <Typography sx={{ mt: 1 }}>Order status: {order.order_status} · Payment status: {order.payment_status}</Typography>
        <Typography sx={{ mt: 2 }}>{order.shipping_name} · {order.shipping_phone}</Typography>
        <Typography>{order.shipping_address_line1}{order.shipping_address_line2 ? `, ${order.shipping_address_line2}` : ""}, {order.shipping_city}, {order.shipping_state} {order.shipping_postal_code}, {order.shipping_country}</Typography>
        {["PENDING", "CONFIRMED"].includes(order.order_status) && order.payment_status !== "PAID" && <Button onClick={cancelOrder} disabled={cancelling} color="error" variant="outlined" sx={{ mt: 2 }}>
          {cancelling ? "Cancelling…" : "Cancel order"}
        </Button>}
        <Box sx={{ mt: 4 }}>
          {order.items?.map((item) => <Box key={item.id} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 1.5, borderBottom: "1px solid #ddd" }}>
            <Typography>{item.product_name} × {item.quantity}</Typography>
            <Typography>{money(item.subtotal)}</Typography>
          </Box>)}
          <Typography sx={{ textAlign: "right", mt: 2 }}>Subtotal {money(order.subtotal)}</Typography>
          <Typography sx={{ textAlign: "right" }}>Delivery {Number(order.shipping_fee) ? money(order.shipping_fee) : "Free"}</Typography>
          <Typography sx={{ textAlign: "right", mt: 1 }} variant="h6">Total {money(order.total_amount)}</Typography>
        </Box>
        <Box component="section" sx={{ mt: 4 }}>
          <Typography component="h2" variant="h6" sx={{ mb: 1 }}>Order updates</Typography>
          {(order.status_events || []).map((event) => <Box key={event.id} sx={{ borderLeft: "2px solid #7A1F2B", pl: 2, py: 1, mb: 1 }}>
            <Typography fontWeight={600}>{event.status}</Typography>
            {event.note && <Typography color="text.secondary">{event.note}</Typography>}
            <Typography variant="caption" color="text.secondary">{new Date(event.created_at).toLocaleString()}</Typography>
          </Box>)}
        </Box>
      </>}
    </Box>
    <Footer />
  </>;
}
