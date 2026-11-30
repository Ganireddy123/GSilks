import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#681927", dark: "#4F101C", contrastText: "#FFFDF8" },
    secondary: { main: "#B8893C", contrastText: "#211D18" },
    background: { default: "#F6F2EA", paper: "#FFFEFB" },
    text: { primary: "#29251F", secondary: "#706A60" },
    divider: "#E5DED2",
    error: { main: "#A73333" },
    success: { main: "#397454" },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
    h1: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 500 },
    h2: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 500 },
    h3: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 500 },
    button: { fontWeight: 600, textTransform: "none" },
  },
  shape: { borderRadius: 3 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { minWidth: 320, backgroundColor: "#F6F2EA" },
        "::selection": { backgroundColor: "#E9DAB9", color: "#29251F" },
        "a:focus-visible, button:focus-visible": {
          outline: "2px solid #B8893C",
          outlineOffset: 3,
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 42, borderRadius: 3, textTransform: "none" },
      },
    },
    MuiTextField: {
      defaultProps: { size: "medium" },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "#FFFEFB",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#D8D0C3" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#9E7B45" },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } },
    },
  },
});

export default theme;
