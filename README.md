[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/ahadmalam001/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/ahadmalam001/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
# Token Radar — token-radar-01

Build the best token launch radar. It reads a sealed snapshot of every
protocol DefiLlama tracks, ranks the protocols that record no token by
what their launch would be worth, and shows a reader how to farm each one.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

`main.ts` (Node 22, standard library only) reads the snapshot, writes the
ranked board to `out/board.json`, the dashboard's data to `out/data.js`,
copies `dashboard/` and `screenshots/` to `out/`, and writes
`out/dossier.json` with `buildDossier` from `vendor/makefun-board.ts`.
Open `out/dashboard/index.html` in a browser — it renders with no network.

## The model (radar-2)

One function scores every protocol, from the snapshot's own figures only:

```
implied = round( tvl_usd x 0.25
  x growth x maturity x chains )
growth   = 1 + clamp(change_7d, -80, 200) / 100 x 0.8 (rise) or x 1.2 (fall),
           clamped to 0.20–2.60
maturity = 0.55 + min(age_days, 1460) / 1460 x 0.45   (unknown age: 365 days)
chains   = 1 + 0.04 per extra chain, up to 6 extra
```

TVL is the size of the launch, seven-day growth is its momentum (a fall
weighs more than a rise of the same size), age with no token is how long
the protocol has run without issuing one, and chain count is how widely
it is already distributed. No protocol name is special-cased.

The board covers the whole 40-protocol watchlist, plus every other
rankable pre-token protocol below the $50M floor (195 more), for 235 rows.
Live-token protocols are set aside with their market caps shown, never
mixed into the ranking. "No token" means DefiLlama records no token —
it is not proof that the protocol has none. Implied value is a model,
not a price and not a promise that a token will launch.

## The board in summary

A ranking of two hundred rows is hard to read at a glance, so each run
also writes `out/summary.json` from the ranked board itself, using
`buildSummary` in `lib/summary.ts`:

- Totals and medians for TVL and implied value across the whole board,
  so the centre of the field is one number instead of a scroll.
- The split between watchlist rows and early rows below the floor, and
  how many live-token protocols were set aside.
- The biggest category by combined implied value, with every category's
  row count and combined implied value, and the most common chain with
  every chain's row count.
- The longest-running protocol with no token, the newest one, and the
  top protocol by implied value.
- How many rows grew in the last seven days and how many fell.

The same figures appear in the dashboard as a summary panel under the
top-5 spotlight, and the same numbers travel inside `out/data.js`, so
the page never fetches them from anywhere else. A summary never
re-scores a protocol: it only adds up the board the model already
ranked. The dashboard also has an Export CSV button that downloads
exactly the rows the current search and filters show, in the board's
current sort order, for a reader who wants the filtered board in a
spreadsheet.

## The dashboard

- A board ranked by implied value, sortable by rank, name, TVL, 7-day
  growth, age, chain count and implied value
- Search, category filter, chain filter, watchlist-only toggle, and a
  live-token view set apart from the pre-token ranking
- A top-5 spotlight, and a detail view for every protocol with the
  model's multipliers recomputed in the page, plus a 7-step farm plan
  with a cost and a time for each step

## Screenshots

`screenshots/` holds three images of the dashboard rendered in a headless
browser from these files: `1-board.png` (the board), `2-detail.png` (a
protocol's detail view) and `3-filtered.png` (a filtered view).

## Entered on make.fun

Entered on [make.fun](https://make.fun) for the token-radar-01 bounty.
