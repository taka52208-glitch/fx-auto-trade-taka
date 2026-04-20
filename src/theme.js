import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#58a6ff",
      light: "#79b8ff",
      dark: "#388bfd",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#f0883e",
      light: "#f4a261",
      dark: "#d97706",
      contrastText: "#ffffff",
    },
    success: {
      main: "#3fb950",
      light: "#56d364",
      dark: "#238636",
      contrastText: "#ffffff",
    },
    error: {
      main: "#f85149",
      light: "#ff7b72",
      dark: "#da3633",
      contrastText: "#ffffff",
    },
    warning: {
      main: "#d29922",
      light: "#e3b341",
      dark: "#9e6a03",
      contrastText: "#ffffff",
    },
    info: {
      main: "#58a6ff",
      light: "#79b8ff",
      dark: "#388bfd",
      contrastText: "#ffffff",
    },
    background: {
      default: "#010409",
      paper: "#0d1117",
    },
    text: {
      primary: "#e6edf3",
      secondary: "#8b949e",
      disabled: "#484f58",
    },
    divider: "#1a2332",
    action: {
      hover: "rgba(88,166,255,0.08)",
      selected: "rgba(88,166,255,0.12)",
      disabled: "rgba(110,118,129,0.3)",
    },
  },
  typography: {
    fontFamily:
      "'Inter', 'Noto Sans JP', -apple-system, BlinkMacSystemFont, sans-serif",
    h1: { fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.3 },
    h2: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.4 },
    h3: { fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.4 },
    h4: { fontSize: "1rem", fontWeight: 600, lineHeight: 1.5 },
    body1: { fontSize: "0.875rem", lineHeight: 1.6 },
    body2: { fontSize: "0.8125rem", lineHeight: 1.5 },
    caption: {
      fontSize: "0.6875rem",
      fontWeight: 600,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
    },
    button: { fontWeight: 600, textTransform: "none" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          margin: 0,
          minWidth: 320,
          minHeight: "100vh",
          scrollbarWidth: "thin",
          scrollbarColor: "#30363d #0d1117",
        },
        "*::-webkit-scrollbar": { width: 8 },
        "*::-webkit-scrollbar-track": { background: "#0d1117" },
        "*::-webkit-scrollbar-thumb": {
          background: "#30363d",
          borderRadius: 4,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none", borderRadius: 12 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          borderRadius: 12,
          border: "1px solid #1a2332",
          transition: "border-color 0.2s ease",
          "&:hover": { borderColor: "#30363d" },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: "8px 20px",
          fontSize: "0.8125rem",
        },
        contained: { boxShadow: "none" },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: 8,
            "& fieldset": { borderColor: "#1a2332" },
            "&:hover fieldset": { borderColor: "#30363d" },
          },
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            color: "#6e7681",
            fontSize: "0.6875rem",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            borderBottom: "1px solid #1a2332",
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: "1px solid #111820",
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "0.75rem",
          padding: "10px 12px",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 600,
          fontSize: "0.6875rem",
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#0d1117",
          borderRight: "1px solid #1a2332",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "#0d1117",
          borderBottom: "1px solid #1a2332",
          boxShadow: "none",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          margin: "2px 8px",
          "&.Mui-selected": {
            backgroundColor: "#1a2332",
            color: "#58a6ff",
            "& .MuiListItemIcon-root": { color: "#58a6ff" },
          },
          "&:hover": { backgroundColor: "#161b22" },
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: { color: "#8b949e", minWidth: 40 },
      },
    },
  },
  shape: { borderRadius: 8 },
});

export default theme;
