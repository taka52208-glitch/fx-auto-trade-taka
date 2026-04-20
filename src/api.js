import axios from "axios";
import config from "./config.js";

const api = axios.create({
  get baseURL() {
    return config.apiUrl;
  },
  timeout: 30000,
});

// Intercept requests to always use the latest baseURL
api.interceptors.request.use((cfg) => {
  cfg.baseURL = config.apiUrl;
  return cfg;
});

export const fetchAccount = () =>
  api.get("/api/account").then((r) => r.data);

export const fetchPositions = () =>
  api.get("/api/positions").then((r) => r.data);

export const fetchTrades = () =>
  api.get("/api/trades").then((r) => r.data);

export const fetchAllTrades = () =>
  api.get("/api/trades?limit=0&status=CLOSED").then((r) => r.data);

export const fetchBotStatus = () =>
  api.get("/api/bot/status").then((r) => r.data);

export const startBot = () =>
  api.post("/api/bot/start").then((r) => r.data);

export const stopBot = () =>
  api.post("/api/bot/stop").then((r) => r.data);

export const fetchSignals = () =>
  api.get("/api/signals").then((r) => r.data);

export const fetchStats = () =>
  api.get("/api/stats").then((r) => r.data);

export const fetchConfig = () =>
  api.get("/api/config").then((r) => r.data);

export const saveConfig = (data) =>
  api.put("/api/config", data).then((r) => r.data);

export const runBacktest = (params) =>
  api.post("/api/backtest", params).then((r) => r.data);

export const fetchCandles = (instrument, granularity, count = 200) =>
  api
    .get("/api/candles", { params: { instrument, granularity, count } })
    .then((r) => r.data);

export default api;
