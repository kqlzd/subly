# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Subly is an MVP for renting football goalkeepers: a team finds a goalkeeper who is free at match time and books them. The scope is deliberately small and meant to be extended later.

The UI is entirely in Azerbaijani (code comments too), with prices in AZN (₼) and Baku districts. The user writes in Azerbaijani.

## Commands

```sh
npm run dev      # Vite dev server
npm run build    # type-check (tsc -b), then production build
npm run lint     # oxlint
npm run preview  # serve the production build
```

There is no test framework or test script. Verify changes with `build`, `lint` and by exercising the flow in a browser.

Vite refuses to start a second dev server for this project, so stop any server you start in the background when you are done with it. Otherwise the user's own `npm run dev` fails.

## Architecture

React 19 + TypeScript SPA with no backend, no router library and no state library.

- **Routing** is hand-rolled in `src/App.tsx` from `location.hash`: `#/` (list), `#/qapici/:id[/:date/:time]` (profile and booking form, optionally with a preselected slot), `#/sifarisler` (my bookings), `#/kabinet[/:keeperId]` (goalkeeper cabinet: a temporary, unauthenticated test page linked from the footer). `KeeperPage` is keyed by the hash so its form state resets on navigation. Search filters are held in `App` so they survive going to a profile and back.
- **Goalkeepers** are static sample data in `src/data/keepers.ts`. Availability is a weekly schedule (weekday number → hours), not concrete dates; only the next 7 days are offered.
- **Bookings** live in `localStorage` under `subly.bookings`. `src/lib/bookings.ts` is the only module that touches storage: it exposes them through `useSyncExternalStore` and syncs across tabs. Free slots are derived, never stored: `freeSlots()` takes the weekly schedule and removes past hours and those held by a request.
- **Request flow:** a booking is a request with stored status `pending | accepted | rejected | cancelled`. `expired` is never stored: `statusOf(booking, now)` derives it once a pending request passes `deadline()` (30 minutes, capped at match start). Only pending and accepted requests hold a slot (`holdsSlot()`). Screens that depend on this take `now` from `useNow()`. Records without a status predate the flow and count as accepted. The team's phone is shown to the goalkeeper only after acceptance.
- **Dates** are `YYYY-MM-DD` strings in local time and times are `HH:00` strings. Use the helpers in `src/lib/dates.ts` rather than `toISOString()`, which would shift the day in UTC+4. Month and weekday names are listed there by hand.

A request currently notifies nobody and exists only in one browser. Replacing `keepers.ts` and `bookings.ts` with an API is where a backend would plug in.

## Styling

All styles are in `src/index.css`, using plain CSS with variables on `:root`. The user wants a professional but colorful, rich design. They rejected both a playful version (cartoon jerseys, condensed display type, untidy native filters) and a plain minimal one (white surfaces, single accent).

The current identity: a mowed-pitch green hero with field lines, orange call-to-action buttons, and a color per goalkeeper level set through `data-level` (`--tone`, `--tone-deep`). Form controls share one style and height (`--control`); days are picked with `DayPicker`.

Fonts are self-hosted Unbounded (headings) and Onest (text). Any replacement must cover `ə Ə ğ ı İ ş ₼`; check the font file itself, since many popular fonts lack some of these.

Desktop comes first for now: the user has postponed mobile polish. Avoid horizontal overflow down to 320px, and keep numbers and their units together with `\u00a0`.
