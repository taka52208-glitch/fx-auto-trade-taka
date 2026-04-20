import React, { useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  FormControl,
  InputLabel,
  Alert,
} from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchAllTrades } from "../api.js";
import StatCard from "../components/StatCard.jsx";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShowChartIcon from "@mui/icons-material/ShowChart";

function formatPL(e) {
  if (e == null || isNaN(e)) return "¥0";
  return `${e >= 0 ? "+" : ""}¥${Math.abs(e).toLocaleString()}`;
}

function plColor(e) {
  if (e == null || isNaN(e)) return "text.secondary";
  return e >= 0 ? "success.main" : "error.main";
}

export default function Trades() {
  const [filterInstrument, setFilterInstrument] = useState("all");
  const [sortBy, setSortBy] = useState("opened_at");
  const [sortOrder, setSortOrder] = useState("desc");

  const {
    data: rawTrades,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["allTrades"],
    queryFn: fetchAllTrades,
    refetchInterval: 30000,
  });

  const allTrades = useMemo(() => {
    if (!rawTrades) return [];
    return Array.isArray(rawTrades)
      ? rawTrades
      : Array.isArray(rawTrades.trades)
      ? rawTrades.trades
      : [];
  }, [rawTrades]);

  const instruments = useMemo(() => {
    const set = new Set(allTrades.map((t) => t.instrument ?? t.pair ?? ""));
    return Array.from(set).filter(Boolean);
  }, [allTrades]);

  const filtered = useMemo(() => {
    if (filterInstrument === "all") return allTrades;
    return allTrades.filter(
      (t) =>
        (t.instrument ?? t.pair ?? "") === filterInstrument
    );
  }, [allTrades, filterInstrument]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let aVal, bVal;
      if (sortBy === "opened_at") {
        aVal = new Date(a.opened_at ?? a.time ?? 0).getTime();
        bVal = new Date(b.opened_at ?? b.time ?? 0).getTime();
      } else if (sortBy === "profit_loss") {
        aVal = a.profit_loss ?? a.pl ?? a.realizedPL ?? 0;
        bVal = b.profit_loss ?? b.pl ?? b.realizedPL ?? 0;
      } else {
        aVal = a[sortBy] ?? 0;
        bVal = b[sortBy] ?? 0;
      }
      return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
    });
  }, [filtered, sortBy, sortOrder]);

  const summaryStats = useMemo(() => {
    const total = allTrades.length;
    let wins = 0;
    let totalPL = 0;
    allTrades.forEach((t) => {
      const pl = t.profit_loss ?? t.pl ?? t.realizedPL ?? 0;
      totalPL += Number(pl);
      if (Number(pl) > 0) wins++;
    });
    const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "0.0";
    return { total, wins, losses: total - wins, winRate, totalPL };
  }, [allTrades]);

  const perPairStats = useMemo(() => {
    const map = {};
    allTrades.forEach((t) => {
      const ins = t.instrument ?? t.pair ?? "Unknown";
      if (!map[ins]) map[ins] = { trades: 0, wins: 0, pl: 0 };
      const pl = Number(t.profit_loss ?? t.pl ?? t.realizedPL ?? 0);
      map[ins].trades++;
      map[ins].pl += pl;
      if (pl > 0) map[ins].wins++;
    });
    return Object.entries(map).map(([pair, v]) => ({
      pair,
      trades: v.trades,
      winRate:
        v.trades > 0 ? ((v.wins / v.trades) * 100).toFixed(1) : "0.0",
      pl: v.pl,
    }));
  }, [allTrades]);

  const cumulativePL = useMemo(() => {
    const sorted = [...allTrades].sort(
      (a, b) =>
        new Date(a.opened_at ?? a.time ?? 0).getTime() -
        new Date(b.opened_at ?? b.time ?? 0).getTime()
    );
    let cum = 0;
    return sorted.map((t, i) => {
      cum += Number(t.profit_loss ?? t.pl ?? t.realizedPL ?? 0);
      return {
        index: i + 1,
        value: cum,
        label: `#${i + 1}`,
      };
    });
  }, [allTrades]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortOrder("desc");
    }
  };

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return null;
    return sortOrder === "asc" ? (
      <ArrowUpwardIcon sx={{ fontSize: 12, ml: 0.5 }} />
    ) : (
      <ArrowDownwardIcon sx={{ fontSize: 12, ml: 0.5 }} />
    );
  };

  if (isError) {
    return (
      <Box>
        <Typography variant="h1" sx={{ mb: 3 }}>
          取引結果
        </Typography>
        <Alert severity="error">取引データの取得に失敗しました</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h1" sx={{ mb: 3 }}>
        取引結果
      </Typography>

      {/* Summary stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <StatCard
            icon={ReceiptLongIcon}
            label="総取引数"
            value={summaryStats.total.toLocaleString()}
            sub={`${summaryStats.wins}勝 / ${summaryStats.losses}敗`}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            icon={EmojiEventsIcon}
            label="勝率"
            value={`${summaryStats.winRate}%`}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            icon={ShowChartIcon}
            label="累計損益"
            value={formatPL(summaryStats.totalPL)}
            valueColor={plColor(summaryStats.totalPL)}
          />
        </Grid>
      </Grid>

      {/* Per-pair stats */}
      {perPairStats.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
            <Typography variant="h4" sx={{ mb: 1.5 }}>
              通貨ペア別成績
            </Typography>
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>ペア</TableCell>
                    <TableCell>取引数</TableCell>
                    <TableCell>勝率</TableCell>
                    <TableCell>損益</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {perPairStats.map((row) => (
                    <TableRow key={row.pair}>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {row.pair.replace("_", "/")}
                      </TableCell>
                      <TableCell>{row.trades}</TableCell>
                      <TableCell>{row.winRate}%</TableCell>
                      <TableCell
                        sx={{
                          color: row.pl >= 0 ? "success.main" : "error.main",
                        }}
                      >
                        {formatPL(row.pl)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Cumulative PL chart */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
          <Typography variant="h4" sx={{ mb: 1.5 }}>
            累積損益チャート
          </Typography>
          {cumulativePL.length < 2 ? (
            <Typography variant="body2" sx={{ color: "text.secondary", py: 2 }}>
              チャート表示には2件以上の取引が必要です
            </Typography>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={cumulativePL}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2332" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8b949e", fontSize: 11 }}
                  axisLine={{ stroke: "#1a2332" }}
                  tickLine={{ stroke: "#1a2332" }}
                  interval="preserveStartEnd"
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
                  formatter={(v) => [formatPL(v), "累積損益"]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#1976d2"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Trade history table */}
      <Card>
        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
              mb: 1.5,
            }}
          >
            <Typography variant="h4">
              取引履歴（{filtered.length}件）
            </Typography>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>通貨ペア</InputLabel>
              <Select
                value={filterInstrument}
                label="通貨ペア"
                onChange={(e) => setFilterInstrument(e.target.value)}
              >
                <MenuItem value="all">全て</MenuItem>
                {instruments.map((ins) => (
                  <MenuItem key={ins} value={ins}>
                    {ins.replace("_", "/")}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {isLoading ? (
            <Typography variant="body2" sx={{ color: "text.secondary", py: 2 }}>
              読み込み中...
            </Typography>
          ) : sorted.length === 0 ? (
            <Typography variant="body2" sx={{ color: "text.secondary", py: 2 }}>
              取引履歴がありません
            </Typography>
          ) : (
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell
                      onClick={() => toggleSort("opened_at")}
                      sx={{ cursor: "pointer", userSelect: "none" }}
                    >
                      <Box sx={{ display: "inline-flex", alignItems: "center" }}>
                        日時
                        <SortIcon col="opened_at" />
                      </Box>
                    </TableCell>
                    <TableCell>ペア</TableCell>
                    <TableCell>方向</TableCell>
                    <TableCell>エントリー</TableCell>
                    <TableCell>決済</TableCell>
                    <TableCell>決済理由</TableCell>
                    <TableCell
                      onClick={() => toggleSort("profit_loss")}
                      sx={{ cursor: "pointer", userSelect: "none" }}
                    >
                      <Box sx={{ display: "inline-flex", alignItems: "center" }}>
                        損益
                        <SortIcon col="profit_loss" />
                      </Box>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sorted.map((t, i) => {
                    const pl =
                      t.profit_loss ?? t.pl ?? t.realizedPL ?? 0;
                    const side =
                      t.direction ?? t.side ?? t.type ?? "";
                    const ins = t.instrument ?? t.pair ?? "";
                    const precision =
                      ins === "USD_JPY" ||
                      ins === "GBP_JPY" ||
                      ins === "EUR_JPY" ||
                      ins === "AUD_JPY"
                        ? 3
                        : 5;
                    return (
                      <TableRow key={t.id ?? i}>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {t.opened_at
                            ? new Date(t.opened_at).toLocaleString("ja-JP", {
                                year: "2-digit",
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : t.time
                            ? new Date(t.time).toLocaleString("ja-JP", {
                                year: "2-digit",
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "-"}
                        </TableCell>
                        <TableCell>{ins.replace("_", "/")}</TableCell>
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
                          {t.entry_price != null
                            ? Number(t.entry_price).toFixed(precision)
                            : t.open_price != null
                            ? Number(t.open_price).toFixed(precision)
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {t.exit_price != null
                            ? Number(t.exit_price).toFixed(precision)
                            : t.close_price != null
                            ? Number(t.close_price).toFixed(precision)
                            : "-"}
                        </TableCell>
                        <TableCell sx={{ color: "text.secondary" }}>
                          {t.close_reason ?? t.exit_reason ?? t.reason ?? "-"}
                        </TableCell>
                        <TableCell
                          sx={{
                            color: Number(pl) >= 0 ? "success.main" : "error.main",
                          }}
                        >
                          {formatPL(Number(pl))}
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
    </Box>
  );
}
