# Resolutions With Friends architecture and design

## Product architecture

Resolutions With Friends is a public, browser-first social resolution app. The core interaction is public to a resolution holder and their invited friends; the creator retains a tokenized private view for messages and check-ins. There is no mandatory account for v0.

The project uses the initialized React/Express/tRPC/Drizzle stack with managed MySQL. Public tRPC procedures create resolutions, fetch share pages, submit messages, retrieve owner data using a secret owner token, record check-ins, and record analytics events. The owner token is returned once at creation and stored only as a hash in the database.

The v0 data model is intentionally small: resolutions, messages, check-ins, and product events. No real-money stakes, crypto, subscriptions, public discovery, leaderboards, or AI coaching are part of the first release.

## Design movement

**Warm product editorialism:** a calm cream canvas, near-black typography, confident indigo interaction color, oversized resolution cards, and a sense of a premium object that happens to be easy to share.

## Core principles

1. Put the resolution object on screen before explaining the product.
2. Use one primary action per screen.
3. Make private intentions feel safe while making support visible.
4. Let every message create a natural next resolution.

## Color philosophy

The background is warm and human rather than clinical. Ink typography makes the product feel confident. Indigo is reserved for action and progress. Soft green is used only for success and completed states. Lavender and butter-yellow surfaces mark emotional moments without making the UI childish.

- Background: `#F7F6F2`
- Ink: `#171717`
- Muted text: `#6C6A66`
- Primary accent: `#6C63FF`
- Soft green: `#A5D6A7`
- Soft yellow: `#F5E6A8`
- Soft lavender: `#E7E3FF`
- Border: `#E7E4DD`

## Layout paradigm

Use a loose editorial composition rather than a rigid dashboard grid. The homepage pairs a short left-aligned message with a large floating live resolution card. Internal pages use a narrow reading column with oversized information blocks and clear vertical rhythm. Cards should feel like placed objects, not generic containers.

## Signature elements

- The **resolution card**: a large white card with a colored left rail, “friends supporting” count, and a small progress line.
- The **message chips**: compact prompt labels such as “For the hard day” and “My prediction.”
- The **progress ribbon**: a wide, soft-lavender progress track with a friendly status label.

## Interaction philosophy

Interactions should feel direct and forgiving. The free path should never make the user feel trapped. Friend contributions are short and warm. Missed check-ins use “Restarting” rather than failure language. The next action is always explicit and singular.

The social loop borrows the useful shape of a turn-based word game without copying its brand: a friend gets one easy move, the creator gets a meaningful return moment, and a resolution can be remixed into a new one. The product should make it easy to send a link, leave one small note, see a prompt that invites a response, and return later. Seed examples are explicitly labeled starter examples so they can teach the loop without becoming fabricated social proof.

## Animation

Use subtle motion only: cards enter with a 180ms upward fade, buttons lift 1px on hover, progress changes ease over 300ms, and message chips softly scale on selection. Avoid noisy confetti, parallax, autoplay video, and crypto-style shimmer.

## Typography system

Use the system sans stack for reliable speed and global language support. Headlines are 700–800 weight with tight tracking and a maximum line length of 13 words. Body text is 16px with 1.55 line-height. Metadata is 12–13px uppercase or semibold with generous letter spacing.

## Brand essence

**A social ritual for becoming the person you said you would be.**

Personality: warm, clear, quietly bold.

## Brand voice

Headlines are direct and human. CTAs say what happens next. Avoid “unlock your potential,” “level up,” and productivity jargon.

Example lines:

- “Make a resolution your friends can help you keep.”
- “Leave them one message for the day they want to quit.”

## Wordmark and logo

Use a small open-circle mark paired with a short diagonal line, suggesting a beginning and a path forward. The wordmark is text-based in the chosen sans family, with the circle mark acting as the ownable element.

## Signature brand color

`#6C63FF` — a confident indigo that reads as intentional and modern without looking like a finance or crypto product.
