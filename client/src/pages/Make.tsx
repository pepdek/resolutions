import { Link } from "wouter";
import { mine } from "@/lib/me";
import PledgeForm from "@/PledgeForm";
import { Page } from "@/ui";

export default function Make() {
  const existing = mine();
  if (existing) return <Page title="You already have one">
    <h1>You already have one.</h1>
    <p>A second slot does not exist.</p>
    <Link href={`/r/${existing}`} className="button primary">Go to yours</Link>
  </Page>;
  return <Page title="Make your one resolution">
    <h1>Make your one resolution</h1>
    <PledgeForm />
  </Page>;
}
