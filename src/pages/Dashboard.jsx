import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import StopIcon from "@mui/icons-material/Stop";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createChart } from "lightweight-charts";
import {
  fetchAccount,
  fetchBotStatus,
  fetchStats,
  fetchSignals,
  fetchPositions,
  fetchTrades,
  fetchCandles,
  startBot,
  stopBot,
} from "../api.js";
import StatCard from "../components/StatCard.jsx";
import SignalBadge from "../components/SignalBadge.jsx";

const INSTRUMENTS = [
  "USD_JPY",
  "EUR_USD",
  "GBP_JPY",
  "EUR_JPY",
  "AUD_JPY",
  "GBP_USD",
];

const GRANULARITIES = [
  { label: "M15", value: "M15" },
  { label: "H1", value: "H1" },
  { label: "H4", value: "H4" },
  { label: "D", value: "D" },
];

function formatPL(e) {
  if (e == null || isNaN(e)) return "¥0";
  return `${e >= 0 ? "+" : ""}¥${Math.abs(e).toLocaleString()}`;
}

function plColor(e) {
  if (e == null || isNaN(e)) return "text.secondary";
  return e >= 0 ? "success.main" : "error.main";
}

function pricePrecision(instrument) {
  return instrument === "USD_JPY" ||
    instrument === "GBP_JPY" ||
    instrument === "EUR_JPY" ||
    instrument === "AUD_JPY"
    ? 3
    : 5;
}

