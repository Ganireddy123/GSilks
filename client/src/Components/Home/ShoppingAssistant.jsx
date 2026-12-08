import { useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useSelector } from "react-redux";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import Fab from "@mui/material/Fab";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AppAPI, { resolveAssetUrl } from "../../API";

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "te", label: "తెలుగు" },
  { value: "hi", label: "हिन्दी" },
  { value: "ta", label: "தமிழ்" },
];

const CHAT_COPY = {
  en: {
    welcome: "Namaste! Welcome to GSILKS. I can help you explore our saree catalogue, prices, fabrics, and shopping policies.",
    prompts: ["Explore sarees", "Fabric types", "Price ranges", "New arrivals", "Wedding collections", "Shopping help"],
    placeholder: "Ask about sarees or shopping…",
    error: "The GSILKS assistant is temporarily unavailable. Please try again shortly.",
    stock: "In stock",
    soldOut: "Currently sold out",
    view: "View details",
    silkSaree: "Silk saree",
    thinking: "GSILKS AI is thinking…",
    waking: "Waking up the server, please wait…",
    translating: "Translating the conversation…",
    translationError: "I couldn't translate the previous messages. Please try changing the language again.",
    priceLabel: "Price",
    myOrders: "View my orders",
    loginOrders: "Sign in to view orders",
    retry: "Retry",
    errors: {
      CONFIG_MISSING: "The chatbot is not configured. Please contact GSILKS support.",
      CONFIG_INVALID: "The chatbot configuration is invalid. Please contact GSILKS support.",
      RATE_LIMITED: "Too many chat requests. Please wait a moment and retry.",
      UPSTREAM_ERROR: "The AI service could not complete this request. Please retry.",
      TIMEOUT: "The AI service took too long to respond. Please retry.",
      BAD_REQUEST: "The chat request was invalid. Please edit it and retry.",
      NETWORK_ERROR: "Could not connect to GSILKS. Check your connection and retry.",
    },
    suggestions: "Try asking",
  },
  te: {
    welcome: "నమస్కారం! GSILKS‌కు స్వాగతం. చీరలు, ధరలు, వస్త్ర రకాలు మరియు షాపింగ్ విధానాల గురించి సహాయం చేస్తాను.",
    prompts: ["చీరలు చూడండి", "వస్త్ర రకాలు", "ధరల శ్రేణి", "కొత్త చీరలు", "పెళ్లి కలెక్షన్లు", "షాపింగ్ సహాయం"],
    placeholder: "చీరలు లేదా షాపింగ్ గురించి అడగండి…",
    error: "GSILKS సహాయకుడు తాత్కాలికంగా అందుబాటులో లేడు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి.",
    stock: "స్టాక్‌లో ఉంది",
    soldOut: "ప్రస్తుతం స్టాక్‌లో లేదు",
    view: "వివరాలు చూడండి",
    silkSaree: "పట్టు చీర",
    thinking: "GSILKS AI సమాధానం ఇస్తోంది…",
    waking: "సర్వర్ మేల్కొంటోంది, దయచేసి వేచి ఉండండి…",
    translating: "సంభాషణను అనువదిస్తోంది…",
    translationError: "మునుపటి సందేశాలను అనువదించలేకపోయాను. భాషను మళ్లీ మార్చి ప్రయత్నించండి.",
    priceLabel: "ధర",
    myOrders: "నా ఆర్డర్లు చూడండి",
    loginOrders: "ఆర్డర్లు చూడటానికి సైన్ ఇన్ చేయండి",
    retry: "మళ్లీ ప్రయత్నించండి",
    errors: {
      CONFIG_MISSING: "చాట్‌బాట్ కాన్ఫిగర్ కాలేదు. GSILKS సపోర్ట్‌ను సంప్రదించండి.",
      CONFIG_INVALID: "చాట్‌బాట్ కాన్ఫిగరేషన్‌లో లోపం ఉంది. GSILKS సపోర్ట్‌ను సంప్రదించండి.",
      RATE_LIMITED: "చాలా చాట్ అభ్యర్థనలు వచ్చాయి. కొద్దిసేపు వేచి మళ్లీ ప్రయత్నించండి.",
      UPSTREAM_ERROR: "AI సేవ ఈ అభ్యర్థనను పూర్తి చేయలేకపోయింది. మళ్లీ ప్రయత్నించండి.",
      TIMEOUT: "AI సేవ సమాధానం ఇవ్వడానికి ఎక్కువ సమయం తీసుకుంది. మళ్లీ ప్రయత్నించండి.",
      BAD_REQUEST: "చాట్ అభ్యర్థన సరైనది కాదు. దాన్ని సరిచేసి మళ్లీ ప్రయత్నించండి.",
      NETWORK_ERROR: "GSILKS‌కు కనెక్ట్ కాలేకపోయాను. కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    },
    suggestions: "ఇలా అడగండి",
  },
  hi: {
    welcome: "नमस्ते! GSILKS में आपका स्वागत है। मैं साड़ियों, कीमतों, कपड़ों और खरीदारी नीतियों के बारे में मदद कर सकता हूँ।",
    prompts: ["साड़ियाँ देखें", "कपड़ों के प्रकार", "कीमतें", "नई साड़ियाँ", "शादी का संग्रह", "खरीदारी में मदद"],
    placeholder: "साड़ी या खरीदारी के बारे में पूछें…",
    error: "GSILKS सहायक अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद प्रयास करें।",
    stock: "स्टॉक में उपलब्ध",
    soldOut: "अभी स्टॉक में नहीं",
    view: "विवरण देखें",
    silkSaree: "रेशम की साड़ी",
    thinking: "GSILKS AI जवाब दे रहा है…",
    waking: "सर्वर शुरू हो रहा है, कृपया प्रतीक्षा करें…",
    translating: "बातचीत का अनुवाद हो रहा है…",
    translationError: "पिछले संदेशों का अनुवाद नहीं हो सका। कृपया भाषा फिर से बदलकर कोशिश करें।",
    priceLabel: "कीमत",
    myOrders: "मेरे ऑर्डर देखें",
    loginOrders: "ऑर्डर देखने के लिए साइन इन करें",
    retry: "फिर प्रयास करें",
    errors: {
      CONFIG_MISSING: "चैटबॉट कॉन्फ़िगर नहीं है। कृपया GSILKS सहायता से संपर्क करें।",
      CONFIG_INVALID: "चैटबॉट कॉन्फ़िगरेशन में समस्या है। कृपया GSILKS सहायता से संपर्क करें।",
      RATE_LIMITED: "बहुत अधिक चैट अनुरोध आए हैं। थोड़ी देर बाद फिर प्रयास करें।",
      UPSTREAM_ERROR: "AI सेवा यह अनुरोध पूरा नहीं कर सकी। कृपया फिर प्रयास करें।",
      TIMEOUT: "AI सेवा को जवाब देने में बहुत समय लगा। कृपया फिर प्रयास करें।",
      BAD_REQUEST: "चैट अनुरोध सही नहीं है। इसे ठीक करके फिर प्रयास करें।",
      NETWORK_ERROR: "GSILKS से कनेक्ट नहीं हो सका। कनेक्शन जाँचकर फिर प्रयास करें।",
    },
    suggestions: "पूछकर देखें",
  },
  ta: {
    welcome: "வணக்கம்! GSILKS-க்கு வரவேற்கிறோம். சேலைகள், விலைகள், துணி வகைகள் மற்றும் வாங்கும் முறைகள் பற்றி உதவுகிறேன்.",
    prompts: ["சேலைகளைப் பாருங்கள்", "துணி வகைகள்", "விலை வரம்பு", "புதிய வரவுகள்", "திருமணத் தொகுப்பு", "வாங்க உதவி"],
    placeholder: "சேலை அல்லது வாங்குதல் பற்றி கேளுங்கள்…",
    error: "GSILKS உதவியாளர் தற்காலிகமாக கிடைக்கவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.",
    stock: "கையிருப்பில் உள்ளது",
    soldOut: "தற்போது கையிருப்பில் இல்லை",
    view: "விவரங்களைப் பார்க்க",
    silkSaree: "பட்டுச் சேலை",
    thinking: "GSILKS AI பதிலளிக்கிறது…",
    waking: "சேவையகம் தொடங்குகிறது, காத்திருக்கவும்…",
    translating: "உரையாடல் மொழிபெயர்க்கப்படுகிறது…",
    translationError: "முந்தைய செய்திகளை மொழிபெயர்க்க முடியவில்லை. மொழியை மீண்டும் மாற்றி முயற்சிக்கவும்.",
    priceLabel: "விலை",
    myOrders: "எனது ஆர்டர்களைப் பார்க்க",
    loginOrders: "ஆர்டர்களைப் பார்க்க உள்நுழைக",
    retry: "மீண்டும் முயற்சி",
    errors: {
      CONFIG_MISSING: "சாட்பாட் அமைக்கப்படவில்லை. GSILKS ஆதரவைத் தொடர்புகொள்ளுங்கள்.",
      CONFIG_INVALID: "சாட்பாட் அமைப்பில் பிழை உள்ளது. GSILKS ஆதரவைத் தொடர்புகொள்ளுங்கள்.",
      RATE_LIMITED: "அதிக சாட் கோரிக்கைகள் வந்துள்ளன. சிறிது நேரம் கழித்து முயற்சிக்கவும்.",
      UPSTREAM_ERROR: "AI சேவையால் இந்தக் கோரிக்கையை முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      TIMEOUT: "AI சேவை பதிலளிக்க அதிக நேரம் எடுத்தது. மீண்டும் முயற்சிக்கவும்.",
      BAD_REQUEST: "சாட் கோரிக்கை சரியாக இல்லை. திருத்தி மீண்டும் முயற்சிக்கவும்.",
      NETWORK_ERROR: "GSILKS-ஐ இணைக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
    },
    suggestions: "இப்படிக் கேளுங்கள்",
  },
};

function getStoredLanguage() {
  try {
    const stored = window.localStorage.getItem("gsilks-chat-language");
    return LANGUAGE_OPTIONS.some((language) => language.value === stored) ? stored : "en";
  } catch {
    return "en";
  }
}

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

function ProductResult({ product, language }) {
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
          {product.fabric || product.material || product.category_name || CHAT_COPY[language].silkSaree}
        </Typography>
        <Typography sx={{ mt: 0.45, color: "var(--color-maroon)", fontSize: 13, fontWeight: 600 }}>
          {CHAT_COPY[language].priceLabel}: {formatPrice(product.price)}
        </Typography>
        {Number(product.compare_at_price || product.original_price || 0) > Number(product.price || 0) && (
          <Typography sx={{ color: "var(--color-muted)", fontSize: 10, textDecoration: "line-through" }}>
            {formatPrice(product.compare_at_price || product.original_price)}
          </Typography>
        )}
        <Typography sx={{ color: stock > 0 ? "#426b43" : "var(--color-muted)", fontSize: 10 }}>
          {stock > 0 ? CHAT_COPY[language].stock : CHAT_COPY[language].soldOut}
        </Typography>
        <Button
          component={RouterLink}
          to={productPath}
          size="small"
          sx={{ mt: 0.25, minWidth: 0, p: 0, color: "var(--color-maroon)", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em" }}
        >
          {CHAT_COPY[language].view}
        </Button>
      </Box>
    </Box>
  );
}

function AssistantMessage({ message, isLoggedIn, language, onRetry, canRetry }) {
  const isAssistant = message.role === "assistant";
  const isOrderQuestion = isAssistant && /\b(order|track|tracking)\b/i.test(message.sourceText || message.text || "");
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
            {isLoggedIn ? CHAT_COPY[language].myOrders : CHAT_COPY[language].loginOrders}
          </Button>
        )}
        {message.errorCode && message.retryText && canRetry && (
          <Button
            size="small"
            onClick={() => onRetry(message.id, message.retryText)}
            sx={{ mt: 0.5, color: "var(--color-maroon)", fontSize: 11, textTransform: "none" }}
          >
            {CHAT_COPY[language].retry}
          </Button>
        )}
        {message.products?.length > 0 && (
          <Box sx={{ display: "grid", gap: 1, mt: message.text ? 1 : 0 }}>
            {message.products.map((product) => (
              <ProductResult key={product.id || product.slug} product={product} language={language} />
            ))}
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
  const [waitingForServer, setWaitingForServer] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState("");
  const [language, setLanguage] = useState(getStoredLanguage);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      text: CHAT_COPY[getStoredLanguage()].welcome,
      sourceText: CHAT_COPY[getStoredLanguage()].welcome,
      sourceLanguage: getStoredLanguage(),
      language: getStoredLanguage(),
    },
  ]);
  const messageCounter = useRef(1);
  const messageEndRef = useRef(null);
  const inputRef = useRef(null);
  const sendingRef = useRef(false);
  const coldStartTimer = useRef(null);
  const copy = CHAT_COPY[language];

  useEffect(() => {
    try {
      window.localStorage.setItem("gsilks-chat-language", language);
    } catch {
      // Chat still works when browser storage is disabled.
    }
  }, [language]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, translating, waitingForServer]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => () => window.clearTimeout(coldStartTimer.current), []);

  const appendMessage = (message) => {
    messageCounter.current += 1;
    setMessages((current) => [...current, {
      id: messageCounter.current,
      ...message,
      sourceText: message.text,
      sourceLanguage: message.sourceLanguage || language,
    }]);
  };

  const handleSend = async (value = input, { appendUserMessage = true } = {}) => {
    const message = value.trim();
    if (!message || sendingRef.current || translating) return;
    sendingRef.current = true;
    setInput("");
    const history = messages
      .filter((entry) => entry.id !== 1 && !entry.errorCode && ["user", "assistant"].includes(entry.role) && typeof entry.text === "string")
      .slice(-8)
      .map(({ role, text, sourceText }) => ({
        role,
        text: (sourceText || text).slice(0, 500),
      }));
    const lastProductResult = [...messages].reverse().find((entry) => (
      entry.role === "assistant" && Array.isArray(entry.products) && entry.products.length > 0
    ));
    const productSummary = {
      products: (lastProductResult?.products || [])
        .slice(0, 6)
        .map(({ id, name }) => ({ id, name }))
        .filter((product) => (typeof product.id === "string" || typeof product.id === "number")
          && typeof product.name === "string"),
      filters: lastProductResult?.appliedFilters || {},
    };

    if (appendUserMessage) appendMessage({ role: "user", text: message });
    setBusy(true);
    setWaitingForServer(false);
    coldStartTimer.current = window.setTimeout(() => setWaitingForServer(true), 5000);

    try {
      const result = await AppAPI.chatMessage.post(undefined, {
        message,
        history,
        language,
        productSummary,
      });
      const data = result.data || {};
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The assistant returned an empty response.");
      }
      appendMessage({
        role: "assistant",
        text: data.reply,
        products: Array.isArray(data.products) ? data.products : [],
        appliedFilters: data.appliedFilters && typeof data.appliedFilters === "object"
          ? data.appliedFilters
          : {},
        language,
      });
    } catch (error) {
      const errorCode = copy.errors[error.code] ? error.code : "UPSTREAM_ERROR";
      appendMessage({
        role: "assistant",
        text: copy.errors[errorCode] || copy.error,
        errorCode,
        retryText: message,
        language,
      });
    } finally {
      window.clearTimeout(coldStartTimer.current);
      coldStartTimer.current = null;
      sendingRef.current = false;
      setBusy(false);
      setWaitingForServer(false);
      inputRef.current?.focus();
    }
  };

  const handleRetry = (messageId, text) => {
    const latestMessage = messages[messages.length - 1];
    if (latestMessage?.id !== messageId || !latestMessage.errorCode) return;
    setMessages((current) => current.filter((entry) => entry.id !== messageId));
    handleSend(text, { appendUserMessage: false });
  };

  const handleLanguageChange = async (nextLanguage) => {
    if (nextLanguage === language || busy || translating) return;
    setTranslationError("");
    const sourceMessages = messages
      .filter((message) => message.id !== 1 && ["user", "assistant"].includes(message.role) && typeof message.text === "string")
      .map((message) => ({
        id: message.id,
        role: message.role,
        text: message.sourceText || message.text,
        sourceLanguage: message.sourceLanguage || message.language || language,
        protectedTerms: [...new Set((message.products || [])
          .map((product) => product.name)
          .filter((name) => typeof name === "string"))].slice(0, 6),
      }));

    if (!sourceMessages.length) {
      setLanguage(nextLanguage);
      setMessages((current) => current.map((message) => (
        message.id === 1
          ? {
            ...message,
            text: CHAT_COPY[nextLanguage].welcome,
            sourceText: CHAT_COPY[nextLanguage].welcome,
            sourceLanguage: nextLanguage,
            language: nextLanguage,
          }
          : message
      )));
      return;
    }

    setTranslating(true);
    try {
      const translations = [];
      for (let index = 0; index < sourceMessages.length; index += 8) {
        const batch = sourceMessages.slice(index, index + 8);
        const result = await AppAPI.chatTranslate.post(undefined, {
          language: nextLanguage,
          messages: batch.map(({ role, text, sourceLanguage, protectedTerms }) => ({
            role,
            text,
            sourceLanguage,
            protectedTerms,
          })),
        });
        const translatedBatch = result.data?.translations;
        if (!Array.isArray(translatedBatch)
          || translatedBatch.length !== batch.length
          || translatedBatch.some((text) => typeof text !== "string" || !text.trim())) {
          throw new Error("The translation response was incomplete.");
        }
        translations.push(...translatedBatch);
      }

      const translatedById = new Map(
        sourceMessages.map((message, index) => [message.id, translations[index]]),
      );
      setLanguage(nextLanguage);
      setMessages((current) => current.map((message) => {
        if (message.id === 1) {
          return {
            ...message,
            text: CHAT_COPY[nextLanguage].welcome,
            sourceText: CHAT_COPY[nextLanguage].welcome,
            sourceLanguage: nextLanguage,
            language: nextLanguage,
          };
        }
        const translatedText = translatedById.get(message.id);
        return translatedText
          ? { ...message, text: translatedText, language: nextLanguage }
          : message;
      }));
    } catch (error) {
      setTranslationError(
        CHAT_COPY[language].errors[error.code]
          || error.message
          || CHAT_COPY[language].translationError,
      );
    } finally {
      setTranslating(false);
    }
  };

  return (
    <>
      {!open && (
        <Fab
          component="button"
          color="primary"
          aria-label="Open GSILKS AI shopping assistant"
          onClick={() => setOpen(true)}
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
        open={open}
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
          <FormControl size="small" sx={{ minWidth: 92 }}>
            <Select
              value={language}
              onChange={(event) => handleLanguageChange(event.target.value)}
              disabled={busy || translating}
              aria-label="Chat language"
              sx={{ fontSize: 12, bgcolor: "var(--color-ivory)", "& .MuiSelect-select": { py: 0.8 } }}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13 }}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <IconButton aria-label="Close chat" onClick={() => setOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider />
        {translationError && (
          <Alert severity="error" onClose={() => setTranslationError("")} sx={{ mx: 1.5, mt: 1.5, borderRadius: 0 }}>
            {translationError}
          </Alert>
        )}

        <Box
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
          sx={{ flex: 1, overflowY: "auto", px: 1.75, py: 2, display: "flex", flexDirection: "column", gap: 1.75 }}
        >
          {messages.map((message, index) => (
            <AssistantMessage
              key={message.id}
              message={message}
              isLoggedIn={isLoggedIn}
              language={language}
              onRetry={handleRetry}
              canRetry={index === messages.length - 1 && Boolean(message.errorCode)}
            />
          ))}
          {translating && (
            <Box role="status" sx={{ display: "flex", alignItems: "center", gap: 1, color: "var(--color-muted)" }}>
              <CircularProgress size={16} sx={{ color: "var(--color-gold)" }} />
              <Typography sx={{ fontSize: 12 }}>{copy.translating}</Typography>
            </Box>
          )}
          {busy && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "var(--color-muted)" }}>
              <CircularProgress size={16} sx={{ color: "var(--color-gold)" }} />
              <Typography sx={{ fontSize: 12 }}>{waitingForServer ? copy.waking : copy.thinking}</Typography>
            </Box>
          )}
          <div ref={messageEndRef} />
        </Box>

        {messages.length === 1 && (
          <Box sx={{ px: 1.75, pb: 1.25 }}>
            <Typography sx={{ mb: 0.9, color: "var(--color-muted)", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              {copy.suggestions}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {copy.prompts.map((prompt, index) => (
                <Chip
                  key={`${language}-${index}`}
                  label={prompt}
                  onClick={() => handleSend([
                    "Show sarees",
                    "What fabrics are available?",
                    "What are the price ranges?",
                    "Show new arrivals",
                    "Show wedding sarees",
                    "How can I place an order?",
                  ][index])}
                  disabled={busy || translating}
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
            placeholder={copy.placeholder}
            slotProps={{ htmlInput: { "aria-label": "Message GSILKS AI", maxLength: 500 } }}
            multiline
            maxRows={4}
            fullWidth
            size="small"
            disabled={busy || translating}
            sx={{
              "& .MuiOutlinedInput-root": { borderRadius: 1, bgcolor: "var(--color-ivory)", fontSize: 13 },
            }}
          />
          <IconButton
            type="submit"
            aria-label="Send message"
            disabled={!input.trim() || busy || translating}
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
