import { useMemo, useState } from "react";
import { QUITTERS_DAY } from "./api";
import { addDays, fmt } from "./dates";

// Baby-due-date-pool style calendar: every friend's pick sits on its day.
export type Bet = { name: string | null; x?: string | null; anon?: boolean; d: string | null };
export type CalProps = {
  start: string; ends: string; today: string;
  bets: Bet[]; days?: { d: string; k: "checkin" | "shield" }[];
  diedOn?: string | null; selected?: string | null; onSelect?: (d: string) => void; mine?: string | null;
};

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const TONES = ["#13756d", "#1d1b18", "#8a6a3b", "#4f6f8f", "#7a4a6a", "#5c7a3a"];
export const tone = (name: string) => TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
export const initials = (name: string) => name.trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

function dow(d: string) { const [y, m, day] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, day)).getUTCDay(); }

export function Calendar({ start, ends, today, bets, days = [], diedOn, selected, onSelect, mine }: CalProps) {
  const byDay = useMemo(() => {
    const m = new Map<string, Bet[]>();
    for (const b of bets) if (b.d) m.set(b.d, [...(m.get(b.d) ?? []), b]);
    return m;
  }, [bets]);
  const kinds = useMemo(() => new Map(days.map(x => [x.d, x.k])), [days]);
  const cells: (string | null)[] = [];
  for (let i = 0; i < dow(start); i++) cells.push(null);
  for (let d = start; d <= ends; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);

  return (
    <div className="q-cal" role="grid" aria-label={`Bets from ${fmt(start)} to ${fmt(ends)}`}>
      {DOW.map((x, i) => <div key={i} className="q-cal-dow" aria-hidden="true">{x}</div>)}
      {cells.map((d, i) => {
        if (!d) return <div key={i} className="q-cal-pad" />;
        const list = byDay.get(d) ?? [];
        const k = kinds.get(d);
        const dead = diedOn === d;
        const past = d < today && !k && d >= start && (!diedOn || d < diedOn);
        const pickable = !!onSelect && !diedOn && d > today;
        const cls = ["q-cal-day", k === "checkin" && "ok", k === "shield" && "shield", past && "miss", dead && "dead",
          d === today && "today", d === selected && "sel", d === QUITTERS_DAY && "qday", pickable && "pick", d === mine && "mine"].filter(Boolean).join(" ");
        const label = `${fmt(d)}${d === QUITTERS_DAY ? ", Quitter's Day" : ""}${k === "checkin" ? ", checked in" : k === "shield" ? ", shield used" : ""}${dead ? ", died" : ""}${list.length ? `, ${list.length} ${list.length === 1 ? "bet" : "bets"}` : ""}`;
        const body = (
          <>
            <span className="q-cal-n">{Number(d.slice(8))}{d.slice(5, 7) === "02" && d.endsWith("-01") ? <small> Feb</small> : d === start ? <small> {fmt(d).slice(0, 3)}</small> : null}</span>
            {k === "checkin" && <span className="q-cal-tick" aria-hidden="true" />}
            {k === "shield" && <span className="q-cal-shield" aria-hidden="true" />}
            {dead && <svg className="q-cal-tomb" viewBox="0 0 20 22" aria-hidden="true"><path d="M3 21 L3 9 C3 1.5 17 1.5 17 9 L17 21 Z" fill="#d9d4c7" stroke="#1d1b18" strokeWidth="1.6" /><path d="M7.5 10h5M10 7.5v6" stroke="#1d1b18" strokeWidth="1.3" /></svg>}
            {list.length > 0 && (
              <span className="q-cal-chips" aria-hidden="true">
                {list.slice(0, 3).map((b, j) => <Face key={j} name={b.name} x={b.x} />)}
                {list.length > 3 && <i className="more">+{list.length - 3}</i>}
              </span>
            )}
          </>
        );
        return pickable || (onSelect && list.length)
          ? <button key={d} type="button" className={cls} aria-label={label} aria-pressed={d === selected} onClick={() => onSelect?.(d)}>{body}</button>
          : <div key={d} className={cls} aria-label={label} role="gridcell">{body}</div>;
      })}
    </div>
  );
}

/** A friend's face: their X profile picture when they gave a handle, otherwise initials. */
export function Face({ name, x, size }: { name: string | null; x?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const style = { background: name ? tone(name) : "#9a958a", ...(size ? { width: size, height: size, fontSize: size * 0.38 } : {}) };
  if (x && !broken) return <i className="q-face" style={style}><img src={`https://unavatar.io/x/${x}?fallback=false`} alt="" loading="lazy" onError={() => setBroken(true)} /></i>;
  return <i className="q-face" style={style}>{name ? initials(name) : "?"}</i>;
}

export function DayList({ d, bets, believers }: { d: string | null; bets: Bet[]; believers?: Bet[] }) {
  const list = d ? bets.filter(b => b.d === d) : [];
  return (
    <div className="q-daylist">
      {d && <p><b>{fmt(d)}{d === QUITTERS_DAY ? " (Quitter's Day)" : ""}:</b> {list.length ? list.map(b => b.name ?? "Anonymous").join(", ") : "no bets yet"}</p>}
      {believers && believers.length > 0 && <p><b>Makes it to Feb 15:</b> {believers.map(b => b.name ?? "Anonymous").join(", ")}</p>}
    </div>
  );
}
