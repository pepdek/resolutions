# Resolutions With Friends notification copy

This is the v0 notification voice and interaction spec. Notifications are invitations back into a small social turn, never streak alarms or guilt messages.

## Voice rules

Use a named person when the sender has chosen to be visible. Use “A friend” when the sender chose anonymity. Say what happened before asking for an action. Keep the CTA singular. Never say “you failed,” “you broke your streak,” or “you are falling behind.” The app should feel like a friend tapping the table, not a productivity app measuring compliance.

## Core notification templates

| Trigger | Title | Body | CTA | Destination |
|---|---|---|---|---|
| Friend message | `Jordan left you a note` | `A little encouragement is waiting on “Make space for a calmer morning.”` | `Read the note` | Private resolution inbox |
| Difficult-day message | `A note for the hard day` | `Jordan wrote something you can keep close when this resolution feels heavy.` | `Open the note` | Private resolution inbox |
| Prediction | `Jordan made a prediction` | `They called their shot on what happens next with “Read ten pages before bed.”` | `See the prediction` | Private resolution inbox |
| Challenge | `A friendly challenge arrived` | `Jordan gave your resolution a specific next move.` | `Take a look` | Private resolution inbox |
| Weekly check-in due | `Your resolution has a turn waiting` | `Two minutes to say how this week actually went.` | `Check in` | Check-in form |
| Restart encouragement | `You can pick this back up` | `No reset button required. Choose the smallest version that counts today.` | `Restart gently` | Check-in form |
| Adaptation | `Someone adapted your resolution` | `A friend borrowed the shape and made it fit their own life.` | `See the remix` | Pair story |
| Share reminder | `Your resolution link is ready` | `Send it to the people who will make the hard day feel less lonely.` | `Copy the link` | Public resolution page |
| Completion | `You completed a resolution` | `Take a second to notice what changed—and what you want to carry forward.` | `Mark the moment` | Completion view |

## Preview / demo wording

When the app is using seeded or modeled data, do not send these notifications. In the UI preview, prefix the notification tray with `Preview conversation` and show a small label: `Demo copy · not a live notification`.

Example preview item:

> **Jordan left you a note**  
> A little encouragement is waiting on “Make space for a calmer morning.”  
> **Read the note**

## Lightweight notification tray

The first notification surface should be a small inbox card, not a notification center. It appears after a creator opens their private resolution view and contains at most three items. Each item has a colored 4px left rail based on type: indigo for a new note, butter for a check-in, and lavender for an adaptation.

On open, the tray slides up 8px and fades in over 180ms. The first unread item gets a single soft indigo pulse on its rail, not a blinking dot or a red badge. Selecting an item changes the rail to muted gray, records a read event, and navigates directly to the relevant screen. When there are no unread items, the empty state says: `The room is quiet for now. Your link is still ready to share.`

On mobile, the tray becomes a full-width bottom sheet with a 16px top radius. The primary CTA remains a full-width pill at the bottom of the sheet. On desktop, it is a 360px floating card anchored to the top-right of the private view.

## Timing and restraint

Do not notify immediately for every event if several messages arrive together. Group multiple friend messages within a 30-minute window under `A few notes are waiting` and list the sender names inside the inbox. Send at most one check-in reminder per cadence period. Do not send a reminder if the creator has opened the private view in the last 12 hours. A user can mute reminder types individually in a later settings surface; v0 should at least include `Not now` and `Mute this kind` on the tray.

## Micro-interactions

A delivered message adds a tiny “sent” check to the friend thank-you state and clears after two seconds. When the creator opens a note, the card raises 2px and settles, like picking up a physical card. Marking a check-in as `Restarting with care` uses a short 300ms lavender progress transition rather than a red error state. When a friend adapts a resolution, the pair story briefly animates the arrow from the original card to the adapted card, then stops; there is no confetti or infinite celebration.

## Future push and email subject variants

These are intentionally short enough to work as push titles and email subjects:

- `Jordan left you a note`
- `A note for your hard day`
- `Your resolution has a turn waiting`
- `Someone adapted your resolution`
- `You can pick this back up`
- `You completed a resolution`

The body should always provide context, and the CTA should always land on one specific action rather than the homepage.
