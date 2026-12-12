import { Link } from "wouter";
import { Page } from "@/ui";

export const Privacy = () => <Page title="Privacy">
  <h1>Privacy</h1>
  <p>The site stores what you type: your first name, your resolution and its price, witness names, check-ins, excuses, votes and roasts. There are no accounts, emails or passwords.</p>
  <p>Anyone with a resolution’s link can read its page. Turning off “public wall” removes it from the wall only, so do not type anything you would not want forwarded.</p>
  <p>Your browser keeps private keys so the site knows which resolution is yours. Card payments run through Stripe, and card numbers never reach this site.</p>
  <p>To have a page deleted, email hello@resolutionswithfriends.com with its link.</p>
</Page>;

export const Terms = () => <Page title="Terms and refunds">
  <h1>Terms and refunds</h1>
  <p>Hits, vetoes and season passes are novelties with no cash value. A season pass lasts until February 15, 2027.</p>
  <p>If you were charged and nothing appeared, or charged twice, email hello@resolutionswithfriends.com and the money goes back.</p>
  <p>Be rude about excuses, not about people. Harassment, hate and private information get pages and messages removed.</p>
</Page>;

export const NotFound = () => <Page title="Nothing here">
  <h1>Nothing is buried here.</h1>
  <p>That address does not match a resolution or a page.</p>
  <Link href="/" className="button primary">Go to the start</Link>
</Page>;
