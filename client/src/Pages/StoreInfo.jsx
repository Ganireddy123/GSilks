import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import InstagramIcon from "@mui/icons-material/Instagram";
import LocalPhoneOutlinedIcon from "@mui/icons-material/LocalPhoneOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import Navbar from "../Components/Home/NavBar";
import Footer from "../Components/Home/Footer";
import AppAPI from "../API";
import { usePageRefresh } from "../Components/PageRefreshContext";

const contactChannels = [
  { key: "support_email", title: "Email us", icon: EmailOutlinedIcon, href: (value) => `mailto:${value}` },
  { key: "support_phone", title: "Call us", icon: LocalPhoneOutlinedIcon, href: (value) => `tel:${value}` },
  { key: "whatsapp_number", title: "WhatsApp", icon: WhatsAppIcon, href: (value) => `https://wa.me/${String(value).replace(/\D/g, "")}`, external: true },
  { key: "instagram_url", title: "Instagram", icon: InstagramIcon, href: (value) => value, external: true },
];

const policies = {
  "shipping-policy": ["Shipping policy", "shipping_policy"],
  "returns-policy": ["Returns policy", "return_policy"],
  "privacy-policy": ["Privacy policy", "privacy_policy"],
  "terms": ["Terms and conditions", "terms_text"],
};

function ContactPage({ settings, error }) {
  const channels = contactChannels
    .map((channel) => ({ ...channel, value: settings?.[channel.key] }))
    .filter((channel) => Boolean(channel.value));

  return (
    <>
      <Navbar />
      <Box component="main" sx={{ minHeight: "65vh", bgcolor: "#FBF8F2", color: "#1A1512", px: { xs: 2.5, md: 5 }, py: { xs: 6, md: 10 } }}>
        <Box sx={{ maxWidth: 1240, mx: "auto" }}>
          <Box sx={{ pb: { xs: 4, md: 6 }, borderBottom: "1px solid #E6DDD0" }}>
            <Typography sx={{ color: "#9A753E", fontSize: 12, letterSpacing: "0.28em", textTransform: "uppercase" }}>
              The GSILKS team
            </Typography>
            <Typography component="h1" sx={{ mt: 1.5, color: "#1A1512", fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: { xs: 48, sm: 58, md: 72 }, fontWeight: 400, lineHeight: 0.98 }}>
              Contact us
            </Typography>
            <Typography sx={{ mt: 2.5, maxWidth: 680, color: "#6E625C", fontSize: 17, lineHeight: 1.8 }}>
              A question about a weave, an order, or finding the right saree? We would be glad to hear from you.
            </Typography>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "0.9fr 1.1fr" }, gap: { xs: 4, md: 10 }, py: { xs: 4, md: 6 } }}>
            <Box>
              <Typography sx={{ color: "#9A753E", fontSize: 11, letterSpacing: "0.25em", textTransform: "uppercase" }}>
                Get in touch
              </Typography>
              <Typography component="h2" sx={{ mt: 1.5, color: "#1A1512", fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: { xs: 30, md: 36 }, fontWeight: 400, lineHeight: 1.12 }}>
                Here for every detail.
              </Typography>
              <Typography sx={{ mt: 1.5, color: "#6E625C", fontSize: 16, lineHeight: 1.8 }}>
                From choosing a silk to checking on a delivery, reach us using the contact channels listed here.
              </Typography>
              <Box sx={{ mt: 3, pt: 2.5, borderTop: "1px solid #E6DDD0", display: "flex", alignItems: "center", gap: 1.5 }}>
                <Typography sx={{ color: "#6E625C", fontSize: 14 }}>
                  Need a quick answer?
                </Typography>
                <Button component={Link} to="/faq" sx={{ p: 0, color: "#5C0A14", fontSize: 14, fontWeight: 500, textTransform: "none", "&:hover": { bgcolor: "transparent", textDecoration: "underline" } }}>
                  Browse FAQs
                </Button>
              </Box>
            </Box>

            <Box sx={{ borderTop: "1px solid #E6DDD0" }}>
              {error && (
                <Box role="alert" sx={{ py: 2.5, borderBottom: "1px solid #E6DDD0" }}>
                  <Typography sx={{ color: "#7A1F2B", fontSize: 14 }}>{error}</Typography>
                </Box>
              )}
              {!settings && !error && (
                <Box role="status" sx={{ py: 3, borderBottom: "1px solid #E6DDD0" }}>
                  <Typography sx={{ color: "#6E625C", fontSize: 15 }}>Loading contact details…</Typography>
                </Box>
              )}
              {settings && channels.length > 0 && channels.map(({ key, title, icon: Icon, value, href, external }) => (
                <Box key={key} sx={{ display: "grid", gridTemplateColumns: "36px minmax(0, 1fr)", gap: 1.5, alignItems: "start", py: 2.5, borderBottom: "1px solid #E6DDD0" }}>
                  <Icon aria-hidden="true" sx={{ mt: 0.25, color: "#9A753E", fontSize: 21 }} />
                  <Box>
                    <Typography sx={{ color: "#1A1512", fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 23, lineHeight: 1.15 }}>
                      {title}
                    </Typography>
                    <Box component="a" href={href(value)} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} sx={{ display: "inline-block", mt: 0.6, color: "#6E625C", fontSize: 15, overflowWrap: "anywhere", textDecorationColor: "#B8893B", "&:hover": { color: "#5C0A14" } }}>
                      {value}
                    </Box>
                  </Box>
                </Box>
              ))}
              {settings && channels.length === 0 && (
                <Box sx={{ py: 3, borderBottom: "1px solid #E6DDD0" }}>
                  <Typography sx={{ color: "#6E625C", fontSize: 15, lineHeight: 1.7 }}>
                    Store contact details have not been published yet.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
      <Footer />
    </>
  );
}

export default function StoreInfo({ page: pageProp }) {
  const refreshVersion = usePageRefresh();
  const { page: routePage } = useParams();
  const page = pageProp || routePage;
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    AppAPI.getStoreSettings.get()
      .then((result) => setSettings(result.data?.settings || {}))
      .catch((requestError) => setError(requestError.message));
  }, [refreshVersion]);

  const policy = policies[page];
  const title = policy?.[0] || (page === "faq" ? "Frequently asked questions" : "About GSilks");
  const content = policy ? settings?.[policy[1]] : "";

  if (page === "contact") return <ContactPage settings={settings} error={error} />;

  return <>
    <Navbar />
    <Box sx={{ bgcolor: "#F6F2EA", minHeight: "65vh", px: { xs: 3, md: 8 }, py: 7 }}>
      <Box sx={{ maxWidth: 850, mx: "auto" }}>
        <Typography component="h1" sx={{ fontFamily: "Georgia, serif", color: "#5C1620", fontSize: { xs: 34, md: 44 }, mb: 3 }}>{title}</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!settings && !error && <Typography>Loading store information…</Typography>}
        {settings && policy && <Typography sx={{ whiteSpace: "pre-wrap", lineHeight: 1.9, color: "#433d35" }}>{content?.trim() || "This policy has not been published yet. Please contact the store for current information."}</Typography>}
        {settings && page === "faq" && <Typography sx={{ lineHeight: 1.8 }}>Frequently asked questions have not been published yet. Please visit <Link to="/contact">Contact</Link> for current store support details.</Typography>}
        {settings && page === "about" && <Typography sx={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{settings.brand_story?.trim() || "The GSilks story has not been published yet. Please contact the store for more information."}</Typography>}
      </Box>
    </Box>
    <Footer />
  </>;
}
