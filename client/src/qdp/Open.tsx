import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { Shell } from "./Shell";
import { api, type OpenStats } from "./api";
import { nw } from "./text";

const LAUNCH = "2026-12-16";

type Metric = "visitors" | "pools" | "picks" | "checkins" | "revenue";
const METRICS: { k: Metric; label: string }[] = [
  { k: "visitors", label: "Visitors" },
  { k: "pools", label: "Pools started" },
  { k: "picks", label: "Picks" },
  { k: "checkins", label: "Check-ins" },
  { k: "revenue", label: "Revenue" },
];

// What shipped, in order. Add a line every day; this is the build-in-public log.
const LOG: { d: string; t: string }[] = [
  { d: "2026-12-17", t: "This page. Every number is live and pulled straight from the database." },
  { d: "2026-12-17", t: "Share sheet that works like your phone's, an Instagram story image, and a Venmo-style invite for friends." },
  { d: "2026-12-16", t: "Every pool gets its own link preview image: the resolution plus a calendar of who bet on which day." },
  { d: "2026-12-16", t: "Leaderboard on the home page. Friends' X profile photos show up on the calendar." },
  { d: "2026-12-16", t: "Dropped the tombstones. The calendar is the product now." },
  { d: "2026-12-16", t: "Picking a date is free forever. Washington gambling law killed the $5-per-pick idea." },
  { d: "2026-12-16", t: "Launched the Quit-Date Pool: friends pick the day you quit your resolution." },
  { d: "2026-12-12", t: "Tried a board game, then an \"anti-resolution\" app. Neither stuck." },
  { d: "2026-12-11", t: "First version of the site. A public wall of resolutions." },
];

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const daysSince = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;

