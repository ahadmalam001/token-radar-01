// Token Radar board summary: one pass over the ranked board turns the
// rows into the handful of numbers the dashboard's summary panel shows,
// so a reader sees the shape of the field before scrolling the board.
// Every figure comes from the board rows themselves; nothing here
// re-scores a protocol, changes a rank, or reads the snapshot again.

import type { BoardRow, BoardSummary, LiveRow } from './model.ts';

function sortedNumbers(values: number[]): number[] {
  return values.slice().sort((a, b) => a - b);
}

function medianOf(values: number[]): number {
  if (values.length === 0) return 0;
  const ordered = sortedNumbers(values);
  const middle = Math.floor(ordered.length / 2);
  if (ordered.length % 2 === 1) return ordered[middle]!;
  return Math.round((ordered[middle - 1]! + ordered[middle]!) / 2);
}

function sumOf(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

function countBy<T>(items: T[], key: (item: T) => string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const name = key(item);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

function leaderOf(counts: Map<string, number>): { name: string; rows: number } | null {
  let best: { name: string; rows: number } | null = null;
  for (const [name, rows] of counts) {
    if (best === null || rows > best.rows || (rows === best.rows && name < best.name)) {
      best = { name, rows };
    }
  }
  return best;
}

function asProtocol(row: BoardRow): { slug: string; name: string; age_days: number | null; implied_value_usd: number } {
  return { slug: row.slug, name: row.name, age_days: row.age_days, implied_value_usd: row.implied_value_usd };
}

export function buildSummary(rows: BoardRow[], watchlist: string[], live: LiveRow[]): BoardSummary {
  const slugs = new Set(watchlist);
  const watchlistRows = rows.filter((r) => slugs.has(r.slug));
  const tvls = rows.map((r) => r.tvl_usd);
  const implied = rows.map((r) => r.implied_value_usd);
  const totalImplied = sumOf(implied);
  const categoryTotals = new Map<string, { rows: number; total_implied_usd: number }>();
  for (const row of rows) {
    const name = row.category ?? 'Other';
    const entry = categoryTotals.get(name) ?? { rows: 0, total_implied_usd: 0 };
    entry.rows += 1;
    entry.total_implied_usd += row.implied_value_usd;
    categoryTotals.set(name, entry);
  }
  const categories = [...categoryTotals.entries()]
    .map(([name, v]) => ({ name, rows: v.rows, total_implied_usd: v.total_implied_usd }))
    .sort((a, b) => b.total_implied_usd - a.total_implied_usd || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const chainCounts = countBy(rows.flatMap((r) => r.chains), (chain) => chain);
  const chains = [...chainCounts.entries()]
    .map(([name, count]) => ({ name, rows: count }))
    .sort((a, b) => b.rows - a.rows || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const dated = rows
    .filter((r) => r.age_days !== null)
    .sort((a, b) => (b.age_days ?? 0) - (a.age_days ?? 0));
  return {
    total_rows: rows.length,
    watchlist_rows: watchlistRows.length,
    early_rows: rows.length - watchlistRows.length,
    live_rows: live.length,
    total_tvl_usd: sumOf(tvls),
    median_tvl_usd: medianOf(tvls),
    total_implied_usd: totalImplied,
    median_implied_usd: medianOf(implied),
    mean_implied_usd: rows.length === 0 ? 0 : Math.round(totalImplied / rows.length),
    growing_rows: rows.filter((r) => r.change_7d !== null && r.change_7d > 0).length,
    falling_rows: rows.filter((r) => r.change_7d !== null && r.change_7d < 0).length,
    top_category: categories[0] ?? null,
    categories,
    top_chain: chains[0] ?? null,
    chains,
    oldest: dated.length > 0 ? asProtocol(dated[0]!) : null,
    newest: dated.length > 0 ? asProtocol(dated[dated.length - 1]!) : null,
    top_protocol: rows.length > 0 ? asProtocol(rows[0]!) : null,
  };
}

export function summaryLine(summary: BoardSummary): string {
  const top = summary.top_category;
  const chain = summary.top_chain;
  return (
    `${summary.total_rows} rows (${summary.watchlist_rows} watchlist, ${summary.early_rows} early), ` +
    `$${summary.total_implied_usd.toLocaleString('en-US')} implied in total, ` +
    `median $${summary.median_implied_usd.toLocaleString('en-US')}, ` +
    `biggest category ${top === null ? 'n/a' : `${top.name} (${top.rows} rows)`}, ` +
    `most common chain ${chain === null ? 'n/a' : `${chain.name} (${chain.rows} rows)`}`
  );
}
