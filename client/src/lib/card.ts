/** Draws the 1080x1350 share image in the browser. */
export type CardData = { name: string; goal: string; price: string; ending: string | null; epitaph: string | null; hitCount: number; number?: number };

const INK = "#101636", PAPER = "#EEF2F8", BLUE = "#2438D6", MUTED = "#414B6B";
const DISPLAY = "'Alfa Slab One', serif", BODY = "'Atkinson Hyperlegible', sans-serif";

function wrap(c: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ").flatMap(w => {
    const parts: string[] = [];
    let cur = "";
    for (const ch of w) { if (c.measureText(cur + ch).width > max) { parts.push(cur); cur = ch; } else cur += ch; }
    return [...parts, cur];
  });
  const lines: string[] = [];
  for (const w of words) {
    const next = lines.length ? `${lines[lines.length - 1]} ${w}` : w;
    if (lines.length && c.measureText(next).width <= max) lines[lines.length - 1] = next;
    else lines.push(w);
  }
  return lines;
}

function block(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, font: string) {
  c.font = `${size}px ${font}`;
  const lines = wrap(c, text, max);
  lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.18));
  return { lines, end: y + lines.length * size * 1.18 };
}

export async function drawCard(d: CardData): Promise<Blob> {
  await Promise.all([document.fonts.load(`40px ${DISPLAY}`), document.fonts.load(`40px ${BODY}`)]);
  const canvas = Object.assign(document.createElement("canvas"), { width: 1080, height: 1350 });
  const c = canvas.getContext("2d")!;
  c.textBaseline = "top";
  if (d.ending === "buried") {
    c.fillStyle = INK; c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = PAPER;
    c.beginPath(); c.moveTo(110, 1180); c.lineTo(110, 520); c.arc(540, 520, 430, Math.PI, 0); c.lineTo(970, 1180); c.fill();
    c.fillStyle = INK; c.textAlign = "center";
    block(c, "Here lies", 540, 250, 700, 58, BODY);
    let y = block(c, `${d.name}’s resolution`, 540, 340, 700, 68, DISPLAY).end + 40;
    y = block(c, d.goal, 540, y, 720, 46, BODY).end + 48;
    if (d.epitaph) block(c, `“${d.epitaph}”`, 540, y, 720, 46, DISPLAY);
    c.fillStyle = PAPER;
    block(c, "resolutionswithfriends.com", 540, 1250, 900, 40, BODY);
  } else {
    c.fillStyle = PAPER; c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = INK;
    if (d.number) { c.fillStyle = MUTED; block(c, `Resolution #${d.number} of 2027`, 90, 70, 900, 40, BODY); c.fillStyle = INK; }
    let y = block(c, `${d.name} will`, 90, 150, 900, 48, BODY).end + 16;
    const size = d.goal.length > 50 ? 76 : 96;
    y = block(c, d.goal, 90, y, 900, size, DISPLAY).end + 70;
    c.fillStyle = MUTED;
    y = block(c, "and is trading in", 90, y, 900, 48, BODY).end + 24;
    c.fillStyle = INK;
    const price = block(c, d.price, 90, y, 900, 76, DISPLAY);
    c.strokeStyle = BLUE; c.lineWidth = 9; c.lineCap = "round";
    price.lines.forEach((l, i) => {
      const w = c.measureText(l).width, ly = y + i * 76 * 1.18 + 88;
      c.beginPath(); c.moveTo(78, ly + 8); c.quadraticCurveTo(90 + w / 2, ly - 16, 104 + w, ly + 2); c.stroke();
    });
    c.fillStyle = INK;
    block(c, "Come cheer them on.", 90, 1160, 900, 48, DISPLAY);
    c.fillStyle = MUTED;
    block(c, "resolutionswithfriends.com", 90, 1250, 900, 40, BODY);
  }
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error("Card failed"))), "image/png"));
}
