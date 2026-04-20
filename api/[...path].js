// Single serverless function handling all API routes (Vercel Hobby plan: max 12 functions)

const PAIRS = ["USD_JPY", "EUR_USD", "GBP_JPY", "EUR_JPY", "AUD_JPY", "GBP_USD"];
const BASE_PRICES = { USD_JPY: 155.5, EUR_USD: 1.085, GBP_JPY: 195.2, EUR_JPY: 168.7, AUD_JPY: 100.3, GBP_USD: 1.255 };
const PIP = { USD_JPY: 0.01, EUR_USD: 0.0001, GBP_JPY: 0.01, EUR_JPY: 0.01, AUD_JPY: 0.01, GBP_USD: 0.0001 };

function rand(a, b) { return a + Math.random() * (b - a); }
function p(pair) { return pair.includes("JPY") ? 3 : 5; }

function genCandles(inst, gran, count) {
  const pip = PIP[inst] || 0.01; let price = BASE_PRICES[inst] || 150;
  const c = []; const gm = { M15: 15, M30: 30, H1: 60, H4: 240, D: 1440 };
  const min = gm[gran] || 60; let t = Date.now() - count * min * 60000; const pr = p(inst);
  for (let i = 0; i < count; i++) {
    const v = pip * rand(20, 80); const o = price; const d = Math.random() > 0.48 ? 1 : -1;
    const cl = o + d * rand(0, v); const h = Math.max(o, cl) + rand(0, v * 0.5); const l = Math.min(o, cl) - rand(0, v * 0.5);
    c.push({ time: new Date(t).toISOString(), open: +o.toFixed(pr), high: +h.toFixed(pr), low: +l.toFixed(pr), close: +cl.toFixed(pr) });
    price = cl + (Math.random() - 0.5) * pip * 5; t += min * 60000;
  }
  return c;
}

function genAccount() { return { balance: 1000000 + Math.round(rand(-50000, 80000)), type: "demo" }; }

function genPositions() {
  const n = Math.floor(rand(0, 3)); const pos = []; const used = new Set();
  for (let i = 0; i < n; i++) {
    let pair; do { pair = PAIRS[Math.floor(rand(0, PAIRS.length))]; } while (used.has(pair)); used.add(pair);
    const pip = PIP[pair]; const base = BASE_PRICES[pair]; const pr = p(pair);
    const dir = Math.random() > 0.5 ? "BUY" : "SELL";
    const entry = base + (Math.random() - 0.5) * pip * 100;
    const cur = base + (Math.random() - 0.5) * pip * 50;
    const pl = dir === "BUY" ? (cur - entry) * 10000 : (entry - cur) * 10000;
    pos.push({ instrument: pair, direction: dir, units: Math.floor(rand(1, 5)) * 1000, entry_price: +entry.toFixed(pr), current_price: +cur.toFixed(pr), unrealized_pl: Math.round(pl), stop_loss: +(dir === "BUY" ? entry - pip * 50 : entry + pip * 50).toFixed(pr), take_profit: +(dir === "BUY" ? entry + pip * 100 : entry - pip * 100).toFixed(pr) });
  }
  return pos;
}

function genTrades(count = 50) {
  const trades = []; const now = Date.now();
  for (let i = 0; i < count; i++) {
    const pair = PAIRS[Math.floor(rand(0, PAIRS.length))];
    const pip = PIP[pair]; const base = BASE_PRICES[pair]; const pr = p(pair);
    const dir = Math.random() > 0.5 ? "BUY" : "SELL";
    const entry = base + (Math.random() - 0.5) * pip * 200;
    const eo = (Math.random() - 0.4) * pip * 150;
    const exit = dir === "BUY" ? entry + eo : entry - eo;
    const units = Math.floor(rand(1, 10)) * 1000;
    const pl = dir === "BUY" ? (exit - entry) * units : (entry - exit) * units;
    const ct = new Date(now - i * rand(3600000, 86400000));
    const ot = new Date(ct.getTime() - rand(1800000, 7200000));
    const reasons = ["TP", "SL", "反転シグナル", "手動クローズ"];
    trades.push({ id: `mock-${1000 - i}`, instrument: pair, direction: dir, units, entry_price: +entry.toFixed(pr), close_price: +exit.toFixed(pr), realized_pl: Math.round(pl), close_time: ct.toISOString(), open_time: ot.toISOString(), exit_reason: reasons[Math.floor(rand(0, reasons.length))] });
  }
  return trades;
}

