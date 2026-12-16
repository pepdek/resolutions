import { Link } from "wouter";
import { Page } from "@/ui";

export const Privacy = () => <Page title="Privacy">
  <h1>Privacy</h1>
  <p>The site stores what you type: your first name, your resolution and trade, friends’ names, sealed notes, check-ins, excuses, votes and roasts. There are no accounts, emails or passwords. To stop spam, it also keeps a scrambled form of your network address next to a count of what was sent from it.</p>
  <p>To learn what works, it also counts visits and shares against a random key kept in your browser, and remembers which invite group a page came from.</p>
  <p>The site also uses Google Analytics to count visits, new resolutions and friends joining. Google Analytics sets cookies and gets your network address, browser and device, and the pages you open. It never gets your name, your resolution, your trade, notes or anything else you type, and it never sees invite codes. Google handles that data under its <a href="https://policies.google.com/privacy" rel="noopener">privacy policy</a>. You can block it with the <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google Analytics opt-out add-on</a> or your browser’s tracker blocking.</p>
  <p>Anyone with a page’s six-character code can open it, the same as with the link.</p>
  <p>Anyone with a resolution’s link can read its page. Turning off “public wall” removes it from the wall only, so do not type anything you would not want forwarded.</p>
  <p>Your browser keeps private keys so the site knows which resolution is yours. Card payments run through Stripe, and card numbers never reach this site.</p>
  <p>To have a page deleted, email hello@resolutionswithfriends.com with its link.</p>
</Page>;

export const Terms = () => <Page title="Terms and refunds">
  <h1>Terms and refunds</h1>
  <p>Cheers, the things they send and season passes are novelties with no cash value. Cheers are kept in the browser that bought them and cannot be moved or cashed out. A season pass lasts until February 15, 2027. Founding membership is paid once: a gold number, and seven days pinned at the top of the public wall, counted from payment.</p>
  <p>If you were charged and nothing appeared, or charged twice, email hello@resolutionswithfriends.com and the money goes back.</p>
  <p>Tease the excuses, be kind to the people. Harassment, hate and private information get pages and messages removed.</p>
</Page>;

export const NotFound = () => <Page title="Nothing here">
  <h1>Nothing is buried here.</h1>
  <p>That address does not match a resolution or a page.</p>
  <Link href="/" className="button primary">Go to the start</Link>
</Page>;
