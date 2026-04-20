import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchConfig, saveConfig, runBacktest } from "../api.js";

const DEFAULT_CONFIG = {
  strategy: {
    ma_type: "EMA",
    sma_short_period: 12,
    sma_long_period: 50,
    rsi_period: 14,
    rsi_upper_threshold: 80,
    rsi_lower_threshold: 20,
    adx_period: 14,
    adx_threshold: 25,
    trading_hours_start: 15,
    trading_hours_end: 3,
    rsi_reversal_enabled: false,
    rsi_oversold: 30,
    rsi_overbought: 70,
    macd_enabled: false,
  },
  risk: {
    max_risk_percent: 2,
    max_positions: 3,
    atr_multiplier_sl: 2.5,
    atr_multiplier_tp: 4,
  },
};

const DEFAULT_BACKTEST = {
  instrument: "USD_JPY",
  start_date: "2025-01-01",
  end_date: "2026-01-01",
  granularity: "H1",
};

function SectionCard({ title, children }) {
  return (
    <Card sx={{ mb: 3 }}>
      <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
        <Typography variant="h3" sx={{ mb: 2.5 }}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  );
}

function NumField({ label, value, onChange, helperText, min, step }) {
  return (
    <TextField
      label={label}
      type="number"
      size="small"
      fullWidth
      value={value ?? ""}
      onChange={(e) => onChange(Number(e.target.value))}
      helperText={helperText}
      inputProps={{ min, step: step ?? 1 }}
    />
  );
}

