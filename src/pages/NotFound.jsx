import React from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
        textAlign: "center",
        gap: 2,
      }}
    >
      <Typography
        sx={{
          fontSize: "6rem",
          fontWeight: 700,
          fontFamily: "'JetBrains Mono', monospace",
          color: "text.disabled",
          lineHeight: 1,
        }}
      >
        404
      </Typography>
      <Typography variant="h2" sx={{ color: "text.secondary" }}>
        ページが見つかりません
      </Typography>
      <Button
        variant="contained"
        color="primary"
        startIcon={<HomeIcon />}
        onClick={() => navigate("/")}
        sx={{ mt: 1 }}
      >
        ダッシュボードに戻る
      </Button>
    </Box>
  );
}
