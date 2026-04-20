import React from "react";
import { Box, Typography } from "@mui/material";

const SIGNAL_COLORS = {
  BUY: "#3fb950",
  SELL: "#f85149",
  WAIT: "#8b949e",
};

export default function SignalBadge({ state }) {
  const color = SIGNAL_COLORS[state] || SIGNAL_COLORS.WAIT;

  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
      <Box
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          bgcolor: color,
          flexShrink: 0,
        }}
      />
      <Typography
        sx={{
          fontSize: "0.75rem",
          fontWeight: 600,
          color: color,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {state || "WAIT"}
      </Typography>
    </Box>
  );
}
