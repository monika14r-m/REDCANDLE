# MarketLab

A clean, Indian-market paper-trading workspace for learning order types, portfolio accounting, price action and leveraged products using synthetic prices and virtual capital.

---

## Overview

MarketLab is an educational simulator inspired by the clarity of modern Indian broker dashboards. It uses a light, data-first interface and synthetic Indian equity prices. It is not connected to NSE/BSE market feeds or a broker.

The platform allows users to execute simulated trades, monitor portfolio performance, analyze results, and experiment with different strategies using virtual funds.

### Features

| Feature             | Description                                                |
| ------------------- | ---------------------------------------------------------- |
| Order Simulation    | Simulated market and limit orders                         |
| Product Types       | Delivery, intraday (5× illustration), and MTF (2× illustration) |
| Market Movers       | Top gainers and losers ranked from simulated session-open prices |
| Price Visuals       | Lightweight interactive price-path chart                   |
| Learning Guide      | Searchable glossary and interactive leverage visual         |
| Portfolio Tracking  | Real-time portfolio value and holdings                     |
| P&L Analysis        | Profit and loss breakdown per trade and overall            |
| Transaction History | Complete log of executed orders                            |
| Strategy Testing    | Safe environment for experimenting with trading strategies |

---

## Project Structure

```text
MarketLab---stock-simulator/
├── .github/
│   └── workflows/
│       └── jekyll-gh-pages.yml
├── frontend/
│   ├── index.html
│   ├── script.js
│   ├── market-hours.mjs
│   └── style.css
├── tests/
│   ├── test_frontend_assets.py
│   └── market-hours.test.mjs
└── README.md
```

---

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/monika14r-m/MarketLab---stock-simulator.git

cd MarketLab---stock-simulator
```

### Run Locally

Open `frontend/index.html` directly in your browser or serve the `frontend` directory locally:

```bash
npx serve frontend
```

---

The GitHub Pages workflow publishes `frontend/` as the site root. Local CSS and JavaScript references are relative to `frontend/`, so the same entry point works both locally and on the deployed project site.

## Tests

Run the market-hours tests with Node.js 22 or newer and the frontend asset tests with Python:

```bash
node --test tests/market-hours.test.mjs
python -m unittest discover -s tests -v
```

## Live Demo

https://monika14r-m.github.io/MarketLab---stock-simulator/

---

## Roadmap

### Phase 1 — Core Simulation

* [x] Basic portfolio management
* [x] Order execution simulation
* [x] Transaction tracking

### Phase 2 — Analytics

* [ ] Portfolio analytics dashboard
* [ ] Historical performance metrics
* [ ] Strategy comparison tools

### Phase 3 — Advanced Features

* [ ] Market event simulation
* [ ] Risk management features
* [ ] Advanced reporting

---

## Simulation assumptions and limitations

- The session clock uses **09:15–15:30 Asia/Kolkata on weekdays**, matching regular Indian cash-market hours. Exchange holidays and special sessions are not modelled.
- The watchlist uses a small set of Indian equities with synthetic prices. Top gainers and losers are ranked against each instrument's simulated session-open price; none of these quotes are live or delayed exchange data.
- Intraday uses a simplified 5× exposure illustration and auto-squares open intraday positions when the simulated session closes.
- MTF uses a simplified 2× exposure illustration. The simulator tracks the funded portion as a liability, but does not accrue financing interest or reproduce broker-specific eligibility, haircuts, maintenance margins or pledge rules.
- Delivery uses 1× exposure. Market orders include 0.1% simulated slippage; every trade charges a flat ₹10 simulated commission. Limit orders do not model an order book or partial fills.
- The built-in learning guide is a reviewed, offline glossary, not an AI assistant or investment recommendation.
- Real-world taxes, liquidity, spreads, partial fills, brokerage schedules, market impact, exchange holidays and regulatory requirements are not modelled.

Simulation results should not be interpreted as real investment outcomes or advice.

## Contributing

Contributions, suggestions, and bug reports are welcome.

Please open an issue before submitting a pull request to discuss significant changes.

```bash
git checkout -b feature/your-feature-name
```

Make your changes, commit them, and open a pull request.

---

## Disclaimer

This project is intended solely for educational and research purposes.

MarketLab does not provide financial advice and should not be used as the basis for real-world investment decisions.

---

## License

Licensed under the MIT License.

See the `LICENSE` file for additional information.