function genSignals() {
  const sigs = ["BUY", "SELL", "WAIT"];
  const r = { BUY: "EMA12 > EMA50, RSI=42.3, ADX=31.5", SELL: "EMA12 < EMA50, RSI=68.1, ADX=28.7", WAIT: "ADX=18.2 < 25 (トレンド弱)" };
  return PAIRS.map(pair => { const s = sigs[Math.floor(rand(0, sigs.length))]; return { instrument: pair, signal: s, reason: r[s] }; });
}

function genStats() {
  const trades = genTrades(50); const ts = new Date(); ts.setUTCHours(0,0,0,0);
  let tp = 0, tot = 0, w = 0, l = 0;
  for (const t of trades) { tot += t.realized_pl; if (t.realized_pl > 0) w++; else if (t.realized_pl < 0) l++; if (new Date(t.close_time) >= ts) tp += t.realized_pl; }
  return { today_pl: Math.round(tp), total_pl: Math.round(tot), wins: w, losses: l };
}

function calcEMA(v, per) { const r = []; const k = 2/(per+1); let e = null; for (let i = 0; i < v.length; i++) { if (i < per-1) r.push(null); else if (i === per-1) { let s = 0; for (let j = 0; j < per; j++) s += v[j]; e = s/per; r.push(e); } else { e = v[i]*k+e*(1-k); r.push(e); } } return r; }
function calcATR(h, l, c, per) { const tr = []; for (let i = 0; i < h.length; i++) { if (i===0) tr.push(h[i]-l[i]); else tr.push(Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1]))); } const r = []; let a = null; for (let i = 0; i < tr.length; i++) { if (i<per-1) r.push(null); else if (i===per-1) { let s = 0; for (let j = 0; j < per; j++) s += tr[j]; a=s/per; r.push(a); } else { a=(a*(per-1)+tr[i])/per; r.push(a); } } return r; }

