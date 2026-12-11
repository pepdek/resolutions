# Resolutions With Friends requirements

## Product promise

A user can create a resolution, share it with friends, receive encouragements and predictions without asking friends to make accounts, and return for weekly check-ins.

## v0 requirements

- The homepage must explain the product in under five seconds.
- The primary CTA is “Create my resolution.”
- Resolution creation is free and does not require mandatory account creation.
- A resolution has a creator name, title, behavior, minimum version, frequency, start date, end date, and check-in cadence.
- Every created resolution gets a shareable slug and a private owner token.
- Anyone with the share link can view the resolution summary.
- Friends can leave a short message without signing up.
- Friends choose one of four prompt types: encouragement, difficult-day message, prediction, or challenge.
- The creator can view and delete received messages through a tokenized owner view.
- The creator can submit weekly check-ins with on-track, behind, restarting, or completed states.
- The app supports recovery through the owner URL/token in v0; an email magic-link flow can be added later.
- Product events are recorded without storing private message text in analytics metadata.
- A contributor is invited to create, copy, or adapt a resolution after submitting a message.
- The free loop must not be blocked by payment.
- The first paid product is a one-time emotional upgrade, not a subscription or financial stake.
- Crypto, ETH, wallet connection, real-money escrow, payouts, and stakes are out of scope for v0.
- The canonical domain is resolutionswithfriends.com; resolutionwithfriends.com redirects to it.
- No fake users, fake testimonials, fake counts, or fabricated seed activity.

## Seed cohort requirements

The launch target is 250 real resolutions and hundreds of invited friends. The product must support source attribution and aggregate cohort reporting, but the first build should not expose a public directory of real resolutions.

For preview and product-shaping, a transparent starter cohort may be seeded as long as every record is labeled as a starter example, is not presented as a real person or testimonial, and is not counted as real cohort traction. The first 50 starter records use the same copy/adapt loop as the intended cohort so the experience can be tested before real participants arrive.

The friend thank-you flow should offer “Make my resolution,” “Copy this resolution,” or “Adapt this resolution” after a contribution. Any copied resolution must be a new resolution object and must not reveal the original private messages.

The homepage may show an aggregate social-momentum block. Live totals must come from persisted records, while modeled paired-resolution numbers must be visually labeled as preview data and must never be presented as real traction.

## Monetization requirements

The first paid products are optional one-time upgrades:

- Resolution Card — $3.
- Message Moment — $5.
- Year Ahead Pack — $9.

Stripe integration may be added after the free loop is usable. In v0, payments must never prevent creating, sharing, receiving messages, or checking in.

## Trust requirements

- Use unguessable slugs and hashed owner tokens.
- Do not put private message text in URLs, Open Graph metadata, or analytics.
- Provide delete controls and a basic abuse report path.
- Store referral attribution when a friend adapts a public resolution, and store basic abuse reports for review.
- Use supportive language; do not call missed check-ins failures.
- Do not expose money mode in public navigation.

## Acceptance criteria

The first cohort can create and share resolutions on mobile, friends can send messages without accounts, creators can return to view private messages and submit check-ins, and the system records the creator/friend/referral events needed to measure the social loop.
