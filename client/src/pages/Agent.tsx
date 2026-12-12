import { CopyButton, Page } from "@/ui";

const PROMPT = `Help me make my one New Year's resolution on Resolutions With Friends.
Read https://resolutionswithfriends.com/agent.md and follow it.
Interview me one question at a time. Be friendly but honest: if what I offer to trade would not cost me anything, say so.
When we are done, give me the pre-filled link so I can check it and lock it in myself.`;

export default function Agent() {
  return <Page title="For your agent">
    <h1>Talk it over with your AI first</h1>
    <p>Paste this into Claude or ChatGPT. It helps you settle on one resolution and a trade you will feel, and hands you a filled-in form.</p>
    <pre className="panel prompt">{PROMPT}</pre>
    <CopyButton primary text={PROMPT} label="Copy the prompt" />
    <section className="files">
      <h2>Or point it at the files</h2>
      <p><a href="/agent.md">agent.md</a> holds the rules and the link format.</p>
      <p><a href="/wall.md">wall.md</a> is every public resolution, ready to browse for ideas.</p>
      <p><a href="/llms.txt">llms.txt</a> is the map.</p>
    </section>
  </Page>;
}
