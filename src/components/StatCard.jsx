import React from "react";
import { Card, CardContent, Box, Typography } from "@mui/material";

export default function StatCard({ icon: Icon, label, value, sub, valueColor }) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
          {Icon && (
            <Box
              sx={{
                mt: 0.25,
                color: "primary.main",
                opacity: 0.8,
                flexShrink: 0,
              }}
            >
              <Icon fontSize="small" />
            </Box>
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="caption"
              sx={{ color: "text.secondary", display: "block", mb: 0.5 }}
            >
              {label}
            </Typography>
            <Typography
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "1.75rem",
                fontWeight: 600,
                lineHeight: 1.2,
                color: valueColor || "text.primary",
                wordBreak: "break-all",
              }}
            >
              {value}
            </Typography>
            {sub && (
              <Typography
                variant="body2"
                sx={{ color: "text.secondary", mt: 0.5 }}
              >
                {sub}
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
