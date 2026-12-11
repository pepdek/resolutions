import { createHash, randomBytes } from "node:crypto";
import { createResolution, getResolutionBySlug, recordProductEvent, recordReferral } from "../server/db";

const STARTER_NOTE = "Starter example — a transparent seed record, not a testimonial.";

type SeedSpec = {
  title: string;
  minimumBehavior: string;
  frequency: string;
  description: string;
  sourceIndex?: number;
};

const newSpecs: SeedSpec[] = [
  { title: "Make mornings less frantic", minimumBehavior: "Keep my phone away for the first 20 minutes", frequency: "5 mornings a week", description: "A calmer first move before the day gets loud." },
  { title: "Read ten pages before bed", minimumBehavior: "Read 10 pages of a real book", frequency: "Every night", description: "Small enough for a tired night, useful enough to compound." },
  { title: "Walk after lunch", minimumBehavior: "Take a 10-minute walk after lunch", frequency: "Weekdays", description: "A reset between the two halves of the day." },
  { title: "Call home on Sundays", minimumBehavior: "Call one person I love", frequency: "Once a week", description: "A tiny ritual for staying close across distance." },
  { title: "Drink water before coffee", minimumBehavior: "Finish one glass of water", frequency: "Every morning", description: "The least dramatic health intervention." },
  { title: "Close the laptop at six", minimumBehavior: "Write tomorrow's first task, then shut the laptop", frequency: "4 evenings a week", description: "An ending is part of the work too." },
  { title: "Make the bed, make the signal", minimumBehavior: "Make my bed before opening any app", frequency: "Every morning", description: "One completed thing before the feed begins." },
  { title: "Stretch the waiting time", minimumBehavior: "Stretch for five minutes while something loads", frequency: "Every day", description: "Turn dead time into a little care." },
  { title: "Learn one phrase", minimumBehavior: "Practice one phrase in a language I am learning", frequency: "Every day", description: "A global habit with a very small doorway." },
  { title: "Tidy one surface", minimumBehavior: "Clear one small surface before dinner", frequency: "Every evening", description: "Not the whole house. Just one landing place." },
  { title: "Save the first five", minimumBehavior: "Move five dollars into a savings pocket", frequency: "Once a week", description: "A tiny financial promise with no shame attached." },
  { title: "Take the stairs once", minimumBehavior: "Choose the stairs for one trip", frequency: "Every weekday", description: "A vote for the body I want to live in." },
  { title: "Find ten minutes of daylight", minimumBehavior: "Stand outside and notice the sky", frequency: "Every day", description: "The screen is not the only window." },
  { title: "Cook one ingredient from scratch", minimumBehavior: "Make one simple meal at home", frequency: "3 times a week", description: "A practical way to make the week feel more mine." },
  { title: "Ask before I spiral", minimumBehavior: "Send one honest help text instead of guessing", frequency: "Whenever I feel stuck", description: "A resolution to make support easier to receive." },
  { title: "A softer no-buy week", minimumBehavior: "Wait 24 hours before a non-essential purchase", frequency: "Every purchase", description: "More breathing room, less impulse theatre." },
  { title: "Leave a kind review", minimumBehavior: "Thank one person whose work helped me", frequency: "Once a week", description: "Make the invisible effort a little more visible." },
  { title: "Write one true sentence", minimumBehavior: "Write one sentence about how today actually felt", frequency: "Every night", description: "A journal habit for people who do not want a journal." },
  { title: "The 11pm kindness", minimumBehavior: "Be in bed by 11, even if sleep takes longer", frequency: "5 nights a week", description: "Rest is allowed to be imperfect too." },
  { title: "Dance to one whole song", minimumBehavior: "Put on one song and move until it ends", frequency: "Every day", description: "A wildly efficient mood change." },
  { title: "Sketch the nearest object", minimumBehavior: "Draw one object without erasing", frequency: "3 times a week", description: "Curiosity over quality. The page gets to be messy." },
  { title: "Take the long way home", minimumBehavior: "Add one beautiful detour", frequency: "Once a week", description: "A micro-adventure hiding inside an ordinary route." },
  { title: "Postcard from future me", minimumBehavior: "Write three lines to myself one year from now", frequency: "Once a month", description: "A small time capsule for a person still becoming." },
  { title: "The moonlight rule", minimumBehavior: "Look at the moon before I look at another screen", frequency: "3 nights a week", description: "A slightly ridiculous ritual that makes the night feel larger." },
];

