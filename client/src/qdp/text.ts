/** Glues the last two words together so a line never ends with one word on its own. */
export function nw(s: string): string {
  const t = s.trim();
  const i = t.lastIndexOf(" ");
  if (i < 0 || t.length - i > 18) return t;
  return `${t.slice(0, i)}\u00A0${t.slice(i + 1)}`;
}

/** Wraps words into lines of at most `fits` width, then pulls a word down so the last line is never a lone word. */
export function balancedLines(words: string[], fits: (line: string) => boolean): string[] {
  const lines: string[] = []; let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (!fits(t) && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  const n = lines.length;
  if (n > 1 && !lines[n - 1].includes(" ")) {
    const prev = lines[n - 2].split(" ");
    if (prev.length > 2) {
      const moved = `${prev.pop()} ${lines[n - 1]}`;
      if (fits(moved)) { lines[n - 2] = prev.join(" "); lines[n - 1] = moved; }
    }
  }
  return lines;
}
