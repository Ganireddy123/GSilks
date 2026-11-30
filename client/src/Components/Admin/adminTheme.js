import { createTheme } from "@mui/material/styles";

export const adminColors = {
  page: "#F8F4EE",
  surface: "#FFFFFF",
  maroon: "#5C0A14",
  ink: "#1A1512",
  muted: "#6E625C",
  border: "#E6DDD0",
  gold: "#C49A5A",
  error: "#A8221C",
  green: "#1F6B4A",
  tab: "#D9CFBF",
  offTrack: "#E3DDD2",
};

const adminTheme = createTheme({
  palette: {
    mode: "light",
    primary: { main: adminColors.maroon },
    error: { main: adminColors.error },
    success: { main: adminColors.green },
    background: { default: adminColors.page, paper: adminColors.surface },
    text: { primary: adminColors.ink, secondary: adminColors.muted },
    divider: adminColors.border,
  },
  shape: { borderRadius: 0 },
  typography: {
    fontFamily: '"Inter", Arial, sans-serif',
    h1: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 40, fontWeight: 400, lineHeight: 1.1 },
    h2: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 400 },
    button: { textTransform: "none", fontWeight: 500 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableRipple: true, disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 0, boxShadow: "none", "&:focus-visible": { outline: `1px solid ${adminColors.maroon}`, outlineOffset: 2 } },
        containedPrimary: { boxShadow: "0 1px 2px rgba(0,0,0,.15)", "&:hover": { boxShadow: "0 1px 2px rgba(0,0,0,.15)" } },
      },
    },
    MuiIconButton: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { borderRadius: 0, "&:focus-visible": { outline: `1px solid ${adminColors.maroon}`, outlineOffset: 2 } } },
    },
    MuiPaper: { styleOverrides: { root: { borderRadius: 0, boxShadow: "none" } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 4, boxShadow: "none" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          fontSize: 17,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: adminColors.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#CFC4B2" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: adminColors.gold, borderWidth: 1 },
        },
        input: { padding: "12px 16px", "&::placeholder": { color: "#7B706A", opacity: 1 } },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 46, height: 30, padding: 2, overflow: "visible" },
        switchBase: {
          padding: 3,
          "&.Mui-checked": { transform: "translateX(16px)", color: "#fff", "& + .MuiSwitch-track": { backgroundColor: adminColors.maroon, opacity: 1 } },
        },
        thumb: { width: 20, height: 20, boxShadow: "0 1px 2px rgba(0,0,0,.15)" },
        track: { borderRadius: 999, backgroundColor: adminColors.offTrack, opacity: 1 },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${adminColors.border}`, padding: "16px 12px", fontSize: 17 },
        head: { height: 56, color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" },
      },
    },
    MuiSnackbar: { styleOverrides: { root: { bottom: "24px !important" } } },
  },
});

export default adminTheme;
