import { CHECKIN_DELAY, DAY, type Timing } from "./rules";

export type Role = "owner" | "witness";
/** Calendar date in Pacific time, as YYYYMMDD. */
const ymd = (ms: number) => new Date(ms - 8 * 3_600_000).toISOString().slice(0, 10).replaceAll("-", "");
const esc = (s: string) => s.replaceAll("\\", "\\\\").replaceAll(";", "\;").replaceAll(",", "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545 caps lines at 75 bytes. */
function fold(line: string) {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
}

export function weekly(role: Role, name: string, url: string, t: Timing) {
  // Owners answer the day check-ins open. Witnesses get two days later, once there may be an excuse.
  const first = t.start + CHECKIN_DELAY + (role === "witness" ? 2 * DAY : 0);
  return {
    first: ymd(first),
    rule: `FREQ=WEEKLY;UNTIL=${ymd(t.end - DAY)}T235959`,
    title: role === "owner" ? "Did you pay the price this week?" : `Judge ${name}’s week`,
    details: role === "owner"
      ? `Answer yes, no, or bring an excuse: ${url}`
      : `See whether ${name} paid up, and vote on any excuse: ${url}`,
  };
}

/** Times carry no zone, so they land at 6pm wherever the phone is. */
export function ics(role: Role, name: string, slug: string, t: Timing, now = Date.now()) {
  const url = `https://resolutionswithfriends.com/r/${slug}`;
  const stamp = new Date(now).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const event = (id: string, day: string, title: string, details: string, rule?: string) => [
    "BEGIN:VEVENT",
    `UID:${slug}-${id}@resolutionswithfriends.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T180000`,
    "DURATION:PT10M",
    ...(rule ? [`RRULE:${rule}`] : []),
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(details)}`,
    `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT",
  ];
  const w = weekly(role, name, url, t);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Resolutions With Friends//EN", "CALSCALE:GREGORIAN",
    ...event(role, w.first, w.title, w.details, w.rule),
    ...event(`quit-${role}`, ymd(t.quitDay),
      role === "owner" ? "Quitter’s Day: recommit, shrink or bury" : `Quitter’s Day: is ${name} still in?`,
      url),
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}

export function googleLink(role: Role, name: string, slug: string, t: Timing) {
  const w = weekly(role, name, `https://resolutionswithfriends.com/r/${slug}`, t);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: w.title, details: w.details,
    dates: `${w.first}T180000/${w.first}T181000`, recur: `RRULE:${w.rule}`,
  })}`;
}
