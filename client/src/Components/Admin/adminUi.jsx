import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { adminColors } from "./adminTheme";
import { cardSx, descriptionSx, eyebrowSx, pageSx, pageTitleSx } from "./adminUiStyles";

export function AdminPage({ children, sx = {} }) {
  return <Box className="admin-page" sx={{ ...pageSx, ...sx }}>{children}</Box>;
}

export function AdminPageHeader({ eyebrow, title, description, action }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 3, flexWrap: "wrap" }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={eyebrowSx}>{eyebrow}</Typography>
        <Typography component="h1" sx={pageTitleSx}>{title}</Typography>
        {description && <Typography sx={descriptionSx}>{description}</Typography>}
      </Box>
      {action && <Box sx={{ flexShrink: 0, pb: { xs: 0, md: description ? "2px" : "1px" } }}>{action}</Box>}
    </Box>
  );
}

export function AdminCard({ children, sx = {}, ...props }) {
  return <Box sx={{ ...cardSx, ...sx }} {...props}>{children}</Box>;
}

export function AdminEmpty({ children, sx = {} }) {
  return (
    <Typography sx={{
      color: adminColors.muted,
      fontFamily: '"Inter", Arial, sans-serif',
      fontSize: 17,
      textAlign: "center",
      py: "40px",
      ...sx,
    }}>
      {children}
    </Typography>
  );
}

