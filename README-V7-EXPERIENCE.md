# NMLB V7.0.0 — Season 5 Experience

Cumulative changed-files patch for the original SMB4-Franchise-Tracker(3).zip (includes the 6.9.1 and 6.9.2 updates). Merge the included src directory into the existing project and overwrite matching files. No dependencies or Firebase configuration changed.

## Highlights
- Game-first dashboard, refreshed navigation, branded season/phase header and footer.
- Royal-purple offseason presentation, live awards with commissioner's address and synchronized reveals.
- Merchandise artwork with scoped SVG IDs and NMLB patches, expanded official and champion apparel, local simulated shopping bag and size selection.
- Memoized team/player lists and playoff picture, reduced unnecessary dashboard computations.
- Commissioner access drawer, transition checklist, browser-data export, archive write acknowledgement, atomic multi-path season reset.
- Season archives no longer silently discard snapshots beyond 25; current calendar information is included.

## Before using the season transition
1. Back up your current project and export currently loaded league data using NMLB Office. A browser export is not a full server backup.
2. Test Live Awards Night with two updated browser windows; Firebase rules must allow the leaguePresentation path and commissioner writes.
3. Finalize award winners, launch the ceremony, finish it to enter the offseason.
4. Archive the current season before resetting. Verify that the archive, bracket, awards and games are present.
5. Reset regular season through NMLB Office > Quick Results. This clears active records and season player totals, not game history or career totals.
6. Rename the active season and prepare the new calendar/promotions. Existing schedule entries are retained for editing, not automatically deleted.
7. Use Begin Season to restore the in-season presentation.

## Verification and limits
All 86 JS/JSX files parsed. Isolated Chromium browser tests with mocked Firebase passed public top-level navigation with empty and populated fixture data, viewer award progression, mobile dashboard width, and merchandise sizing/bag/unique SVG IDs. A longer populated browser run timed out during the admin section. Separate logic tests passed archive growth beyond 25 snapshots, failed-reset write handling, preservation of games and career totals, and award progression/controller checks. A full Vite production build and live Firebase integration were not verified; uploaded dependencies include Windows-native build packages. The existing client-side commissioner unlock remains a UI control, not server-side authentication. No live Firebase data was accessed or changed. Test on a backup before real resets.