export default function Settings() {
  const queryClient = useQueryClient();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [backtestParams, setBacktestParams] = useState(DEFAULT_BACKTEST);
  const [backtestResult, setBacktestResult] = useState(null);
  const [backtestError, setBacktestError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const { data: remoteConfig } = useQuery({
    queryKey: ["config"],
    queryFn: fetchConfig,
  });

  useEffect(() => {
    if (remoteConfig) {
      setConfig((prev) => ({
        strategy: { ...prev.strategy, ...(remoteConfig.strategy ?? {}) },
        risk: { ...prev.risk, ...(remoteConfig.risk ?? {}) },
      }));
    }
  }, [remoteConfig]);

  const saveMutation = useMutation({
    mutationFn: saveConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["config"] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
  });

  const backtestMutation = useMutation({
    mutationFn: runBacktest,
    onSuccess: (data) => {
      setBacktestResult(data);
      setBacktestError(null);
    },
    onError: () => {
      setBacktestError(
        "バックテスト実行に失敗しました。サーバーログを確認してください。"
      );
      setBacktestResult(null);
    },
  });

  const setStrategy = (key, val) =>
    setConfig((c) => ({
      ...c,
      strategy: { ...c.strategy, [key]: val },
    }));

  const setRisk = (key, val) =>
    setConfig((c) => ({
      ...c,
      risk: { ...c.risk, [key]: val },
    }));

  const handleSave = () => {
    saveMutation.mutate(config);
  };

  const handleBacktest = () => {
    setBacktestError(null);
    setBacktestResult(null);
    backtestMutation.mutate({ ...backtestParams, ...config });
  };

  const equityCurve = backtestResult?.equity_curve ?? backtestResult?.equity ?? [];
  const equityData = equityCurve.map((v, i) => ({
    index: i,
    value: typeof v === "object" ? v.equity ?? v.value ?? 0 : v,
  }));

  const s = config.strategy;
  const r = config.risk;

  return (
    <Box>
      <Typography variant="h1" sx={{ mb: 3 }}>
        バックテスト・設定
      </Typography>

      {saveSuccess && (
        <Alert severity="success" sx={{ mb: 2 }}>
          設定を保存しました
        </Alert>
      )}
      {saveMutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          設定の保存に失敗しました
        </Alert>
      )}

      {/* Strategy Parameters */}
      <SectionCard title="戦略パラメータ">
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={4}>
            <FormControl size="small" fullWidth>
              <InputLabel>MA種別</InputLabel>
              <Select
                value={s.ma_type ?? "EMA"}
                label="MA種別"
                onChange={(e) => setStrategy("ma_type", e.target.value)}
              >
                <MenuItem value="SMA">SMA</MenuItem>
                <MenuItem value="EMA">EMA</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="短期MA期間"
              value={s.sma_short_period}
              onChange={(v) => setStrategy("sma_short_period", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="長期MA期間"
              value={s.sma_long_period}
              onChange={(v) => setStrategy("sma_long_period", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="RSI期間"
              value={s.rsi_period}
              onChange={(v) => setStrategy("rsi_period", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="RSI上限"
              value={s.rsi_upper_threshold}
              onChange={(v) => setStrategy("rsi_upper_threshold", v)}
              min={50}
              step={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="RSI下限"
              value={s.rsi_lower_threshold}
              onChange={(v) => setStrategy("rsi_lower_threshold", v)}
              min={1}
              step={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="ADX期間"
              value={s.adx_period}
              onChange={(v) => setStrategy("adx_period", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="ADX閾値"
              value={s.adx_threshold}
              onChange={(v) => setStrategy("adx_threshold", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="取引開始 (UTC)"
              value={s.trading_hours_start}
              onChange={(v) => setStrategy("trading_hours_start", v)}
              min={0}
              step={1}
              helperText="UTC時刻 (JST = UTC+9)"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="取引終了 (UTC)"
              value={s.trading_hours_end}
              onChange={(v) => setStrategy("trading_hours_end", v)}
              min={0}
              step={1}
              helperText="UTC時刻 (JST = UTC+9)"
            />
          </Grid>
        </Grid>
      </SectionCard>

      {/* RSI Reversal Strategy */}
      <SectionCard title="RSI逆張り戦略">
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12}>
            <FormControlLabel
              control={
                <Switch
                  checked={!!s.rsi_reversal_enabled}
                  onChange={(e) =>
                    setStrategy("rsi_reversal_enabled", e.target.checked)
                  }
                  color="primary"
                />
              }
              label="RSI逆張り有効"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="売られすぎ"
              value={s.rsi_oversold ?? 30}
              onChange={(v) => setStrategy("rsi_oversold", v)}
              min={1}
              step={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <NumField
              label="買われすぎ"
              value={s.rsi_overbought ?? 70}
              onChange={(v) => setStrategy("rsi_overbought", v)}
              min={1}
              step={1}
            />
          </Grid>
        </Grid>
      </SectionCard>

      {/* MACD Strategy */}
      <SectionCard title="MACD戦略">
        <FormControlLabel
          control={
            <Switch
              checked={!!s.macd_enabled}
              onChange={(e) => setStrategy("macd_enabled", e.target.checked)}
              color="primary"
            />
          }
          label="MACD有効"
        />
      </SectionCard>

      {/* Risk Management */}
      <SectionCard title="リスク管理">
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <NumField
              label="最大リスク率 (%)"
              value={r.max_risk_percent}
              onChange={(v) => setRisk("max_risk_percent", v)}
              min={0.1}
              step={0.1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <NumField
              label="最大ポジション数"
              value={r.max_positions}
              onChange={(v) => setRisk("max_positions", v)}
              min={1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <NumField
              label="ATR倍率 (ストップロス)"
              value={r.atr_multiplier_sl}
              onChange={(v) => setRisk("atr_multiplier_sl", v)}
              min={0.5}
              step={0.1}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <NumField
              label="ATR倍率 (テイクプロフィット)"
              value={r.atr_multiplier_tp}
              onChange={(v) => setRisk("atr_multiplier_tp", v)}
              min={0.5}
              step={0.1}
            />
          </Grid>
        </Grid>
      </SectionCard>

      {/* Backtest */}
      <SectionCard title="バックテスト">
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6} md={4}>
            <FormControl size="small" fullWidth>
              <InputLabel>通貨ペア</InputLabel>
              <Select
                value={backtestParams.instrument}
                label="通貨ペア"
                onChange={(e) =>
                  setBacktestParams((p) => ({
                    ...p,
                    instrument: e.target.value,
                  }))
                }
              >
                {[
                  "USD_JPY",
                  "EUR_USD",
                  "GBP_JPY",
                  "EUR_JPY",
                  "AUD_JPY",
                  "GBP_USD",
                ].map((ins) => (
                  <MenuItem key={ins} value={ins}>
                    {ins.replace("_", "/")}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="開始日"
              type="date"
              size="small"
              fullWidth
              value={backtestParams.start_date}
              onChange={(e) =>
                setBacktestParams((p) => ({
                  ...p,
                  start_date: e.target.value,
                }))
              }
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="終了日"
              type="date"
              size="small"
              fullWidth
              value={backtestParams.end_date}
              onChange={(e) =>
                setBacktestParams((p) => ({ ...p, end_date: e.target.value }))
              }
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl size="small" fullWidth>
              <InputLabel>時間足</InputLabel>
              <Select
                value={backtestParams.granularity}
                label="時間足"
                onChange={(e) =>
                  setBacktestParams((p) => ({
                    ...p,
                    granularity: e.target.value,
                  }))
                }
              >
                <MenuItem value="M15">M15 (15分足)</MenuItem>
                <MenuItem value="M30">M30 (30分足)</MenuItem>
                <MenuItem value="H1">H1 (1時間足)</MenuItem>
                <MenuItem value="H4">H4 (4時間足)</MenuItem>
                <MenuItem value="D">D (日足)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Button
          variant="contained"
          color="primary"
          onClick={handleBacktest}
          disabled={backtestMutation.isPending}
          startIcon={
            backtestMutation.isPending ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <PlayArrowIcon />
            )
          }
          sx={{ mb: 2 }}
        >
          {backtestMutation.isPending
            ? "バックテスト実行中..."
            : "バックテスト実行"}
        </Button>

        {backtestError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {backtestError}
          </Alert>
        )}

        {backtestResult && (
          <Box>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="h4" sx={{ mb: 1.5 }}>
              バックテスト結果
            </Typography>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={6} sm={3}>
                <Box
                  sx={{
                    bgcolor: "#111820",
                    borderRadius: 2,
                    p: 1.5,
                    textAlign: "center",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", display: "block" }}
                  >
                    総取引回数
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "1.25rem",
                      fontWeight: 600,
                    }}
                  >
                    {backtestResult.total_trades ?? backtestResult.trades ?? 0}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box
                  sx={{
                    bgcolor: "#111820",
                    borderRadius: 2,
                    p: 1.5,
                    textAlign: "center",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", display: "block" }}
                  >
                    勝率
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "1.25rem",
                      fontWeight: 600,
                    }}
                  >
                    {backtestResult.win_rate != null
                      ? `${Number(backtestResult.win_rate).toFixed(1)}%`
                      : "-"}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box
                  sx={{
                    bgcolor: "#111820",
                    borderRadius: 2,
                    p: 1.5,
                    textAlign: "center",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", display: "block" }}
                  >
                    総損益
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "1.25rem",
                      fontWeight: 600,
                      color:
                        Number(
                          backtestResult.total_pl ??
                            backtestResult.total_profit ??
                            0
                        ) >= 0
                          ? "success.main"
                          : "error.main",
                    }}
                  >
                    {backtestResult.total_pl != null
                      ? `${
                          backtestResult.total_pl >= 0 ? "+" : ""
                        }¥${Math.abs(
                          Number(backtestResult.total_pl)
                        ).toLocaleString()}`
                      : backtestResult.total_profit != null
                      ? `${
                          backtestResult.total_profit >= 0 ? "+" : ""
                        }¥${Math.abs(
                          Number(backtestResult.total_profit)
                        ).toLocaleString()}`
                      : "-"}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box
                  sx={{
                    bgcolor: "#111820",
                    borderRadius: 2,
                    p: 1.5,
                    textAlign: "center",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", display: "block" }}
                  >
                    最大DD
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "1.25rem",
                      fontWeight: 600,
                      color: "error.main",
                    }}
                  >
                    {backtestResult.max_drawdown != null
                      ? `${Number(backtestResult.max_drawdown).toFixed(2)}%`
                      : "-"}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {equityData.length >= 2 && (
              <Box>
                <Typography variant="h4" sx={{ mb: 1.5 }}>
                  エクイティカーブ
                </Typography>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={equityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1a2332" />
                    <XAxis
                      dataKey="index"
                      tick={{ fill: "#8b949e", fontSize: 11 }}
                      axisLine={{ stroke: "#1a2332" }}
                      tickLine={{ stroke: "#1a2332" }}
                    />
                    <YAxis
                      tick={{ fill: "#8b949e", fontSize: 11 }}
                      axisLine={{ stroke: "#1a2332" }}
                      tickLine={{ stroke: "#1a2332" }}
                      tickFormatter={(v) => `¥${v.toLocaleString()}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0d1117",
                        border: "1px solid #1a2332",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      labelStyle={{ color: "#8b949e" }}
                      itemStyle={{ color: "#58a6ff" }}
                      formatter={(v) => [
                        `¥${Number(v).toLocaleString()}`,
                        "エクイティ",
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#58a6ff"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Box>
        )}
      </SectionCard>

      {/* Save button */}
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="contained"
          color="primary"
          size="large"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          startIcon={
            saveMutation.isPending ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              <SaveIcon />
            )
          }
        >
          {saveMutation.isPending ? "保存中..." : "設定を保存"}
        </Button>
      </Box>
    </Box>
  );
}