function runBacktest(body) {
  const { instrument, start_date, end_date, granularity = "H1" } = body;
  const sm = new Date(start_date).getTime(); const em = new Date(end_date).getTime();
  const gm = { M15:15, M30:30, H1:60, H4:240, D:1440 };
  const count = Math.min(Math.floor((em-sm)/((gm[granularity]||60)*60000)), 5000);
  const candles = genCandles(instrument, granularity, count);
  const closes = candles.map(c=>c.close); const highs = candles.map(c=>c.high); const lows = candles.map(c=>c.low);
  const sMA = calcEMA(closes,12); const lMA = calcEMA(closes,50); const atr = calcATR(highs,lows,closes,14);
  let bal = 1000000, peak = 1000000, maxDD = 0, pos = null;
  const trades = []; const eq = [{ date: candles[0]?.time, equity: bal }];
  for (let i = 51; i < candles.length; i++) {
    const price = closes[i]; const ca = atr[i];
    if (pos) { let closed = false, ep = price, er = "";
      if (pos.d==="BUY") { if (price<=pos.sl){ep=pos.sl;er="SL";closed=true;} else if (price>=pos.tp){ep=pos.tp;er="TP";closed=true;} }
      else { if (price>=pos.sl){ep=pos.sl;er="SL";closed=true;} else if (price<=pos.tp){ep=pos.tp;er="TP";closed=true;} }
      if (!closed&&((pos.d==="BUY"&&sMA[i-1]>=lMA[i-1]&&sMA[i]<lMA[i])||(pos.d==="SELL"&&sMA[i-1]<=lMA[i-1]&&sMA[i]>lMA[i]))) { er="反転"; closed=true; }
      if (closed) { const pl=pos.d==="BUY"?(ep-pos.e)*pos.u:(pos.e-ep)*pos.u; bal+=pl; trades.push({pl,exit_reason:er,time:candles[i].time}); eq.push({date:candles[i].time,equity:bal}); if(bal>peak)peak=bal; const dd=(peak-bal)/peak*100; if(dd>maxDD)maxDD=dd; pos=null; }
    }
    if (!pos&&ca>0&&sMA[i]!=null&&lMA[i]!=null) {
      const cu=sMA[i-1]<=lMA[i-1]&&sMA[i]>lMA[i]; const cd=sMA[i-1]>=lMA[i-1]&&sMA[i]<lMA[i];
      if (cu||cd) { const d=cu?"BUY":"SELL"; const sl=ca*2.5; const u=Math.floor((bal*0.02)/sl);
        if (u>0) pos={d,e:price,sl:d==="BUY"?price-sl:price+sl,tp:d==="BUY"?price+ca*4:price-ca*4,u}; }
    }
  }
  if (pos) { const lp=closes[closes.length-1]; const pl=pos.d==="BUY"?(lp-pos.e)*pos.u:(pos.e-lp)*pos.u; bal+=pl; trades.push({pl,exit_reason:"終了",time:candles[candles.length-1].time}); eq.push({date:candles[candles.length-1].time,equity:bal}); }
  const wins=trades.filter(t=>t.pl>0).length; const gp=trades.filter(t=>t.pl>0).reduce((s,t)=>s+t.pl,0); const gl=Math.abs(trades.filter(t=>t.pl<0).reduce((s,t)=>s+t.pl,0));
  return { total_trades:trades.length, win_rate:trades.length>0?+(wins/trades.length*100).toFixed(1):0, total_pl:Math.round(trades.reduce((s,t)=>s+t.pl,0)), max_drawdown:+maxDD.toFixed(2), profit_factor:gl>0?+(gp/gl).toFixed(2):0, equity_curve:eq };
}

const DEFAULT_CONFIG = {
  strategy:{sma_short_period:12,sma_long_period:50,rsi_period:14,rsi_upper_threshold:80,rsi_lower_threshold:20,adx_period:14,adx_threshold:25,trading_hours_start:15,trading_hours_end:3,ma_type:"EMA"},
  risk:{max_risk_percent:2,max_positions:3,atr_multiplier_sl:2.5,atr_multiplier_tp:4},
  notification:{email:"",on_trade:true,on_error:true,daily_report:false},
};

// Route handler
export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const url = req.url.split("?")[0].replace(/^\/api\//, "").replace(/\/$/, "");

  switch (url) {
    case "health": return res.json({ ok: true, mode: "mock", time: new Date().toISOString() });
    case "account": return res.json(genAccount());
    case "positions": return res.json(genPositions());
    case "trades": {
      const status = req.query.status || "ALL";
      const limit = req.query.limit === "0" ? 0 : parseInt(req.query.limit) || 50;
      let trades = genTrades(50);
      if (status === "CLOSED") trades = trades.filter(t => t.close_price != null);
      if (limit > 0) trades = trades.slice(0, limit);
      return res.json(trades);
    }
    case "candles": {
      const { instrument, granularity = "H1", count = "200" } = req.query;
      if (!instrument) return res.status(400).json({ error: "instrument required" });
      return res.json(genCandles(instrument, granularity, parseInt(count)));
    }
    case "signals": return res.json(genSignals());
    case "stats": return res.json(genStats());
    case "bot/status": return res.json({ status: "stopped", mode: "demo" });
    case "bot/start": return res.json({ ok: true, status: "running", mode: "demo" });
    case "bot/stop": return res.json({ ok: true, status: "stopped", mode: "demo" });
    case "config":
      if (req.method === "PUT") return res.json({ ok: true, config: { ...DEFAULT_CONFIG, ...req.body } });
      return res.json(DEFAULT_CONFIG);
    case "backtest":
      if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
      try { return res.json(runBacktest(req.body)); }
      catch (e) { return res.status(500).json({ error: e.message }); }
    default: return res.status(404).json({ error: "not found" });
  }
}
