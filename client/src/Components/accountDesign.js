export const ACCOUNT_COLORS = {
  page: "#FAF7F2",
  ink: "#1A1512",
  body: "#6E625C",
  maroon: "#5C0A14",
  border: "#E6DDD0",
};

export const ACCOUNT_SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
export const ACCOUNT_SANS = '"Inter", "Segoe UI", Arial, sans-serif';

export const accountPrimaryButtonSx = {
  minHeight: 45,
  px: 2.5,
  borderRadius: 0,
  bgcolor: ACCOUNT_COLORS.maroon,
  color: "#FFFFFF",
  fontFamily: ACCOUNT_SANS,
  fontSize: 16,
  fontWeight: 500,
  textTransform: "none",
  "&:hover": { bgcolor: "#741421" },
  "&:focus-visible": { outline: "2px solid #B8893C", outlineOffset: 3 },
};
