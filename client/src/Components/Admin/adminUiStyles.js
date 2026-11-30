import { adminColors } from "./adminTheme";

export const pageSx = {
  width: "100%",
  minHeight: "calc(100vh - 131px)",
  boxSizing: "border-box",
  px: { xs: "20px", md: "48px" },
  pt: { xs: "34px", md: "54px" },
  pb: "80px",
  bgcolor: adminColors.page,
};

export const cardSx = {
  bgcolor: adminColors.surface,
  border: `1px solid ${adminColors.border}`,
  boxShadow: "none",
};

export const eyebrowSx = {
  color: adminColors.muted,
  fontFamily: '"Inter", Arial, sans-serif',
  fontSize: 13,
  fontWeight: 500,
  letterSpacing: "0.2em",
  lineHeight: 1.3,
  textTransform: "uppercase",
};

export const cardLabelSx = { ...eyebrowSx, mb: "28px" };

export const pageTitleSx = {
  color: adminColors.ink,
  fontFamily: '"Cormorant Garamond", Georgia, serif',
  fontSize: { xs: 32, md: 40 },
  fontWeight: 400,
  lineHeight: 1.1,
  mt: "12px",
};

export const descriptionSx = {
  color: adminColors.muted,
  fontFamily: '"Inter", Arial, sans-serif',
  fontSize: 17,
  lineHeight: 1.5,
  mt: "14px",
  maxWidth: 850,
};
