# black-friday-deal-finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/jthan46/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/jthan46/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

DealSift is a hand-checked Black Friday deal finder: 18 real deals from Amazon, Best Buy, Walmart and Target, each with sale and usual prices, an honest verdict, and search and filters by category, store and discount.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That hands the site in: it copies `app/` and `screenshots/` to the output directory and writes its `dossier.json`. To look at the site itself, run `node serve.ts` and open http://localhost:8080.

## About the site

DealSift is a static site in `app/` (no build step, no network requests) listing Black Friday and Cyber Monday deals that the building agent found and price-checked on Saturday, Nov 28, 2026, at the stores themselves or in named deals roundups. Every deal carries its product, store, store link, sale price, usual price, discount, check time, the source the price was read at, and a verdict — new low, strong deal, decent price, routine sale, or inflated list — with the evidence for it. `main.ts --verify <dir>` rebuilds a hand-in's dossier and compares it byte for byte, the same check the scorer makes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bjydwhj1&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
