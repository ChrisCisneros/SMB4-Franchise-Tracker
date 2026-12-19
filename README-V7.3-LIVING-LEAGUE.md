# NMLB V7.3 — Living League / Ballpark Live

Install over V7.2.2. Replace the included src files in their existing paths. Back up your app and league data first. No migration or season reset needed.

## Try it during the offseason
Open Ballpark Ops > Ballpark Lab. Choose the clubs, home-team form, event theme, broadcast and environment. Change game stage to watch arrivals, late departures and postgame exits. Preview home/away home runs. Grandstand, Concourse and Ticketing have separate views. The lab never writes game results. Actual game crowd rendering is off by default, with browser-local sign and effects preferences.

## New data and behavior
- Stable mixed seating (400 representative seats), team-colored clothing, small groups, neutral fans, signs, home/away celebrations, stadium lighting and distinct home-run traditions.
- Deterministic demand based on home-team form, loyalty, opponent, rivalry, promotions and playoff stakes. Ticket sections, gates, concourse, merchandise, concessions, giveaways, regional and national audiences.
- Frozen operations plan on the active game; finalized game-level financial report on new normal, daily and quick playoff results. Historical reports aggregate saved finals and archived games without duplicating IDs. Prior games are not retroactively assigned fictional business data.
- Ballpark Ops has six tabs, franchise identity and rivalry records, sponsor assignments (three-season windows), annual archive summaries and records. League desk notifications and fan wire ballpark updates. Five-season anniversary apparel. Existing 80 sponsor brand catalog retained.
- Existing giveaway and themed-night palettes enhanced. Active ceremony > active themed night > postseason > featured/default presentation during active season. Offseason retains its own base palette.

## Verification and limits
99 JS/JSX files syntax-checked. Isolated browser fixture passed crowd lab, form-dependent seat counts, home/away homer previews, concourse, ticketing, theme priority, six operations tabs and mobile crowd width. Pure tests passed finance determinism, archive deduplication, attendance, audience, giveaways, fan/field logic, sponsor rotation, award and archive/reset regression. Live Firebase, production build and all live scoring/finalization workflows are not verified. No real league database was accessed.

Crowds are representative SVG illustrations, not individual agents; ticket/concession transactions are estimates, and quick finals use modeled figures. Remaining work includes deeper crowd waves and animation, detailed stadium architecture, persistent individual collector inventories, real editable sponsor contracts, stadium investments, full preseason prediction history, richer museum exhibits, and broader event-specific effects. All numbers in the operations system are fictional. No new database path is required; game documents gain optional ballpark fields.

## V7.3.1 — Calendar flexibility
Install over V7.3. Open NMLB Office > Calendars > Regular Season. Choose a date, set Off day / Single game / Doubleheader, or paint dates in bulk using Quick Date Paint. Each placed game has independent opponent, venue, time-of-day and local first-pitch controls. Move a game to another date while keeping matchup order, or use the adjacent-game shortcut to form a doubleheader even when all 40 games are placed. Date-count edits reflow future game numbers chronologically; moving a game directly preserves its number. Completed/live games cannot be moved or have their times edited. Game-specific promotions stay numbered; off-day events remain attached to dates. Game 2 stays active after Game 1 ends, and both finals count in weekly records. Default doubleheader starts are 13:05 and 19:05; manually choose any time. Scheduled times are presentation metadata, not automatic real-time game triggers. Existing calendar data remains compatible. Exact start times and time-of-day metadata are included in new season snapshots. Syntax validation and calendar/daily-results controller fixture tests passed; production Firebase and browser UI have not been verified for this patch.
