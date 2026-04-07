# Maternity Planner App

## What this is
A mobile app (iOS + Android) built with Expo + React Native to help new mums plan their maternity leave finances and return to work schedule.

## Target user
First-time mums with no financial background. Tone should be warm, clear, and jargon-free. Every input should be labelled plainly.

## Structure
A step-by-step wizard with 4 screens:

1. **Leave budget** — income, maternity pay type, expenses, savings. Output: how many months they can afford.
2. **Return schedule** — full time vs part time (4 day week, 3 day week). Childcare type: nursery, nanny, childminder. Output: monthly cost comparison of each option side by side.
3. **Holiday tracker** — starting day balance, return date, end date, days off pattern (e.g. every Friday). Output: do they have enough days, how many left over.
4. **Summary** — recap of all three sections with a clear recommendation.

## Tech
- Expo (LAN mode, not tunnel)
- React Native
- No backend — all local state, no accounts
- Navigation: React Navigation (stack)
- Styling: StyleSheet (no third party UI library)

## Conventions
- All currency in GBP (£)
- Functional components with hooks only
- One component per file
- Keep files under 150 lines — split if longer

## Leave screen sub-steps
`LeaveScreen` now uses **internal sub-step navigation** (3 full-screen illustrated sub-steps) managed via local `useState` (`subStep`) rather than separate React Navigation screens.

## Return and holiday sub-steps
`ReturnScreen` and `HolidayScreen` also use the same **internal sub-step navigation** pattern (3 sub-steps each) with dot progress, slide/fade transitions, keyboard-aware scrolling, and a fixed bottom Next button.