const adaptations: SeedSpec[] = [
  { sourceIndex: 0, title: "Phone-free until I have shoes on", minimumBehavior: "Keep my phone away while I get dressed", frequency: "Weekdays", description: "An adapted version for a slower launch." },
  { sourceIndex: 0, title: "The first-song morning", minimumBehavior: "Play one song before checking notifications", frequency: "Every morning", description: "Keep the spirit, make the doorway smaller." },
  { sourceIndex: 1, title: "Two pages still count", minimumBehavior: "Read at least two pages before bed", frequency: "Every night", description: "The minimum version for a chaotic season." },
  { sourceIndex: 2, title: "Walk one block after lunch", minimumBehavior: "Walk one block and come back", frequency: "Weekdays", description: "A copy made for rainy days and packed calendars." },
  { sourceIndex: 3, title: "Voice note home", minimumBehavior: "Send a 60-second voice note to someone I love", frequency: "Once a week", description: "The long-distance remix." },
  { sourceIndex: 4, title: "Water before the first meeting", minimumBehavior: "Drink one glass before my first call", frequency: "Every workday", description: "Move the cue from coffee to calendar." },
  { sourceIndex: 5, title: "A real ending at five", minimumBehavior: "Write one closing sentence and leave the desk", frequency: "3 evenings a week", description: "The gentle version for people who cannot do a hard stop." },
  { sourceIndex: 6, title: "Clear one corner", minimumBehavior: "Reset one visible corner of the room", frequency: "Every evening", description: "A smaller, more forgiving tidy." },
  { sourceIndex: 7, title: "Stretch during the kettle", minimumBehavior: "Do three stretches while water boils", frequency: "Every morning", description: "Borrow a habit from the kitchen." },
  { sourceIndex: 8, title: "Phrase of the week", minimumBehavior: "Use one new phrase out loud", frequency: "Once a week", description: "A social remix of language learning." },
  { sourceIndex: 9, title: "The one-drawer reset", minimumBehavior: "Clear one drawer or basket", frequency: "Once a week", description: "For anyone whose surfaces are already losing." },
  { sourceIndex: 10, title: "Round-up savings", minimumBehavior: "Round one purchase down into savings", frequency: "Every day", description: "A playful money version with flexible amounts." },
  { sourceIndex: 11, title: "One stop early", minimumBehavior: "Get off one stop early and walk", frequency: "Twice a week", description: "Turn the commute into the habit." },
  { sourceIndex: 12, title: "Balcony daylight", minimumBehavior: "Stand at a window or balcony for five minutes", frequency: "Every morning", description: "The indoor version still counts." },
  { sourceIndex: 13, title: "One-pan dinner", minimumBehavior: "Cook one meal with one pan", frequency: "Once a week", description: "Less cleanup, more agency." },
  { sourceIndex: 14, title: "Ask one smaller question", minimumBehavior: "Ask for one specific piece of help", frequency: "Once a week", description: "Make receiving support concrete." },
  { sourceIndex: 15, title: "Wishlist, then wait", minimumBehavior: "Put an impulse buy on a 24-hour wishlist", frequency: "Every purchase", description: "A remix that keeps the desire without the rush." },
  { sourceIndex: 16, title: "Thank the behind-the-scenes person", minimumBehavior: "Send one thank-you to someone rarely credited", frequency: "Once a week", description: "A challenge to notice the hidden work." },
  { sourceIndex: 17, title: "Three-word journal", minimumBehavior: "Write three words about the day", frequency: "Every night", description: "The smallest possible reflection loop." },
  { sourceIndex: 18, title: "Screens down at 10:30", minimumBehavior: "Put screens away 30 minutes before bed", frequency: "3 nights a week", description: "An earlier cue for the same rest intention." },
  { sourceIndex: 19, title: "One-song kitchen concert", minimumBehavior: "Dance while making one snack or meal", frequency: "Every day", description: "A creative remix with a location cue." },
  { sourceIndex: 20, title: "Draw a line", minimumBehavior: "Draw one continuous line", frequency: "Every day", description: "The ultra-tiny version for busy creative people." },
  { sourceIndex: 21, title: "One new street", minimumBehavior: "Take one unfamiliar street on a walk", frequency: "Once a week", description: "A city-sized version of the long way home." },
  { sourceIndex: 22, title: "Future-me headline", minimumBehavior: "Write one headline from a year ahead", frequency: "Once a month", description: "A tiny, slightly theatrical planning ritual." },
  { sourceIndex: 23, title: "Moon before messages", minimumBehavior: "Look outside before opening messages at night", frequency: "3 nights a week", description: "A friendlier boundary around the last scroll." },
  { sourceIndex: 2, title: "Walk while the coffee cools", minimumBehavior: "Take a five-minute walk before the first sip", frequency: "Every morning", description: "A playful piggyback on a familiar cue." },
];

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function dateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

async function main() {
  const today = new Date();
  const startDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 90);
  const allSpecs = [...newSpecs, ...adaptations];
  const created: Array<{ slug: string; title: string; kind: "new" | "adapt" }> = [];
  const existingByIndex = new Map<number, Awaited<ReturnType<typeof getResolutionBySlug>>>();

  for (let index = 0; index < allSpecs.length; index += 1) {
    const spec = allSpecs[index];
    const slug = `seed50-${String(index + 1).padStart(2, "0")}`;
    const existing = await getResolutionBySlug(slug);
    if (existing) {
      existingByIndex.set(index, existing);
      created.push({ slug, title: existing.title, kind: spec.sourceIndex === undefined ? "new" : "adapt" });
      continue;
    }

    const ownerToken = randomBytes(24).toString("hex");
    const resolution = await createResolution({
      slug,
      creatorName: "Starter cohort",
      title: spec.title,
      description: `${STARTER_NOTE} ${spec.description}`,
      minimumBehavior: spec.minimumBehavior,
      frequency: spec.frequency,
      startDate,
      endDate,
      cadence: "weekly",
      creatorTokenHash: hashToken(ownerToken),
    });
    existingByIndex.set(index, resolution);
    const kind = spec.sourceIndex === undefined ? "new" : "adapt";
    await recordProductEvent({ eventType: "starter_resolution_created", resolutionId: resolution.id, metadata: JSON.stringify({ cohort: "first-50", kind }) });
    if (spec.sourceIndex !== undefined) {
      const source = existingByIndex.get(spec.sourceIndex);
      if (!source) throw new Error(`Missing source resolution for seed item ${index + 1}`);
      await recordReferral({ sourceResolutionId: source.id, targetResolutionId: resolution.id, kind: "adapt" });
      await recordProductEvent({ eventType: "starter_resolution_adapted", resolutionId: resolution.id, sourceResolutionId: source.id, metadata: JSON.stringify({ cohort: "first-50" }) });
    }
    created.push({ slug, title: resolution.title, kind });
  }

  console.log(JSON.stringify({ seeded: created.length, new: created.filter(item => item.kind === "new").length, adapted: created.filter(item => item.kind === "adapt").length, slugs: created.map(item => item.slug) }, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