function CandleChart({ instrument, granularity }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const maShortRef = useRef(null);
  const maLongRef = useRef(null);
  const roRef = useRef(null);

  const { data: candles } = useQuery({
    queryKey: ["candles", instrument, granularity],
    queryFn: () => fetchCandles(instrument, granularity),
    refetchInterval: 60000,
  });

  // Create / recreate chart when instrument or granularity changes
  useEffect(() => {
    if (!containerRef.current) return;

    // Clean up previous chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }
    if (roRef.current) {
      roRef.current.disconnect();
      roRef.current = null;
    }

    const container = containerRef.current;
    const chart = createChart(container, {
      layout: {
        background: { color: "#161b22" },
        textColor: "#8b949e",
      },
      grid: {
        vertLines: { color: "#1a2332" },
        horzLines: { color: "#1a2332" },
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: "#1a2332" },
      timeScale: {
        borderColor: "#1a2332",
        timeVisible: true,
        secondsVisible: false,
      },
      width: container.clientWidth || 600,
      height: 220,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#56d364",
      downColor: "#f85149",
      borderUpColor: "#238636",
      borderDownColor: "#f85149",
      wickUpColor: "#238636",
      wickDownColor: "#f85149",
    });

    const maShort = chart.addLineSeries({
      color: "#58a6ff",
      lineWidth: 1,
      title: "MA Short",
    });

    const maLong = chart.addLineSeries({
      color: "#bc8cff",
      lineWidth: 1,
      title: "MA Long",
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    maShortRef.current = maShort;
    maLongRef.current = maLong;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (chartRef.current) {
          chartRef.current.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    ro.observe(container);
    roRef.current = ro;

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [instrument, granularity]);

  // Update data when candles change
  useEffect(() => {
    if (!candles || !candleSeriesRef.current) return;

    const rawCandles = Array.isArray(candles)
      ? candles
      : candles.candles || [];

    if (rawCandles.length === 0) return;

    const sorted = [...rawCandles].sort((a, b) => {
      const ta = typeof a.time === "string" ? new Date(a.time).getTime() / 1000 : a.time;
      const tb = typeof b.time === "string" ? new Date(b.time).getTime() / 1000 : b.time;
      return ta - tb;
    });

    const mapped = sorted.map((c) => ({
      time: typeof c.time === "string" ? Math.floor(new Date(c.time).getTime() / 1000) : c.time,
      open: Number(c.open ?? c.mid?.o ?? c.o),
      high: Number(c.high ?? c.mid?.h ?? c.h),
      low: Number(c.low ?? c.mid?.l ?? c.l),
      close: Number(c.close ?? c.mid?.c ?? c.c),
    })).filter((c) => !isNaN(c.open));

    if (mapped.length === 0) return;

    try {
      candleSeriesRef.current.setData(mapped);

      const closes = mapped.map((c) => c.close);
      const shortPeriod = 12;
      const longPeriod = 50;

      const smaData = (period) => {
        const result = [];
        for (let i = period - 1; i < mapped.length; i++) {
          let sum = 0;
          for (let j = i - period + 1; j <= i; j++) sum += closes[j];
          result.push({ time: mapped[i].time, value: sum / period });
        }
        return result;
      };

      maShortRef.current.setData(smaData(shortPeriod));
      maLongRef.current.setData(smaData(longPeriod));

      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }
    } catch (err) {
      console.error("Chart update error:", err);
    }
  }, [candles]);

  return (
    <Box
      ref={containerRef}
      sx={{
        width: "100%",
        height: 220,
        bgcolor: "#161b22",
        borderRadius: 2,
        overflow: "hidden",
      }}
    />
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [instrument, setInstrument] = useState("USD_JPY");
  const [granularity, setGranularity] = useState("H1");

  const { data: account } = useQuery({
    queryKey: ["account"],
    queryFn: fetchAccount,
    refetchInterval: 10000,
  });

  const { data: botStatus } = useQuery({
    queryKey: ["botStatus"],
    queryFn: fetchBotStatus,
    refetchInterval: 3000,
  });

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: fetchStats,
    refetchInterval: 10000,
  });

  const { data: signals } = useQuery({
    queryKey: ["signals"],
    queryFn: fetchSignals,
    refetchInterval: 5000,
  });

  const { data: positions } = useQuery({
    queryKey: ["positions"],
    queryFn: fetchPositions,
    refetchInterval: 5000,
  });

  const { data: trades } = useQuery({
    queryKey: ["trades"],
    queryFn: fetchTrades,
    refetchInterval: 10000,
  });

  const startMutation = useMutation({
    mutationFn: startBot,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["botStatus"] }),
  });

  const stopMutation = useMutation({
    mutationFn: stopBot,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["botStatus"] }),
  });

  const isRunning = botStatus?.status === "running" || botStatus?.running === true;
  const isLive = account?.environment === "live" || account?.type === "live";

  const balance = account?.balance ?? account?.NAV ?? 0;
  const todayPL = stats?.today_pl ?? stats?.todayPL ?? 0;
  const totalPL = stats?.total_pl ?? stats?.totalPL ?? 0;
  const wins = stats?.wins ?? 0;
  const losses = stats?.losses ?? 0;
  const winRate =
    wins + losses > 0 ? ((wins / (wins + losses)) * 100).toFixed(1) : "0.0";

  const recentTrades = Array.isArray(trades)
    ? trades.slice(0, 10)
    : Array.isArray(trades?.trades)
    ? trades.trades.slice(0, 10)
    : [];

  const positionList = Array.isArray(positions)
    ? positions
    : Array.isArray(positions?.positions)
    ? positions.positions
    : [];

  const signalList = Array.isArray(signals)
    ? signals
    : Array.isArray(signals?.signals)
    ? signals.signals
    : [];

  return (
    <Box>
      {/* Top bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 3,
        }}
      >
        <Typography variant="h1" sx={{ flex: 1, minWidth: 200 }}>
          トレーディングダッシュボード
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          {/* LIVE/DEMO */}
          <Chip
            label={isLive ? "LIVE" : "DEMO"}
            size="small"
            sx={
              isLive
                ? {
                    bgcolor: "rgba(248,81,73,0.15)",
                    color: "error.main",
                  }
                : {
                    bgcolor: "rgba(88,166,255,0.15)",
                    color: "primary.main",
                  }
            }
          />
          {/* RUNNING/STOPPED */}
          <Chip
            label={isRunning ? "RUNNING" : "STOPPED"}
            size="small"
            sx={
              isRunning
                ? {
                    bgcolor: "rgba(35,134,54,0.2)",
                    color: "success.main",
                  }
                : {
                    bgcolor: "rgba(110,118,129,0.2)",
                    color: "text.secondary",
                  }
            }
          />
          {/* Start/Stop button */}
          <Button
            variant="contained"
            size="small"
            color={isRunning ? "error" : "success"}
            startIcon={
              startMutation.isPending || stopMutation.isPending ? (
                <CircularProgress size={14} color="inherit" />
              ) : isRunning ? (
                <StopIcon />
              ) : (
                <PlayArrowIcon />
              )
            }
            disabled={startMutation.isPending || stopMutation.isPending}
            onClick={() => {
              if (isRunning) {
                stopMutation.mutate();
              } else {
                startMutation.mutate();
              }
            }}
          >
            {isRunning ? "停止" : "開始"}
          </Button>
        </Box>
      </Box>

      {/* Stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <StatCard
            icon={AccountBalanceIcon}
            label="口座残高"
            value={`¥${Number(balance).toLocaleString()}`}
            sub="OANDA口座"
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            icon={TrendingUpIcon}
            label="本日損益"
            value={formatPL(todayPL)}
            valueColor={plColor(todayPL)}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            icon={ShowChartIcon}
            label="累計損益"
            value={formatPL(totalPL)}
            valueColor={plColor(totalPL)}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            icon={EmojiEventsIcon}
            label="勝率"
            value={`${winRate}%`}
            sub={`${wins}勝 / ${losses}敗`}
          />
        </Grid>
      </Grid>

      {/* Chart + Signals */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {/* Candlestick chart */}
        <Grid item xs={12} md>
          <Card>
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              {/* Instrument chips */}
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mb: 1.5 }}>
                {INSTRUMENTS.map((ins) => (
                  <Chip
                    key={ins}
                    label={ins.replace("_", "/")}
                    size="small"
                    onClick={() => setInstrument(ins)}
                    sx={
                      instrument === ins
                        ? {
                            bgcolor: "rgba(88,166,255,0.2)",
                            color: "primary.main",
                            cursor: "pointer",
                          }
                        : {
                            bgcolor: "transparent",
                            color: "text.secondary",
                            border: "1px solid #1a2332",
                            cursor: "pointer",
                          }
                    }
                  />
                ))}
                <Box sx={{ ml: "auto", display: "flex", gap: 0.5 }}>
                  {GRANULARITIES.map((g) => (
                    <Chip
                      key={g.value}
                      label={g.label}
                      size="small"
                      onClick={() => setGranularity(g.value)}
                      sx={
                        granularity === g.value
                          ? {
                              bgcolor: "rgba(88,166,255,0.2)",
                              color: "primary.main",
                              cursor: "pointer",
                            }
                          : {
                              bgcolor: "transparent",
                              color: "text.secondary",
                              border: "1px solid #1a2332",
                              cursor: "pointer",
                            }
                      }
                    />
                  ))}
                </Box>
              </Box>
              <CandleChart instrument={instrument} granularity={granularity} />
            </CardContent>
          </Card>
        </Grid>

        {/* Signals panel */}
        <Grid item xs={12} md="auto" sx={{ minWidth: { md: 280 }, maxWidth: { md: 280 } }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="h4" sx={{ mb: 1.5 }}>
                シグナル
              </Typography>
              {signalList.length === 0 ? (
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  シグナルなし
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {signalList.map((sig, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        bgcolor: "#111820",
                        borderRadius: 2,
                        p: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          mb: 0.5,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: "0.8125rem",
                            fontWeight: 600,
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        >
                          {(sig.instrument || sig.pair || "").replace("_", "/")}
                        </Typography>
                        <SignalBadge state={sig.signal || sig.state || "WAIT"} />
                      </Box>
                      {sig.description && (
                        <Typography
                          variant="body2"
                          sx={{ color: "text.secondary", mb: 0.75 }}
                        >
                          {sig.description}
                        </Typography>
                      )}
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                        {sig.sma_short != null && (
                          <Typography variant="body2" sx={{ color: "text.disabled" }}>
                            SMA短: {Number(sig.sma_short).toFixed(3)}
                          </Typography>
                        )}
                        {sig.sma_long != null && (
                          <Typography variant="body2" sx={{ color: "text.disabled" }}>
                            SMA長: {Number(sig.sma_long).toFixed(3)}
                          </Typography>
                        )}
                        {sig.rsi != null && (
                          <Typography variant="body2" sx={{ color: "text.disabled" }}>
                            RSI: {Number(sig.rsi).toFixed(1)}
                          </Typography>
                        )}
                        {sig.adx != null && (
                          <Typography variant="body2" sx={{ color: "text.disabled" }}>
                            ADX: {Number(sig.adx).toFixed(1)}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Trades + Positions */}
      <Grid container spacing={2}>
        {/* Recent trades */}
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="h4" sx={{ mb: 1.5 }}>
                最近の取引
              </Typography>
              {recentTrades.length === 0 ? (
                <Typography variant="body2" sx={{ color: "text.secondary", py: 2 }}>
                  取引履歴はまだありません
                </Typography>
              ) : (
                <Box sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>日時</TableCell>
                        <TableCell>通貨ペア</TableCell>
                        <TableCell>方向</TableCell>
                        <TableCell>数量</TableCell>
                        <TableCell>損益</TableCell>
                        <TableCell>理由</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {recentTrades.map((t, i) => {
                        const pl =
                          t.profit_loss ?? t.pl ?? t.realizedPL ?? 0;
                        const side =
                          t.direction ?? t.side ?? t.type ?? "";
                        return (
                          <TableRow key={t.id ?? i}>
                            <TableCell sx={{ whiteSpace: "nowrap" }}>
                              {t.opened_at
                                ? new Date(t.opened_at).toLocaleString("ja-JP", {
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : t.time
                                ? new Date(t.time).toLocaleString("ja-JP", {
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {(t.instrument ?? t.pair ?? "").replace("_", "/")}
                            </TableCell>
                            <TableCell
                              sx={{
                                color:
                                  side === "BUY" || side === "buy"
                                    ? "success.main"
                                    : side === "SELL" || side === "sell"
                                    ? "error.main"
                                    : "text.secondary",
                              }}
                            >
                              {side}
                            </TableCell>
                            <TableCell>
                              {Number(t.units ?? t.quantity ?? 0).toLocaleString()}
                            </TableCell>
                            <TableCell
                              sx={{ color: pl >= 0 ? "success.main" : "error.main" }}
                            >
                              {formatPL(pl)}
                            </TableCell>
                            <TableCell sx={{ color: "text.secondary" }}>
                              {t.close_reason ?? t.reason ?? "-"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Positions */}
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="h4" sx={{ mb: 1.5 }}>
                オープンポジション
              </Typography>
              {positionList.length === 0 ? (
                <Typography variant="body2" sx={{ color: "text.secondary", py: 2 }}>
                  ポジションなし
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {positionList.map((pos, i) => {
                    const pl =
                      pos.profit_loss ?? pos.unrealizedPL ?? pos.pl ?? 0;
                    const side =
                      pos.direction ?? pos.side ?? pos.type ?? "";
                    const precision = pricePrecision(
                      pos.instrument ?? pos.pair ?? ""
                    );
                    return (
                      <Box
                        key={pos.id ?? i}
                        sx={{
                          bgcolor: "#111820",
                          borderRadius: 2,
                          p: 1.5,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            mb: 0.5,
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: "0.8125rem",
                              fontWeight: 600,
                              fontFamily: "'JetBrains Mono', monospace",
                            }}
                          >
                            {(pos.instrument ?? pos.pair ?? "").replace("_", "/")}
                          </Typography>
                          <Typography
                            sx={{
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              color:
                                side === "BUY" || side === "buy"
                                  ? "success.main"
                                  : "error.main",
                            }}
                          >
                            {side}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 0.5,
                          }}
                        >
                          <Typography variant="body2" sx={{ color: "text.secondary" }}>
                            数量:{" "}
                            {Number(
                              pos.units ?? pos.quantity ?? 0
                            ).toLocaleString()}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "text.secondary" }}>
                            エントリー:{" "}
                            {pos.entry_price != null
                              ? Number(pos.entry_price).toFixed(precision)
                              : "-"}
                          </Typography>
                          {pos.stop_loss != null && (
                            <Typography variant="body2" sx={{ color: "error.main" }}>
                              SL: {Number(pos.stop_loss).toFixed(precision)}
                            </Typography>
                          )}
                          {pos.take_profit != null && (
                            <Typography variant="body2" sx={{ color: "success.main" }}>
                              TP: {Number(pos.take_profit).toFixed(precision)}
                            </Typography>
                          )}
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "0.8125rem",
                            fontWeight: 600,
                            color: pl >= 0 ? "success.main" : "error.main",
                            mt: 0.5,
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        >
                          {formatPL(pl)}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
