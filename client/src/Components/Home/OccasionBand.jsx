import { Link as RouterLink } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

const occasions = [
  { title: "The Bridal Edit", description: "Heirloom weaves for the wedding week", occasion: "bridal" },
  { title: "Festive Light", description: "Colour for Diwali, Pongal and Onam", occasion: "festive" },
  { title: "For Gifting", description: "A silk that says what you mean", occasion: "gifting" },
];

export default function OccasionBand() {
  return (
    <Box component="section" aria-label="Shop by occasion" sx={{ bgcolor: "#fff", borderBlock: "1px solid var(--color-border)", py: { xs: 3, lg: 5 } }}>
      <Box className="gsilks-container" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
        {occasions.map((item, index) => (
          <Box
            key={item.occasion}
            component={RouterLink}
            to={`/shop?occasion=${item.occasion}`}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              py: { xs: 2.5, lg: 1.5 },
              px: { xs: 0, lg: 3 },
              borderBottom: { xs: index < occasions.length - 1 ? "1px solid var(--color-border)" : "none", md: "none" },
              borderRight: { md: index < occasions.length - 1 ? "1px solid var(--color-border)" : "none" },
              textDecoration: "none",
              color: "inherit",
              "&:hover .occasion-arrow": { transform: "translateX(4px)" },
            }}
          >
            <Box>
              <Typography sx={{ mb: 0.5, fontFamily: "var(--font-heading)", fontSize: 24, fontWeight: 400, lineHeight: 1.15 }}>
                {item.title}
              </Typography>
              <Typography sx={{ color: "var(--color-muted)", fontSize: 14 }}>{item.description}</Typography>
            </Box>
            <ArrowForwardIcon className="occasion-arrow" sx={{ flexShrink: 0, color: "var(--color-gold)", transition: "transform 300ms ease" }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
