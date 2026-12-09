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

React 19 + TypeScript SPA on a Supabase backend, with no router library and no state library.

- **Routing** is hand-rolled in `src/App.tsx` from `location.hash`: `#/` (list), `#/qapici/:id[/:date/:time]` (profile and booking form, optionally with a preselected slot), `#/giris[/next]` and `#/qeydiyyat[/next]` (login and register; `next` is the hash path to return to), `#/sifarisler` (team's bookings), `#/kabinet` (goalkeeper cabinet). The last two are wrapped in `RequireRole`. `KeeperPage` is keyed by the hash so its form state resets on navigation. Search filters are held in `App` so they survive going to a profile and back.
- **Backend** is Supabase (`src/lib/supabase.ts`, keys in `.env.local`). The SQL lives in `supabase/`: run `schema.sql`, then `auth.sql`, then `realtime.sql`. `auth.sql` is the security contract: RLS plus `security definer` functions (`create_booking`, `answer_booking`, `cancel_booking`, `save_keeper`, `held_slots`). Clients never write to tables directly; there are no insert/update policies. Change a rule there first, then in the client.
- **Auth** (`src/lib/auth.ts`): email and password; the role (`team` | `keeper`) is chosen at sign-up and stored in `profiles` by a trigger. A goalkeeper account fills in its `keepers` row (profile and weekly schedule) in the cabinet on first login. Sample keepers have `user_id = null` and nobody can edit them.
- **Goalkeepers** live in the `keepers` table (`src/lib/keepers.ts`). Availability is a weekly schedule (weekday number → hours), not concrete dates; only the next 7 days are offered. `rating` is 0 and `matches` is 0 for a new keeper; the UI shows "Yeni".
- **Bookings** (`src/lib/bookings.ts`, the only module that reads them): two stores. `useBookings()` is the public list of held slots (`held_slots()`, no names or phones, refreshed every 30 seconds and on focus because Realtime only delivers rows the user may read). `useMyBookings()` is what RLS lets the signed-in user see: a team's own requests, or the requests for a keeper's own profile. Both caches are reset on every auth change. The team's phone is a separate table, `booking_contacts`, readable by the team, and by the keeper only once the request is accepted. Free slots are derived, never stored: `freeSlots()` takes the weekly schedule and removes past hours and those held by a request.
- **Request flow:** a booking is a request with stored status `pending | accepted | rejected | cancelled`. `expired` is never stored: `statusOf(booking, now)` derives it once a pending request passes `deadline()` (30 minutes, capped at match start). The server enforces the same deadline in `answer_booking` and cancels an expired pending request when someone books the same slot. Only pending and accepted requests hold a slot (`holdsSlot()`). Screens that depend on this take `now` from `useNow()`.
- **Dates** are `YYYY-MM-DD` strings in local time and times are `HH:00` strings. Use the helpers in `src/lib/dates.ts` rather than `toISOString()`, which would shift the day in UTC+4. Month and weekday names are listed there by hand.

A request still notifies nobody (no email or push); the keeper sees it in the cabinet.

## Styling

All styles are in `src/index.css`, using plain CSS with variables on `:root`. The user wants a professional but colorful, rich design. They rejected both a playful version (cartoon jerseys, condensed display type, untidy native filters) and a plain minimal one (white surfaces, single accent).

The current identity: a mowed-pitch green hero with field lines, orange call-to-action buttons, and a color per goalkeeper level set through `data-level` (`--tone`, `--tone-deep`). Form controls share one style and height (`--control`); days are picked with `DayPicker`.

Fonts are self-hosted Unbounded (headings) and Onest (text). Any replacement must cover `ə Ə ğ ı İ ş ₼`; check the font file itself, since many popular fonts lack some of these.

Desktop comes first for now: the user has postponed mobile polish. Avoid horizontal overflow down to 320px, and keep numbers and their units together with `\u00a0`.
