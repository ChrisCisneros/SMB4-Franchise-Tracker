// Only review the most recent successful daily-results submission. Never infer
// a submission from a calendar date: several batches can share that date.
export function latestSimulationBatch(games = [], seasonName) {
  const eligible = games.filter(g => g?.status === 'Final' &&
    (g.quickEntry || g.source === 'simulation') &&
    (!seasonName || g.seasonName === seasonName));
  const ordered = eligible.slice().sort((a,b) =>
    (Number(b.finalSequence)||0) - (Number(a.finalSequence)||0) ||
    String(b.finalizedAt||'').localeCompare(String(a.finalizedAt||'')));
  const batchId = ordered[0]?.simulationBatchId;
  // Older records have no reliable submission boundary. Keep their history,
  // but do not offer them for promotion in the latest-batch desk.
  return batchId ? ordered.filter(g => g.simulationBatchId === batchId) : [];
}

export function notableSimulationGames(batch, highlights = [], filter = 'all') {
  const promotedIds = new Set(highlights.map(h => h.gameId));
  return batch.filter(game => {
    const innings = Number(game.innings || game.inning || 9);
    const margin = Math.abs(Number(game.awayScore || 0) - Number(game.homeScore || 0));
    const total = Number(game.awayScore || 0) + Number(game.homeScore || 0);
    const notable = innings >= 12 || margin <= 1 || game.walkoff || total >= 14;
    const promoted = promotedIds.has(game.id);
    return notable && (filter === 'promoted' ? promoted : filter === 'unreviewed' ? !promoted : true);
  });
}
