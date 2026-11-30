import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

const trustItems = [
  "Ships across India",
  "International orders on WhatsApp",
  "Every saree checked before dispatch",
];

export default function TrustStrip() {
  return (
    <Box sx={{ bgcolor: "rgba(235,225,207,0.4)", borderBottom: "1px solid var(--color-border)" }}>
      <Box
        className="gsilks-container"
        sx={{
          minHeight: 64,
          py: 1.5,
          display: "grid",
          gridTemplateColumns: "1fr",
          "@media (min-width:640px)": { gridTemplateColumns: "repeat(3, 1fr)" },
          alignItems: "center",
          textAlign: "center",
        }}
      >
        {trustItems.map((item, index) => (
          <Typography
            key={item}
            sx={{
              py: { xs: 0.75, sm: 0 },
              color: "var(--color-muted)",
              fontSize: 11,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              borderInlineStart: { xs: "none" },
              borderInlineEnd: { xs: "none" },
              "@media (min-width:640px)": {
                borderInlineStart: index === 1 ? "1px solid var(--color-border)" : "none",
                borderInlineEnd: index === 1 ? "1px solid var(--color-border)" : "none",
              },
            }}
          >
            {item}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
