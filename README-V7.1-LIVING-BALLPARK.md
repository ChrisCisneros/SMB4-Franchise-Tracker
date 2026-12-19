# NMLB 7.1.0 | The Living Ballpark

Install over V7.0 by merging the included src directory into the project. Back up the project and export league data first. No database migration or new Firebase path is required. This patch does not change season archive/reset behavior.

## Development handoff
- League: Nicky's Major League Baseball. Season 4 archived; SF three-time champion; Season 5 preparation in offseason.
- Fan engine: src/utils/livingBallpark.js, gameDaySocialUtils.js, GameDaySocial.jsx. Deterministic event/context-driven simulated accounts, replies, deduplication, archival culture and promotional context. Local viewing history is bounded; likes are local. Shared recorded game facts provide stable event posts, but the complete conversation is not persisted or synchronized across browsers. No external AI service.
- Promotions: league calendar drives home giveaway campaigns up to three league days ahead. CampaignVisual renders illustrative collectible snapshots and posters (not photographs); CampaignAd renders branded campaign and evergreen cards. Offseason suppresses scheduled promotions. Existing schedule determines eligibility; no giveaway stock or attendance transactions.
- Field: LiveField.jsx and fieldMotion.js separate presentation timing from game state. Uniformed fielders, chase movement, distance-based baserunning, bounded spectator queue, stale-event handling and base snapshots. Movements are illustrative, based on entered events; not exact SMB4 physics.
- Styling: part-39.css; App.css imports it. Version labels updated to 7.1.0.
- Future improvements: persistent shared fan relationships/likes and deeper conversation memory; richer illustrated scenes, pitch and relay sequences, broader sponsor campaigns; production deployment verification.

## Verification
89 JS/JSX files parsed. Logic tests passed for score margin, deterministic generation, duplicate detection, offseason gating, field timing, stale events and nine fielders; existing awards and archive/reset regression tests passed. Mock browser public-page navigation and populated giveaway previews, blowout feed and controls passed. End-to-end animation test was not reliably completed; verify with a recorded hit/runner movement and spectator browser before Opening Day. Production build/live Firebase not verified; live league data untouched.
