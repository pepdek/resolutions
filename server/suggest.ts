// "Write one for me": three resolution ideas from Cloudflare Workers AI, with a hand-written
// fallback if the model is busy. Only fixed category and tone values reach the prompt.
// Tried in order; Cloudflare retires models, so there is more than one.
const MODELS = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fp8", "@cf/meta/llama-3.2-3b-instruct"];
type AI = { run(model: string, input: unknown): Promise<unknown> };

const CATS = {
  personal: "personal life and habits (sleep, phone use, reading, journaling, family)",
  social: "friends, dating, family and how they treat people (calls, texts, plans, online behavior)",
  business: "work, career, side projects and founders (shipping, sales, posting online, meetings, revenue)",
  health: "movement and everyday health habits (steps, workouts, cooking, water, sleep) with no weight-loss or dieting targets",
  money: "spending, saving and money habits (takeout, impulse buys, subscriptions, saving a set amount)",
} as const;
type Cat = keyof typeof CATS;
type Tone = "basic" | "unhinged";

const FALLBACK: Record<Cat, Record<Tone, string[]>> = {
  personal: {
    basic: ["Read 10 pages every night", "Phone out of the bedroom", "Journal for 5 minutes every morning", "Make my bed every day", "One screen-free evening a week"],
    unhinged: ["Stop googling my own symptoms", "Reply to texts within a day like a functioning adult", "Stop rewatching The Office", "Unsubscribe from every newsletter I ignore", "Go one month without saying 'I'm so tired'"],
  },
  social: {
    basic: ["Call my mom every week", "Plan one thing with friends every month", "Send one thank-you text a week", "Date night every week", "Remember everyone's birthday"],
    unhinged: ["Don't text my ex", "Stop arguing with strangers online", "Stop leaving people on read for a week", "No more 'we should hang out' without a date", "Stop checking who viewed my story"],
  },
  business: {
    basic: ["Post on X every weekday", "Ship one side project a month", "Inbox zero every Friday", "Cold email 5 people a day", "No meetings before 10am"],
    unhinged: ["Never say 'circle back' again", "Launch before it's ready", "Stop buying domains I'll never use", "Hit $1k MRR or delete the repo", "Stop rewriting the landing page"],
  },
  health: {
    basic: ["10,000 steps a day", "Gym 4x a week", "Cook dinner at home 5 nights a week", "Sleep 8 hours", "Drink water before coffee"],
    unhinged: ["Take the stairs every single time", "Stop calling a burrito a 'cheat meal'", "Stretch before standing up like an old man", "Walk every phone call", "Actually use the gym I pay for"],
  },
  money: {
    basic: ["Save $500 a month", "No DoorDash", "Cancel one subscription a month", "Pack lunch 4 days a week", "Check my bank account every Sunday"],
    unhinged: ["Stop buying what TikTok tells me to", "No Amazon after 10pm", "Stop paying for 4 streaming apps", "No more 'it was on sale' purchases", "Delete saved cards from every app"],
  },
};

const pick = (a: string[], n: number) => [...a].sort(() => Math.random() - 0.5).slice(0, n);

export async function suggest(url: URL, ai?: AI): Promise<Response> {
  const cat = url.searchParams.get("cat") as Cat;
  const tone: Tone = url.searchParams.get("tone") === "unhinged" ? "unhinged" : "basic";
  if (!(cat in CATS)) return Response.json({ error: "bad_category" }, { status: 400 });
  const headers = { "Cache-Control": "no-store" };
  if (ai) {
    try {
      const examples = FALLBACK[cat][tone].slice(0, 4).map(e => `- ${e}`).join("\n");
      const style = tone === "unhinged"
        ? "Unhinged: oddly specific, funny, self-roasting, the kind of line people screenshot and send to a group chat. Use a concrete detail (a time, an app, a number, a place). Still something a real person could actually do."
        : "Basic: normal, clear, doable, with one concrete detail (a number, a day, a time).";
      const input = {
        messages: [
          { role: "system", content: "You write New Year's resolutions for a social app where friends bet on the day you quit. Reply with only a JSON array of 3 strings. Each is 4 to 9 words, under 55 characters, plain English, sentence case, no emoji, no hashtags. Never mention weight loss, dieting, calories, body size, alcohol or drugs, self-harm, sex, crime, or insulting other people. Never repeat the examples." },
          { role: "user", content: `Topic: ${CATS[cat]}.\nStyle: ${style}\nThe tone of these, but different ideas:\n${examples}\nNumber ${Math.floor(Math.random() * 1e6)}.` },
        ],
        max_tokens: 160, temperature: 0.9,
      };
      let out: { response?: unknown } = {}, lastErr: unknown = null;
      for (const model of MODELS) {
        try { out = await ai.run(model, input) as { response?: unknown }; lastErr = null; break; } catch (e) { lastErr = e; }
      }
      if (lastErr) throw lastErr;
      const raw = out.response;
      const arr: unknown[] = Array.isArray(raw) ? raw : (() => { const m = String(raw ?? "").match(/\[[\s\S]*\]/); return m ? JSON.parse(m[0]) as unknown[] : []; })();
      const list = arr.length ? arr.filter((s): s is string => typeof s === "string")
        .map(s => s.trim().replace(/^["']|["'.]$/g, "")).filter(s => s.length >= 4 && s.length <= 70 && !/[#@<>]|https?:/i.test(s)) : [];
      const nice = list.map(t => t.charAt(0).toUpperCase() + t.slice(1).replace(/\btwitter\b/gi, "X")).filter((t, i, a) => a.indexOf(t) === i);
      // Unhinged keeps one hand-written line in the mix so the set always has a real laugh in it.
      const ideas = tone === "unhinged" ? [...nice.slice(0, 2), ...pick(FALLBACK[cat].unhinged.filter(f => !nice.includes(f)), 1)].sort(() => Math.random() - 0.5) : nice.slice(0, 3);
      if (nice.length >= 2) return Response.json({ ideas, source: "ai" }, { headers });
      if (url.searchParams.has("debug")) return Response.json({ raw: out });
    } catch (e) { if (url.searchParams.has("debug")) return Response.json({ error: String(e) }); }
  } else if (url.searchParams.has("debug")) return Response.json({ error: "no AI binding" });
  return Response.json({ ideas: pick(FALLBACK[cat][tone], 3), source: "list" }, { headers });
}