export default function Open() {
  const [s, setS] = useState<OpenStats | null>(null);
  const [err, setErr] = useState(false);
  const [m, setM] = useState<Metric>("visitors");
  useEffect(() => { api.open().then(setS).catch(() => setErr(true)); }, []);

  return (
    <Shell title="Open: every number, live · Resolutions With Friends">
      <p className="q-kicker">Open startup</p>
      <h1 className="q-h2 big">{nw("Every number, live. Including the embarrassing ones.")}</h1>
      <p className="q-lede">{nw("Resolutions With Friends is built in public. This page reads straight from the database every time you load it. Test pools are left out.")}</p>

      {err && <p className="q-note">Couldn't load the numbers. Refresh in a minute.</p>}
      {!s && !err && <p className="q-note">Counting…</p>}
      {s && <Body s={s} m={m} setM={setM} />}

      <h2 className="q-h2 q-open-sec">Build log</h2>
      <ol className="q-log">
        {LOG.map((e, i) => (
          <li key={i}><time>{day(e.d)}</time><span>{nw(e.t)}</span></li>
        ))}
      </ol>

      <p className="q-open-end">{nw("Want a number that isn't here? Ask Pep on X.")} <Link href="/start">Or start your own pool.</Link></p>
    </Shell>
  );
}

function Body({ s, m, setM }: { s: OpenStats; m: Metric; setM: (m: Metric) => void }) {
  const live = daysSince(LAUNCH, s.today);
  const tiles: { v: string; l: string; sub?: string }[] = [
    { v: money(s.revenue), l: "Revenue", sub: s.paying_pools ? `from ${s.paying_pools} pool${s.paying_pools === 1 ? "" : "s"}` : "nobody has paid yet" },
    { v: String(s.pools), l: "Pools started", sub: `${s.pools_today} today` },
    { v: String(s.picks), l: "Friends' picks", sub: `${s.picks_today} today` },
    { v: String(s.visitors), l: "Visitors", sub: `${s.visitors_today} today` },
    { v: String(s.alive), l: "Still going", sub: `${s.quit} quit, ${s.survived} made it` },
    { v: String(live), l: `Day${live === 1 ? "" : "s"} live`, sub: `since ${day(LAUNCH)}` },
  ];
  const funnel = [
    { l: "Visited the site", n: s.visitors },
    { l: "Opened the start page", n: s.start_visitors },
    { l: "Started a pool", n: s.pools },
    { l: "Got at least one pick", n: s.pools_with_picks },
    { l: "Paid for anything", n: s.paying_pools },
  ];
  const skus = [
    { k: "shield", l: "Streak shield", p: 3 },
    { k: "unmask", l: "Unmask anonymous bets", p: 5 },
    { k: "handle", l: "Custom link", p: 9 },
  ];

  return (
    <>
      <div className="q-tiles">
        {tiles.map(t => (
          <div className="q-tile" key={t.l}>
            <b>{t.v}</b>
            <span>{t.l}</span>
            {t.sub && <small>{t.sub}</small>}
          </div>
        ))}
      </div>

      <h2 className="q-h2 q-open-sec">Every day since launch</h2>
      <div className="q-seg q-open-tabs" role="tablist">
        {METRICS.map(x => (
          <button key={x.k} role="tab" aria-selected={m === x.k} className={m === x.k ? "on" : ""} onClick={() => setM(x.k)}>{x.label}</button>
        ))}
      </div>
      <Bars series={s.series} m={m} />
      <details className="q-open-table">
        <summary>Show as a table</summary>
        <div className="q-table-wrap">
          <table className="q-table">
            <thead><tr><th>Day</th><th className="n">Visitors</th><th className="n">Pools</th><th className="n">Picks</th><th className="n">Check-ins</th><th className="n">Revenue</th></tr></thead>
            <tbody>
              {[...s.series].reverse().map(r => (
                <tr key={r.d}><td>{day(r.d)}</td><td className="n">{r.visitors}</td><td className="n">{r.pools}</td><td className="n">{r.picks}</td><td className="n">{r.checkins}</td><td className="n">{money(r.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <h2 className="q-h2 q-open-sec">Funnel</h2>
      <div className="q-table-wrap">
        <table className="q-table">
          <thead><tr><th>Step</th><th className="n">People</th><th className="n">From the step before</th></tr></thead>
          <tbody>
            {funnel.map((f, i) => (
              <tr key={f.l}><td>{f.l}</td><td className="n"><b>{f.n}</b></td><td className="n">{i === 0 ? "" : pct(f.n, funnel[i - 1].n)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="q-open-note">{nw("Visitors are counted from Dec 17, when tracking started. One random ID per browser, no cookies, nothing personal.")}</p>

      <h2 className="q-h2 q-open-sec">How the resolutions are doing</h2>
      <div className="q-table-wrap">
        <table className="q-table">
          <tbody>
            <tr><td>Still going</td><td className="n"><b>{s.alive}</b></td></tr>
            <tr><td>Quit</td><td className="n"><b>{s.quit}</b></td></tr>
            <tr><td>Made it to Feb 15</td><td className="n"><b>{s.survived}</b></td></tr>
            <tr><td>Checked in today</td><td className="n"><b>{s.checked_today}</b> of {s.alive}</td></tr>
            <tr><td>Median days before quitting</td><td className="n"><b>{s.median_kept ?? "–"}</b></td></tr>
            <tr><td>Most-picked quit day</td><td className="n"><b>{s.top_quit_day ? day(s.top_quit_day) : "–"}</b></td></tr>
            <tr><td>Picks per pool</td><td className="n"><b>{s.pools ? (s.picks / s.pools).toFixed(1) : "–"}</b></td></tr>
            <tr><td>Friends who picked "Never"</td><td className="n"><b>{s.never_picks}</b></td></tr>
            <tr><td>Anonymous picks</td><td className="n"><b>{s.anon_picks}</b></td></tr>
            <tr><td>Friends who want email alerts</td><td className="n"><b>{s.emails}</b></td></tr>
            <tr><td>Hosts who added their X handle</td><td className="n"><b>{s.x_hosts}</b> of {s.pools}</td></tr>
            <tr><td>Pools on the public leaderboard</td><td className="n"><b>{s.public_pools}</b></td></tr>
          </tbody>
        </table>
      </div>

      <h2 className="q-h2 q-open-sec">Revenue by product</h2>
      <div className="q-table-wrap">
        <table className="q-table">
          <thead><tr><th>Product</th><th className="n">Price</th><th className="n">Sold</th><th className="n">Revenue</th></tr></thead>
          <tbody>
            {skus.map(k => (
              <tr key={k.k}><td>{k.l}</td><td className="n">{money(k.p)}</td><td className="n">{s.by_sku[k.k]?.n ?? 0}</td><td className="n"><b>{money(s.by_sku[k.k]?.usd ?? 0)}</b></td></tr>
            ))}
            <tr><td><strong>Total</strong></td><td /><td className="n">{Object.values(s.by_sku).reduce((a, b) => a + b.n, 0)}</td><td className="n"><b>{money(s.revenue)}</b></td></tr>
          </tbody>
        </table>
      </div>
      <p className="q-open-note">{nw("Friends never pay. Only the person with the resolution can buy extras. Revenue is before Stripe fees.")}</p>
    </>
  );
}

function Bars({ series, m }: { series: OpenStats["series"]; m: Metric }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, Math.round(el.clientWidth - 20))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const vals = series.map(r => r[m]);
  const max = Math.max(1, ...vals);
  const ticks = useMemo(() => {
    const raw = max / 4, mag = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
    const step = max <= 4 ? 1 : [1, 2, 2.5, 5, 10].map(f => f * mag).find(x => x >= raw)!;
    const top = Math.ceil(max / step) * step;
    return { top, list: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
  }, [max]);
  const H = W < 500 ? 200 : 220, L = 44, B = 26, T = 10;
  const pw = W - L - 8, ph = H - B - T;
  const slot = pw / Math.max(series.length, 1);
  const bw = Math.min(36, slot - 2);
  const fmt = (v: number) => (m === "revenue" ? money(v) : String(v));
  const label = METRICS.find(x => x.k === m)!.label;
  const every = Math.ceil(series.length / Math.max(2, Math.floor(pw / 70)));

  return (
    <div className="q-bars" ref={box} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} per day`}>
        {ticks.list.map(t => {
          const y = T + ph - (t / ticks.top) * ph;
          return (
            <g key={t}>
              <line x1={L} x2={W - 8} y1={y} y2={y} stroke="#d8d2c4" strokeWidth="1" />
              <text x={L - 8} y={y + 4} textAnchor="end" className="q-bars-ax">{fmt(t)}</text>
            </g>
          );
        })}
        {series.map((r, i) => {
          const v = r[m];
          const h = (v / ticks.top) * ph;
          const x = L + i * slot + (slot - bw) / 2;
          const y = T + ph - h;
          const rad = Math.min(4, h / 2, bw / 2);
          return (
            <g key={r.d} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}>
              <rect x={L + i * slot} y={T} width={slot} height={ph} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${T + ph} V${y + rad} Q${x},${y} ${x + rad},${y} H${x + bw - rad} Q${x + bw},${y} ${x + bw},${y + rad} V${T + ph} Z`}
                  fill={hover === i ? "#0c5a53" : "#13756d"}
                />
              )}
              {i % every === 0 && <text x={x + bw / 2} y={H - 8} textAnchor="middle" className="q-bars-ax">{day(r.d)}</text>}
            </g>
          );
        })}
        <line x1={L} x2={W - 8} y1={T + ph} y2={T + ph} stroke="#1d1b18" strokeWidth="1" />
      </svg>
      {hover !== null && series[hover] && (
        <div className="q-bars-tip" style={{ left: `${((L + hover * slot + slot / 2) / W) * 100}%` }}>
          <strong>{day(series[hover].d)}</strong> {fmt(series[hover][m])} {m === "revenue" ? "" : label.toLowerCase()}
        </div>
      )}
    </div>
  );
}
