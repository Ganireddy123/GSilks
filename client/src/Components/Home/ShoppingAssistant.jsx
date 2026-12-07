import { useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useSelector } from "react-redux";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AppAPI, { resolveAssetUrl } from "../../API";

const STARTER_PROMPTS = [
  "Show sarees under ₹5,000",
  "Find red sarees",
  "Shipping and returns",
  "How do I care for silk?",
];

function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function getProductImage(product) {
  let images = product.images;
  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [];
    }
  }
  return resolveAssetUrl((Array.isArray(images) ? images[0] : "") || product.image_url || product.image);
}

function ProductResult({ product }) {
  const image = getProductImage(product);
  const stock = Number(product.stock_quantity ?? product.stock);
  const productPath = `/product/${encodeURIComponent(product.slug || product.id)}`;

  return (
    <Box sx={{ display: "flex", gap: 1.25, p: 1, border: "1px solid var(--color-border)", bgcolor: "#fff" }}>
      <Box
        component={RouterLink}
        to={productPath}
        aria-label={`View ${product.name}`}
        sx={{ width: 64, height: 82, flexShrink: 0, bgcolor: "var(--color-cream)" }}
      >
        {image && !image.includes("example.com") && (
          <Box component="img" src={image} alt="" loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          component={RouterLink}
          to={productPath}
          sx={{
            display: "block",
            color: "var(--color-ink)",
            fontFamily: "var(--font-heading)",
            fontSize: 17,
            lineHeight: 1.15,
            textDecoration: "none",
            "&:hover": { color: "var(--color-maroon)" },
          }}
        >
          {product.name}
        </Typography>
        <Typography sx={{ mt: 0.35, color: "var(--color-muted)", fontSize: 11 }}>
          {product.fabric || product.material || product.category_name || "Silk saree"}
        </Typography>
        <Typography sx={{ mt: 0.45, color: "var(--color-maroon)", fontSize: 13, fontWeight: 600 }}>
          {formatPrice(product.price)}
        </Typography>
        {Number(product.compare_at_price || product.original_price || 0) > Number(product.price || 0) && (
          <Typography sx={{ color: "var(--color-muted)", fontSize: 10, textDecoration: "line-through" }}>
            {formatPrice(product.compare_at_price || product.original_price)}
          </Typography>
        )}
        <Typography sx={{ color: stock > 0 ? "#426b43" : "var(--color-muted)", fontSize: 10 }}>
          {stock > 0 ? "In stock" : "Currently sold out"}
        </Typography>
        <Button
          component={RouterLink}
          to={productPath}
          size="small"
          sx={{ mt: 0.25, minWidth: 0, p: 0, color: "var(--color-maroon)", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em" }}
        >
          View details
        </Button>
      </Box>
    </Box>
  );
}

function AssistantMessage({ message, isLoggedIn }) {
  const isAssistant = message.role === "assistant";
  const isOrderQuestion = isAssistant && /\b(order|track|tracking)\b/i.test(message.text || "");
  const orderLink = isLoggedIn ? "/orders" : "/login";

  return (
    <Box sx={{ display: "flex", justifyContent: isAssistant ? "flex-start" : "flex-end", gap: 1, alignItems: "flex-start" }}>
      {isAssistant && (
        <Avatar sx={{ width: 28, height: 28, bgcolor: "var(--color-maroon)", color: "var(--color-ivory)" }}>
          <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
        </Avatar>
      )}
      <Box sx={{ maxWidth: "88%", minWidth: 0 }}>
        {message.text && (
          <Box
            sx={{
              px: 1.5,
              py: 1.1,
              borderRadius: isAssistant ? "0 12px 12px 12px" : "12px 0 12px 12px",
              bgcolor: isAssistant ? "#fff" : "var(--color-maroon)",
              color: isAssistant ? "var(--color-ink)" : "#fff",
              boxShadow: "0 2px 12px rgba(34,24,18,.06)",
            }}
          >
            <Typography sx={{ whiteSpace: "pre-line", fontSize: 13, lineHeight: 1.55 }}>
              {message.text}
            </Typography>
          </Box>
        )}
        {isOrderQuestion && (
          <Button
            component={RouterLink}
            to={orderLink}
            size="small"
            variant="outlined"
            sx={{ mt: 1, borderColor: "var(--color-gold)", color: "var(--color-maroon)", fontSize: 10, textTransform: "none" }}
          >
            {isLoggedIn ? "View my orders" : "Sign in to view orders"}
          </Button>
        )}
        {message.products?.length > 0 && (
          <Box sx={{ display: "grid", gap: 1, mt: message.text ? 1 : 0 }}>
            {message.products.map((product) => <ProductResult key={product.id || product.slug} product={product} />)}
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default function ShoppingAssistant() {
  const isLoggedIn = useSelector((state) => Boolean(state.auth.token));
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      text: "Namaste! I'm GSILKS AI. I can help you explore sarees, check live product details, and answer questions about shopping with GSILKS.",
    },
  ]);
  const messageCounter = useRef(1);
  const messageEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const appendMessage = (message) => {
    messageCounter.current += 1;
    setMessages((current) => [...current, { id: messageCounter.current, ...message }]);
  };

  const handleSend = async (value = input) => {
    const message = value.trim();
    if (!isLoggedIn || !message || busy) return;
    setInput("");
    const history = messages
      .filter((entry) => ["user", "assistant"].includes(entry.role) && typeof entry.text === "string")
      .slice(-8)
      .map(({ role, text }) => ({ role, text: text.slice(0, 500) }));

    appendMessage({ role: "user", text: message });
    setBusy(true);

    try {
      const result = await AppAPI.chatMessage.post(undefined, { message, history });
      const data = result.data || {};
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The assistant returned an empty response.");
      }
      appendMessage({
        role: "assistant",
        text: data.reply,
        products: Array.isArray(data.products) ? data.products : [],
      });
    } catch (error) {
      appendMessage({
        role: "assistant",
        text: `I couldn't get a response from the GSILKS assistant. ${error.message || "Please try again shortly."}`,
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  return (
    <>
      {(!open || !isLoggedIn) && (
        <Fab
          component={isLoggedIn ? "button" : RouterLink}
          to={isLoggedIn ? undefined : "/login"}
          color="primary"
          aria-label={isLoggedIn ? "Open GSILKS AI shopping assistant" : "Sign in to access GSILKS AI"}
          onClick={isLoggedIn ? () => setOpen(true) : undefined}
          sx={{
            position: "fixed",
            zIndex: (theme) => theme.zIndex.tooltip,
            right: { xs: 16, sm: 24 },
            bottom: { xs: 16, sm: 24 },
            width: 58,
            height: 58,
            bgcolor: "var(--color-maroon)",
            color: "var(--color-ivory)",
            boxShadow: "0 8px 26px rgba(67,9,23,.32)",
            "&:hover": { bgcolor: "#641426" },
          }}
        >
          <ChatBubbleOutlineIcon />
        </Fab>
      )}

      <Drawer
        anchor="right"
        open={open && isLoggedIn}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: "100%", sm: 400 },
              maxWidth: "100vw",
              height: "100dvh",
              bgcolor: "var(--color-ivory)",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 2, py: 1.7, bgcolor: "#fff" }}>
          <Avatar sx={{ width: 38, height: 38, bgcolor: "var(--color-maroon)", color: "var(--color-ivory)" }}>
            <AutoAwesomeOutlinedIcon sx={{ fontSize: 19 }} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ color: "var(--color-ink)", fontFamily: "var(--font-heading)", fontSize: 21, lineHeight: 1.1 }}>
              GSILKS AI
            </Typography>
            <Typography sx={{ mt: 0.35, color: "var(--color-muted)", fontSize: 10, letterSpacing: "0.08em" }}>
              Saree shopping assistant
            </Typography>
          </Box>
          <IconButton aria-label="Close chat" onClick={() => setOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider />

        <Box
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
          sx={{ flex: 1, overflowY: "auto", px: 1.75, py: 2, display: "flex", flexDirection: "column", gap: 1.75 }}
        >
          {messages.map((message) => (
            <AssistantMessage key={message.id} message={message} isLoggedIn={isLoggedIn} />
          ))}
          {busy && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "var(--color-muted)" }}>
              <CircularProgress size={16} sx={{ color: "var(--color-gold)" }} />
              <Typography sx={{ fontSize: 12 }}>Checking the live GSILKS catalogue…</Typography>
            </Box>
          )}
          <div ref={messageEndRef} />
        </Box>

        {messages.length === 1 && (
          <Box sx={{ px: 1.75, pb: 1.25 }}>
            <Typography sx={{ mb: 0.9, color: "var(--color-muted)", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Try asking
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {STARTER_PROMPTS.map((prompt) => (
                <Chip
                  key={prompt}
                  label={prompt}
                  onClick={() => handleSend(prompt)}
                  disabled={busy}
                  variant="outlined"
                  size="small"
                  sx={{
                    borderColor: "var(--color-border)",
                    color: "var(--color-maroon)",
                    bgcolor: "#fff",
                    fontSize: 10,
                  }}
                />
              ))}
            </Box>
          </Box>
        )}

        <Divider />
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            handleSend();
          }}
          sx={{ display: "flex", alignItems: "flex-end", gap: 1, p: 1.5, bgcolor: "#fff" }}
        >
          <TextField
            inputRef={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about sarees or shopping…"
            inputProps={{ "aria-label": "Message GSILKS AI", maxLength: 500 }}
            multiline
            maxRows={4}
            fullWidth
            size="small"
            disabled={busy}
            sx={{
              "& .MuiOutlinedInput-root": { borderRadius: 1, bgcolor: "var(--color-ivory)", fontSize: 13 },
            }}
          />
          <IconButton
            type="submit"
            aria-label="Send message"
            disabled={!input.trim() || busy}
            sx={{
              width: 42,
              height: 42,
              flexShrink: 0,
              bgcolor: "var(--color-maroon)",
              color: "#fff",
              "&:hover": { bgcolor: "#641426" },
              "&.Mui-disabled": { bgcolor: "var(--color-border)", color: "var(--color-muted)" },
            }}
          >
            <SendIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      </Drawer>
    </>
  );
}
