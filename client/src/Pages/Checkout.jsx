import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import { resetCart, setCart } from "../State/slices/cartSlice";
import { addOrder, setOrdersError, setOrdersLoading } from "../State/slices/ordersSlice";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const initialShipping = {
  shipping_name: "", shipping_phone: "", shipping_address_line1: "", shipping_address_line2: "",
  shipping_city: "", shipping_state: "", shipping_postal_code: "", shipping_country: "India",
};

const addressToShipping = (address) => ({
  shipping_name: address.full_name || "",
  shipping_phone: address.phone || "",
  shipping_address_line1: address.line1 || "",
  shipping_address_line2: address.line2 || "",
  shipping_city: address.city || "",
  shipping_state: address.state || "",
  shipping_postal_code: address.pincode || "",
  shipping_country: address.country || "India",
});

const addressPayload = (shipping) => ({
  label: "Checkout address",
  full_name: shipping.shipping_name,
  phone: shipping.shipping_phone,
  line1: shipping.shipping_address_line1,
  line2: shipping.shipping_address_line2,
  city: shipping.shipping_city,
  state: shipping.shipping_state,
  pincode: shipping.shipping_postal_code,
  is_default: false,
});

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function Checkout() {
  const refreshVersion = usePageRefresh();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [shipping, setShipping] = useState(initialShipping);
  const [addresses, setAddresses] = useState([]);
  const [settings, setSettings] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState("new");
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("stripe");
  const [error, setError] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [loading, setLoading] = useState(false);
  const { items, grandTotal } = useSelector((state) => state.cart);
  const hasInitializedShipping = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      AppAPI.getStoreSettings.get(),
      AppAPI.getAddresses.get(),
    ])
      .then(([settingsResult, addressResult]) => {
        if (!active) return;
        const storeSettings = settingsResult.data?.settings;
        const savedAddresses = addressResult.data?.addresses || [];
        setSettings(storeSettings || null);
        setAddresses(savedAddresses);
        const defaultAddress = savedAddresses.find((address) => Number(address.is_default)) || savedAddresses[0];
        if (!hasInitializedShipping.current) {
          if (defaultAddress) {
            setSelectedAddress(String(defaultAddress.id));
            setShipping(addressToShipping(defaultAddress));
          }
          hasInitializedShipping.current = true;
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
      AppAPI.getCart.get()
        .then((result) => {
          if (active) dispatch(setCart(result.data?.cart || { items: [], grandTotal: 0, itemCount: 0 }));
        })
        .catch((requestError) => { if (active) setError(requestError.message); });
      return () => { active = false; };
  }, [dispatch, refreshVersion]);

  const subtotal = useMemo(() => Number(grandTotal || 0), [grandTotal]);
  const shippingFee = Number(settings?.free_shipping_threshold) > 0
    && subtotal >= Number(settings.free_shipping_threshold)
    ? 0
    : Number(settings?.shipping_fee || 0);
  const total = subtotal + shippingFee;
  const whatsappDigits = String(settings?.whatsapp_number || "").replace(/\D/g, "");

  const selectAddress = (event) => {
    const addressId = event.target.value;
    setSelectedAddress(addressId);
    const address = addresses.find((item) => String(item.id) === addressId);
    setShipping(address ? addressToShipping(address) : initialShipping);
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    dispatch(setOrdersLoading(true));
    try {
      if (saveAddress && selectedAddress === "new") {
        const addressResult = await AppAPI.createAddress.post(undefined, addressPayload(shipping));
        const savedAddresses = addressResult.data?.addresses || [];
        setAddresses(savedAddresses);
        setSaveAddress(false);
      }

      const requestData = { shipping, notes: "" };
      if (paymentMethod === "stripe") {
        const result = await AppAPI.createStripeCheckout.post(undefined, requestData);
        const { order, session } = result.data || {};
        if (!order?.id || !session?.url) throw new Error("The secure payment session could not be opened.");
        dispatch(addOrder(order));
        dispatch(resetCart());
        window.location.assign(session.url);
        return;
      }

      const result = await AppAPI.createOrder.post(undefined, { ...requestData, paymentMethod: "whatsapp" });
      const order = result.data?.order;
      if (!order?.id) throw new Error("The order was created but its details could not be loaded.");
      dispatch(addOrder(order));
      dispatch(resetCart());
      navigate(`/order/${encodeURIComponent(order.order_number)}?payment=whatsapp`);
    } catch (requestError) {
      setError(requestError.message);
      dispatch(setOrdersError(requestError.message));
    } finally {
      setLoading(false);
      dispatch(setOrdersLoading(false));
    }
  };

  return <>
    <Navbar />
    <Box sx={{ px: { xs: 3, md: 8 }, py: 6, bgcolor: "#F6F2EA", minHeight: "65vh" }}>
      <Typography component="h1" sx={{ fontFamily: "var(--font-heading, Georgia, serif)", color: "#5C1620", fontSize: 36, mb: 3 }}>Checkout</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!items.length && <Alert severity="info" sx={{ mb: 2 }}>Your bag is empty.</Alert>}
      {loadingData && <Typography sx={{ mb: 2 }}>Loading checkout details…</Typography>}
      {!loadingData && !settings && <Alert severity="error" sx={{ mb: 2 }}>Store delivery settings are unavailable. Checkout is disabled until they can be loaded.</Alert>}
      {!loadingData && settings && <Box component="form" onSubmit={submitOrder} sx={{ maxWidth: 900, display: "grid", gridTemplateColumns: { xs: "1fr", md: "3fr 2fr" }, gap: 4 }}>
        <Box>
          {addresses.length > 0 && <>
            <Typography component="h2" variant="h6" sx={{ mb: 1 }}>Delivery address</Typography>
            <RadioGroup value={selectedAddress} onChange={selectAddress} sx={{ mb: 2 }}>
              {addresses.map((address) => <FormControlLabel
                key={address.id}
                value={String(address.id)}
                control={<Radio />}
                label={`${address.label || "Saved address"} — ${address.full_name}, ${address.line1}, ${address.city}`}
              />)}
              <FormControlLabel value="new" control={<Radio />} label="Enter a new address" />
            </RadioGroup>
          </>}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
            {Object.entries(initialShipping).map(([field]) => <TextField
              key={field}
              required={!field.endsWith("line2")}
              label={field.replace("shipping_", "").replaceAll("_", " ")}
              value={shipping[field] || ""}
              onChange={(event) => setShipping((current) => ({ ...current, [field]: event.target.value }))}
              disabled={selectedAddress !== "new"}
              sx={field.includes("address_line") ? { gridColumn: "1 / -1" } : undefined}
            />)}
          </Box>
          {selectedAddress === "new" && <FormControlLabel
            sx={{ mt: 1 }}
            control={<Checkbox checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} />}
            label="Save this address to my account"
          />}
          <Typography component="h2" variant="h6" sx={{ mt: 3, mb: 1 }}>Payment method</Typography>
          <RadioGroup value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
            <FormControlLabel value="stripe" control={<Radio />} label="Pay online securely" />
            <FormControlLabel value="whatsapp" control={<Radio />} label="Confirm order via WhatsApp (payment arranged with the store)" disabled={!whatsappDigits} />
          </RadioGroup>
          {!whatsappDigits && <Typography variant="body2" color="text.secondary">WhatsApp ordering is unavailable until the store configures its contact number.</Typography>}
        </Box>
        <Box sx={{ bgcolor: "#fff", p: 3, alignSelf: "start" }}>
          <Typography component="h2" variant="h6" sx={{ mb: 2 }}>Order summary</Typography>
          <Typography sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}><span>Subtotal</span><span>{money(subtotal)}</span></Typography>
          <Typography sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}><span>Delivery</span><span>{shippingFee ? money(shippingFee) : "Free"}</span></Typography>
          <Typography sx={{ display: "flex", justifyContent: "space-between", fontWeight: 700, borderTop: "1px solid #ddd", pt: 2, mt: 2 }}><span>Total</span><span>{money(total)}</span></Typography>
          <Button type="submit" disabled={loading || !items.length || loadingData || !settings || (paymentMethod === "whatsapp" && !whatsappDigits)} fullWidth variant="contained" sx={{ mt: 3, bgcolor: "#5C1620" }}>
            {loading ? "Processing…" : paymentMethod === "stripe" ? "Continue to secure payment" : "Place order & WhatsApp"}
          </Button>
        </Box>
      </Box>}
    </Box>
    <Footer />
  </>;
}
