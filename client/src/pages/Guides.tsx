import { Link } from "wouter";
import { Page } from "@/ui";

const Start = () => <p><Link href="/make" className="button primary">Make your one resolution</Link></p>;

export const HowItWorks = () => <Page title="New Year’s resolutions with friends: how it works">
  <h1>Resolutions with friends, step by step</h1>
  <p>You get one resolution. You say what you will trade for it, and your friends help you stick with it. There is no app to install and no account to make.</p>
  <h2>Lock it in</h2>
  <p>Write what you will do and what you give up to make room, such as three runs a week traded for Saturday sleep-ins.</p>
  <h2>Bring friends</h2>
  <p>Two friends take seats. They can nudge you if the trade is too easy, and they vote on your excuses. Others can leave sealed notes, one for each check-in week.</p>
  <h2>Check in each week</h2>
  <p>Say yes, not this week, or what happened. A missed week costs one box, and the rest still count.</p>
  <Start />
</Page>;

const IDEAS: [string, string][] = [
  ["walk every evening after dinner", "the first episode of the night"],
  ["cook at home four nights a week", "Friday takeout"],
  ["call a parent every Sunday", "my Sunday scroll"],
  ["lift on Monday and Thursday", "two late nights"],
  ["read twenty pages before bed", "phone in bed"],
  ["take the kids to the park on Saturdays", "my golf mornings"],
  ["no drinks from Monday to Thursday", "the weeknight glass of wine"],
  ["write 500 words each weekday", "morning news"],
];
export const Ideas = () => <Page title="New Year’s resolution ideas, each with a trade">
  <h1>Resolution ideas, each with a trade</h1>
  <p>A resolution is easier to keep when you have decided what makes room for it.</p>
  <dl>{IDEAS.map(([goal, price]) => <div key={goal}>
    <dt>I will {goal}</dt>
    <dd>Trading in {price}. <Link href={`/make#${new URLSearchParams({ goal, price }).toString().replaceAll("+", "%20")}`}>Use this one</Link></dd>
  </div>)}</dl>
  <Start />
</Page>;

export const QuittersDay = () => <Page title="Quitter’s Day 2027 is January 8">
  <h1>Quitter’s Day is January 8, 2027</h1>
  <p>The second Friday of January is nicknamed Quitter’s Day, when many new resolutions are said to fade.</p>
  <p>Here it is a day to choose on purpose. Recommit to what you wrote, shrink it to something you will do, or bury it under a headstone with your own last words.</p>
  <p>Telling two friends beforehand means you do not have to decide alone.</p>
  <Start />
</Page>;

/** Add an entry only on the day something actually ships. */
const LOG: [string, string][] = [
  ["December 13, 2026", "Sealed notes, open seats, story picture with a code, a code page and these guides."],
  ["December 12, 2026", "Link previews for each resolution, a share step, numbered resolutions, verdicts before the season, a Cheers store and calendar reminders."],
];
export const Changelog = () => <Page title="Changelog">
  <h1>Changelog</h1>
  <dl className="log">{LOG.map(([day, what]) => <div key={day}><dt>{day}</dt><dd>{what}</dd></div>)}</dl>
</Page>;
