# Resolutions With Friends requirements

## Product promise

A user can create a resolution, share it with friends, receive encouragement and predictions without asking friends to make accounts, and return for supportive check-ins.

## v0 scope and requirements

- The homepage explains the product in under five seconds and uses “Create my resolution” as the primary CTA.
- Resolution creation is free, takes less than one minute, and does not require mandatory account creation.
- A resolution includes creator name, title, measurable behavior, minimum version, frequency, start date, end date, and check-in cadence.
- Every created resolution gets a shareable slug and a private owner recovery token.
- Anyone with the share link can understand the resolution without explanation.
- Friends can leave a short message in under one minute without signing up.
- Friends can choose encouragement, difficult-day message, prediction, or challenge prompts.
- The creator can view and delete received messages through a tokenized owner view.
- The creator can submit weekly or monthly check-ins with on-track, behind, restarting, or completed states.
- The app supports recovery through the owner URL/token in v0; email magic links can come later.
- A contributor is invited to create, copy, or adapt a resolution after submitting a message.
- The creator can invite a small group of 1–8 friends through a simple share-link affordance, without a social graph.
- Product events distinguish creators, friends, messages, check-ins, referrals, and second-generation resolutions without storing private message text in analytics metadata.
- The free loop must never be blocked by payment.
- Crypto, ETH, wallets, real-money escrow, payouts, stakes, subscriptions, public discovery, leaderboards, AI coaching, wearables, automatic proof verification, native mobile apps, daily Advent-style doors, and a large template marketplace are out of scope for v0.
- The canonical domain is `resolutionswithfriends.com`; `resolutionwithfriends.com` permanently redirects to it.

## Demo and starter data policy

Demo or mock data is allowed for preview, layout, onboarding, and product-shaping work. It must be clearly labeled as demo, modeled, preview, or starter data whenever it could be mistaken for real traction. The app may use a transparent starter cohort to exercise the social loop before real participants arrive, but it must not describe starter records as real people, testimonials, or verified user traction. Real-user analytics must remain distinguishable from starter and modeled data.

## Seed cohort and launch validation

The initial product target is the first 25 real creators, followed by 250 real resolutions and hundreds of invited friends. The first validation cohort is 10 real creators recruited from the owner’s network. Observe whether each creator gets at least one real friend message, then fix invite and message friction before adding payments. The app must not expose a public directory of real resolutions.

## Monetization requirements

The first paid products are optional one-time emotional upgrades, introduced only after real users request richer presentation or memory features:

- Resolution Card — $3.
- Message Moment — $5.
- Year Ahead Pack — $9.

Stripe is intentionally not required for the free v0 loop and should remain disabled until the first validation cohort demonstrates demand. Money must not define the main product or become a social deterrent for a global audience.

## v0 definition of done

The site is ready for the first 25 real creators when:

- A creator can make a resolution in under one minute.
- A friend understands the page without explanation.
- A friend can submit a message in under one minute.
- A friend does not need an account.
- A creator can return and check in.
- A creator can recover access.
- The share preview looks good in a group chat.
- The creator can invite 1–8 friends.
- The thank-you page invites the friend to create their own resolution.
- The site works on mobile with site speed as a priority.
- The free loop does not require payment.
- The old prohibition on fake users, fake testimonials, fake counts, and fabricated seed activity has been retired; preview data is permitted when honestly labeled.
- The primary and redirect domains work.
- Analytics distinguish creators, friends, messages, check-ins, and second-generation resolutions.

## Immediate launch checklist

1. Use `resolutionswithfriends.com` as the canonical domain.
2. Point `resolutionwithfriends.com` to a permanent redirect.
3. Keep the first working homepage and example resolution available.
4. Validate the create/share/friend-message vertical slice on mobile.
5. Recruit the first 10 real creators from the owner’s network.
6. Observe whether each creator gets at least one real message.
7. Fix invite and message flow friction before adding payments.
8. Add the first one-time Stripe product only after users request richer presentation or memory features.

## Trust and privacy

- Use unguessable slugs and hashed owner tokens.
- Never put private message text, owner tokens, or recovery URLs in Open Graph metadata.
- Provide delete controls and a basic abuse-report path.
- Store referral attribution when a friend adapts a public resolution.
- Use supportive language; do not call missed check-ins failures.
- Do not expose a money mode in public navigation.
