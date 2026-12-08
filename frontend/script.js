// ----- Config -----
let INITIAL_CASH = 100000;
const COMMISSION_PER_TRADE = 10;
const SLIPPAGE_PCT = 0.001;

import { isMarketOpenAt } from "./market-hours.mjs";

// ----- Data -----
const stocks = [
    { symbol: "RELIANCE", name: "Reliance Industries", price: 1280, prevPrice: 1280, dayOpen: 1280, history: [1280] },
    { symbol: "TCS", name: "Tata Consultancy Services", price: 3920, prevPrice: 3920, dayOpen: 3920, history: [3920] },
    { symbol: "INFY", name: "Infosys", price: 1840, prevPrice: 1840, dayOpen: 1840, history: [1840] },
    { symbol: "HDFCBANK", name: "HDFC Bank", price: 1680, prevPrice: 1680, dayOpen: 1680, history: [1680] },
    { symbol: "ICICIBANK", name: "ICICI Bank", price: 1240, prevPrice: 1240, dayOpen: 1240, history: [1240] },
    { symbol: "SBIN", name: "State Bank of India", price: 790, prevPrice: 790, dayOpen: 790, history: [790] },
    { symbol: "BHARTIARTL", name: "Bharti Airtel", price: 1640, prevPrice: 1640, dayOpen: 1640, history: [1640] },
    { symbol: "LT", name: "Larsen & Toubro", price: 3540, prevPrice: 3540, dayOpen: 3540, history: [3540] },
    { symbol: "ITC", name: "ITC Ltd.", price: 430, prevPrice: 430, dayOpen: 430, history: [430] },
    { symbol: "TATAMOTORS", name: "Tata Motors", price: 720, prevPrice: 720, dayOpen: 720, history: [720] }
];

let cash = INITIAL_CASH;
let portfolio = {};   // {symbol: {qty, avgPrice}}
let history = [];      // trade records
let selectedSymbol = null;

let mode = "balanced"; // conservative | balanced | aggressive
let plView = "amount"; // amount | percent
let tradesTodayCount = 0;
let winsCount = 0;
let previousMarketOpen = isMarketOpenAt(new Date());

// ----- Helpers -----
function formatMoney(v) {
    return "₹" + v.toFixed(2);
}

function formatPercent(v) {
    return v.toFixed(2) + "%";
}

function isMarketOpen() {
    return isMarketOpenAt(new Date());
}

function updateMarketStatus() {
    const chip = document.getElementById("marketStatusChip");
    if (!chip) return;
    const open = isMarketOpen();
    chip.textContent = open ? "OPEN" : "CLOSED";
    chip.style.background = open ? "#eaf7f1" : "#fff0f1";
    chip.style.color = open ? "#159b68" : "#d84b5b";
    if (previousMarketOpen && !open) squareOffIntradayPositions();
    previousMarketOpen = open;
}

function squareOffIntradayPositions() {
    let changed = false;
    Object.entries(portfolio).forEach(([symbol, position]) => {
        if (position.product !== "intraday" || position.qty <= 0) return;
        const stock = stocks.find(item => item.symbol === symbol);
        if (!stock) return;
        const qty = position.qty;
        const gross = stock.price * qty;
        const debt = position.debt || 0;
        cash += gross - COMMISSION_PER_TRADE - debt;
        history.push({time:new Date().toLocaleTimeString(),symbol,side:"sell",kind:"market",product:"intraday",qty,price:stock.price,fees:COMMISSION_PER_TRADE,pl:gross - (position.avgPrice * qty) - COMMISSION_PER_TRADE});
        tradesTodayCount += 1;
        delete portfolio[symbol];
        changed = true;
    });
    if (changed) { renderPortfolio(); renderHistory(); renderSessionStats(); }
}

function updateStockPrices() {
    stocks.forEach(stock => {
        stock.prevPrice = stock.price;
        const changePct = (Math.random() * 2 - 1) * 0.0025;
        stock.price = Math.max(1, stock.price * (1 + changePct));
        stock.history.push(stock.price);
        if (stock.history.length > 48) stock.history.shift();
    });
    renderMarketMovers();
    renderPriceChart();
}

function renderMarketMovers() {
    const ranked = stocks.map(stock => ({...stock,changePct:((stock.price-stock.dayOpen)/stock.dayOpen)*100})).sort((a,b)=>b.changePct-a.changePct);
    const render = (id, rows, direction) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = rows.map(stock => {
            const sign = stock.changePct > 0 ? "+" : "";
            return `<button class="mover-row" type="button" data-symbol="${stock.symbol}">
                <span><span class="mover-symbol">${stock.symbol}</span><span class="mover-name">${stock.name}</span></span>
                <span class="mover-change ${direction}">${sign}${stock.changePct.toFixed(2)}%</span>
            </button>`;
        }).join("");
        el.querySelectorAll("[data-symbol]").forEach(button => button.addEventListener("click", () => selectSymbol(button.dataset.symbol)));
    };
    render("topGainers",ranked.slice(0,3),"up");
    render("topLosers",ranked.slice(-3).reverse(),"down");
}

function renderPriceChart() {
    const canvas = document.getElementById("priceChart");
    if (!canvas) return;
    const stock = stocks.find(item => item.symbol === selectedSymbol) || stocks[0];
    const title = document.getElementById("chartTitle");
    if (title) title.textContent = `${stock.symbol} · ${formatMoney(stock.price)}`;
    const width = Math.max(260,Math.floor(canvas.getBoundingClientRect().width));
    const height = 112, ratio = window.devicePixelRatio || 1;
    canvas.width = width*ratio; canvas.height = height*ratio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,width,height);
    const values = stock.history.length > 1 ? stock.history : [stock.price*.999,stock.price];
    const min = Math.min(...values), max = Math.max(...values), spread = Math.max(max-min,stock.price*.001);
    ctx.strokeStyle="#edf0f2";ctx.lineWidth=1;
    for(let n=0;n<4;n++){const y=9+(height-18)*n/3;ctx.beginPath();ctx.moveTo(4,y);ctx.lineTo(width-4,y);ctx.stroke()}
    ctx.beginPath();
    values.forEach((value,index)=>{const x=4+(width-8)*index/Math.max(1,values.length-1);const y=9+(max-value)/spread*(height-18);if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
    ctx.strokeStyle=values[values.length-1]>=values[0]?"#159b68":"#d84b5b";ctx.lineWidth=2;ctx.stroke();
}

// ----- UI: watchlist -----
function renderStocksTable(filter = "") {
    const tbody = document.getElementById("stocksBody");
    tbody.innerHTML = "";

    const lowerFilter = filter.trim().toLowerCase();

    stocks
        .filter(s => {
            if (!lowerFilter) return true;
            return (
                s.symbol.toLowerCase().includes(lowerFilter) ||
                s.name.toLowerCase().includes(lowerFilter)
            );
        })
        .forEach(stock => {
            const tr = document.createElement("tr");
            const change = stock.price - stock.prevPrice;
            const changePct = stock.prevPrice ? (change / stock.prevPrice) * 100 : 0;
            const up = change >= 0;
            const sign = up ? "+" : "";

            tr.innerHTML = `
                <td>${stock.symbol}</td>
                <td>${stock.name}</td>
                <td class="price">${formatMoney(stock.price)}</td>
                <td>
                    <span class="badge-change ${up ? "up" : "down"}">
                        ${sign}${change.toFixed(2)} (${sign}${changePct.toFixed(2)}%)
                    </span>
                </td>
                <td>
                    <button class="watch-btn" data-symbol="${stock.symbol}">
                        Trade
                    </button>
                </td>
            `;

            tbody.appendChild(tr);
        });

    tbody.querySelectorAll(".watch-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const symbol = btn.getAttribute("data-symbol");
            selectSymbol(symbol);
        });
    });
}

// ----- UI: portfolio & summary -----
function renderPortfolio() {
    const tbody = document.getElementById("portfolioBody");
    tbody.innerHTML = "";

    let portfolioValue = 0;

    Object.keys(portfolio).forEach(symbol => {
        const pos = portfolio[symbol];
        if (pos.qty <= 0) return;

        const stock = stocks.find(s => s.symbol === symbol);
        const lastPrice = stock ? stock.price : pos.avgPrice;
        const positionValue = lastPrice * pos.qty;
        const cost = pos.avgPrice * pos.qty;
        const pl = positionValue - cost;
        const plPct = cost > 0 ? (pl / cost) * 100 : 0;

        portfolioValue += positionValue;

        const tr = document.createElement("tr");

        let plDisplay = plView === "amount"
            ? formatMoney(pl)
            : formatPercent(plPct);
        const plColor = pl >= 0 ? "#22c55e" : "#fb7185";

        tr.innerHTML = `
            <td>${symbol}</td>
            <td>${pos.qty}</td>
            <td class="price">${formatMoney(pos.avgPrice)}</td>
            <td class="price">${formatMoney(lastPrice)}</td>
            <td class="price">${formatMoney(positionValue)}</td>
            <td class="price" style="color:${plColor}">
                ${plDisplay}
            </td>
        `;
        tbody.appendChild(tr);
    });

    const cashDisplay = document.getElementById("cashDisplay");
    const portfolioValueDisplay = document.getElementById("portfolioValueDisplay");
    const totalValueDisplay = document.getElementById("totalValueDisplay");

    cashDisplay.textContent = formatMoney(cash);
    portfolioValueDisplay.textContent = formatMoney(portfolioValue);
    totalValueDisplay.textContent = formatMoney(portfolioValue + cash);

    renderEducationTip(portfolioValue);
    renderCurrentPositionBox();
    const marginDebt = Object.values(portfolio).reduce((sum, position) => sum + (position.debt || 0), 0);
    const debtEl = document.getElementById("marginDebtDisplay");
    if (debtEl) debtEl.textContent = formatMoney(marginDebt);
    totalValueDisplay.textContent = formatMoney(cash + portfolioValue - marginDebt);
}

// ----- UI: history & stats -----
function renderHistory() {
    const tbody = document.getElementById("historyBody");
    tbody.innerHTML = "";

    history
        .slice()
        .reverse()
        .forEach(trade => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${trade.time}</td>
                <td>${trade.symbol}</td>
                <td>${trade.side.toUpperCase()}</td>
                <td>${trade.kind} · ${(trade.product || "delivery").toUpperCase()}</td>
                <td>${trade.qty}</td>
                <td class="price">${formatMoney(trade.price)}</td>
                <td class="price">${formatMoney(trade.fees)}</td>
            `;
            tbody.appendChild(tr);
        });
}

function renderSessionStats() {
    document.getElementById("tradesToday").textContent = tradesTodayCount.toString();
    const winRateEl = document.getElementById("winRate");
    if (tradesTodayCount === 0) {
        winRateEl.textContent = "–";
    } else {
        const wr = (winsCount / tradesTodayCount) * 100;
        winRateEl.textContent = wr.toFixed(0) + "%";
    }
}

// ----- UI: education & position box -----
function renderEducationTip(portfolioValue) {
    const el = document.getElementById("educationTip");
    if (!el) return;

    const total = portfolioValue + cash - Object.values(portfolio).reduce((sum, position) => sum + (position.debt || 0), 0);
    if (total <= 0) {
        el.textContent = "";
        return;
    }

    let maxWeight = 0;
    let maxSymbol = null;

    Object.keys(portfolio).forEach(symbol => {
        const pos = portfolio[symbol];
        if (pos.qty <= 0) return;
        const stock = stocks.find(s => s.symbol === symbol);
        const price = stock ? stock.price : pos.avgPrice;
        const value = price * pos.qty;
        const weight = value / total;
        if (weight > maxWeight) {
            maxWeight = weight;
            maxSymbol = symbol;
        }
    });

    // Suggest max position size based on mode
    let suggestedMax = 0.15;
    if (mode === "conservative") suggestedMax = 0.1;
    if (mode === "aggressive") suggestedMax = 0.3;

    if (maxWeight > suggestedMax) {
        el.textContent =
            `Mode: ${mode.toUpperCase()}. ` +
            `Your largest position (${maxSymbol}) is about ${(maxWeight * 100).toFixed(0)}% of capital. ` +
            `Try keeping positions under ${(suggestedMax * 100).toFixed(0)}% in this mode.`;
    } else if (!isMarketOpen()) {
        el.textContent =
            "Market is closed. In real life you would queue limit orders or plan your entries for the next session.";
    } else if (history.length >= 10) {
        el.textContent =
            "You’ve taken several trades. Pause and review: were you following your mode (conservative/balanced/aggressive) or just clicking?";
    } else {
        el.textContent =
            "Think in terms of risk per trade (for example, 0.5–1% of capital) instead of betting randomly sized quantities.";
    }
}

function renderCurrentPositionBox() {
    const box = document.getElementById("currentPositionBox");
    if (!box) return;

    if (!selectedSymbol || !portfolio[selectedSymbol] || portfolio[selectedSymbol].qty <= 0) {
        box.textContent = "No open position in the selected stock yet.";
        return;
    }

    const pos = portfolio[selectedSymbol];
    const stock = stocks.find(s => s.symbol === selectedSymbol);
    const lastPrice = stock ? stock.price : pos.avgPrice;
    const value = lastPrice * pos.qty;
    const cost = pos.avgPrice * pos.qty;
    const pl = value - cost;
    const plPct = cost > 0 ? (pl / cost) * 100 : 0;

    let plDisplay = plView === "amount"
        ? formatMoney(pl)
        : formatPercent(plPct);

    box.innerHTML = `
        <div><strong>${selectedSymbol}</strong> – Qty: ${pos.qty}</div>
        <div>Avg: ${formatMoney(pos.avgPrice)} | Last: ${formatMoney(lastPrice)}</div>
        <div>Product: ${(pos.product || "delivery").toUpperCase()} · Margin loan: ${formatMoney(pos.debt || 0)}</div>
        <div>Value: ${formatMoney(value)}</div>
        <div>P/L:
            <span style="color:${pl >= 0 ? "#22c55e" : "#fb7185"}">
                ${plDisplay}
            </span>
        </div>
    `;
}

function renderEstimatedCost() {
    const label = document.getElementById("estimatedCost");
    if (!selectedSymbol || !label) {
        label.textContent = "–";
        return;
    }

    const qty = Number(document.getElementById("tradeQuantity").value || 0);
    const kind = document.getElementById("orderKind").value;
    const stock = stocks.find(s => s.symbol === selectedSymbol);
    if (!stock || qty <= 0) {
        label.textContent = "–";
        return;
    }

    let price = stock.price;
    if (kind === "limit") {
        const limit = Number(document.getElementById("limitPrice").value || 0);
        if (limit > 0) price = limit;
    } else {
        price = stock.price * (1 + SLIPPAGE_PCT);
    }

    const gross = price * qty;
    const product = document.getElementById("productType")?.value || "delivery";
    const marginRate = product === "intraday" ? 0.20 : product === "mtf" ? 0.50 : 1;
    label.textContent = formatMoney(gross * marginRate + COMMISSION_PER_TRADE) + (marginRate < 1 ? " margin" : "");
}

// ----- Selection -----
function selectSymbol(symbol) {
    selectedSymbol = symbol;
    const stock = stocks.find(s => s.symbol === symbol);
    const label = document.getElementById("selectedStockLabel");
    if (stock && label) {
        label.textContent = `${stock.symbol} • ${stock.name}`;
    }
    renderCurrentPositionBox();
    renderEstimatedCost();
    renderPriceChart();
}

// ----- Trading -----
function placeOrder(side, kind, limitPrice, quantity, productType = "delivery") {
    const msgEl = document.getElementById("tradeMessage");
    msgEl.textContent = "";
    msgEl.className = "message";

    if (!selectedSymbol) {
        msgEl.textContent = "Select a stock from the watchlist first.";
        msgEl.classList.add("error");
        return;
    }

    const stock = stocks.find(s => s.symbol === selectedSymbol);
    if (!stock) {
        msgEl.textContent = "Invalid stock selection.";
        msgEl.classList.add("error");
        return;
    }

    quantity = Number(quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
        msgEl.textContent = "Quantity must be positive.";
        msgEl.classList.add("error");
        return;
    }

    if (kind === "limit") {
        limitPrice = Number(limitPrice);
        if (!Number.isFinite(limitPrice) || limitPrice <= 0) {
            msgEl.textContent = "Limit price must be positive.";
            msgEl.classList.add("error");
            return;
        }
    }

    if (!isMarketOpen()) {
        msgEl.textContent =
            "Market is closed in this simulator. Try during market hours to see execution.";
        msgEl.classList.add("error");
        return;
    }

    let executionPrice = stock.price;

    if (kind === "market") {
        const slipFactor = side === "buy" ? 1 + SLIPPAGE_PCT : 1 - SLIPPAGE_PCT;
        executionPrice = stock.price * slipFactor;
    } else if (kind === "limit") {
        if (side === "buy" && executionPrice > limitPrice) {
            msgEl.textContent = "Buy limit not reached (price above your limit).";
            msgEl.classList.add("error");
            return;
        }
        if (side === "sell" && executionPrice < limitPrice) {
            msgEl.textContent = "Sell limit not reached (price below your limit).";
            msgEl.classList.add("error");
            return;
        }
        executionPrice = limitPrice;
    }

    const grossValue = executionPrice * quantity;
    const fees = COMMISSION_PER_TRADE;
    const marginRate = productType === "intraday" ? 0.20 : productType === "mtf" ? 0.50 : 1;
    const requiredCash = grossValue * marginRate + fees;

    let tradePL = 0;

    if (side === "buy") {
        if (portfolio[selectedSymbol]?.product && portfolio[selectedSymbol].product !== productType) {
            msgEl.textContent = "Close the existing position before changing its product type.";
            msgEl.classList.add("error");
            return;
        }
        if (requiredCash > cash) {
            msgEl.textContent = "Not enough virtual cash for the required margin and fees.";
            msgEl.classList.add("error");
            return;
        }

        cash -= requiredCash;

        if (!portfolio[selectedSymbol]) {
            portfolio[selectedSymbol] = { qty: 0, avgPrice: executionPrice, debt: 0, product: productType };
        }

        const pos = portfolio[selectedSymbol];
        pos.debt = (pos.debt || 0) + grossValue * (1 - marginRate);
        pos.product = productType;
        const newQty = pos.qty + quantity;
        const existingCost = pos.avgPrice * pos.qty;
        const newCost = existingCost + grossValue;
        pos.qty = newQty;
        pos.avgPrice = newCost / newQty;

        msgEl.textContent =
            `Bought ${quantity} ${selectedSymbol} at ${formatMoney(executionPrice)} (incl. ₹${fees.toFixed(2)} commission).`;
        msgEl.classList.add("success");
    } else {
        if (!portfolio[selectedSymbol] || portfolio[selectedSymbol].qty < quantity) {
            msgEl.textContent = "Not enough shares to sell.";
            msgEl.classList.add("error");
            return;
        }

        const pos = portfolio[selectedSymbol];
        if (pos.product !== productType) {
            msgEl.textContent = `This position is ${pos.product.toUpperCase()}. Select the same product type to exit it.`;
            msgEl.classList.add("error");
            return;
        }
        const avg = pos.avgPrice;
        const costForThis = avg * quantity;
        const debtRelease = (pos.debt || 0) * (quantity / pos.qty);
        pos.qty -= quantity;
        pos.debt = Math.max(0,(pos.debt || 0)-debtRelease);
        cash += grossValue - fees - debtRelease;
        tradePL = grossValue - fees - costForThis;
        if (pos.qty === 0) delete portfolio[selectedSymbol];

        msgEl.textContent =
            `Sold ${quantity} ${selectedSymbol} at ${formatMoney(executionPrice)} (after ₹${fees.toFixed(2)} commission).`;
        msgEl.classList.add("success");
    }

    const now = new Date();
    history.push({
        time: now.toLocaleTimeString(),
        symbol: selectedSymbol,
        side,
        kind,
        product: productType,
        qty: quantity,
        price: executionPrice,
        fees,
        pl: tradePL
    });

    // update stats
    tradesTodayCount += 1;
    if (tradePL > 0) winsCount += 1;

    renderPortfolio();
    renderHistory();
    renderEstimatedCost();
    renderSessionStats();
}

// ----- Reset / mode / PL toggle -----
function resetAccount() {
    cash = INITIAL_CASH;
    portfolio = {};
    history = [];
    selectedSymbol = null;
    tradesTodayCount = 0;
    winsCount = 0;

    document.getElementById("selectedStockLabel").textContent =
        "Select a stock from the watchlist";

    document.getElementById("tradeMessage").textContent = "";
    document.getElementById("tradeMessage").className = "message";

    renderStocksTable(document.getElementById("searchInput").value);
    renderPortfolio();
    renderHistory();
    renderSessionStats();
    renderEstimatedCost();
}

// ----- Events -----
document.addEventListener("DOMContentLoaded", () => {
    // starting capital select
    const capitalSelect = document.getElementById("startingCapital");
    INITIAL_CASH = Number(capitalSelect.value);
    cash = INITIAL_CASH;

    capitalSelect.addEventListener("change", () => {
        INITIAL_CASH = Number(capitalSelect.value);
        resetAccount();
    });

    // mode select
    const modeSelect = document.getElementById("modeSelect");
    modeSelect.addEventListener("change", () => {
        mode = modeSelect.value;
        renderEducationTip(0); // will be recalculated on next portfolio render
        renderPortfolio();
    });

    // PL toggle
    // Portfolio P/L is displayed as an amount; margin debt is shown separately.

    // search
    const searchInput = document.getElementById("searchInput");
    searchInput.addEventListener("input", () => {
        renderStocksTable(searchInput.value);
    });

    // side toggle
    const sideButtons = document.querySelectorAll("#sideToggle .pill");
    const tradeTypeInput = document.getElementById("tradeType");
    sideButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            sideButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            tradeTypeInput.value = btn.getAttribute("data-side");
            renderEstimatedCost();
        });
    });

    // order kind / limit group
    const orderKindSelect = document.getElementById("orderKind");
    const limitGroup = document.getElementById("limitPriceGroup");
    orderKindSelect.addEventListener("change", () => {
        const showLimit = orderKindSelect.value === "limit";
        limitGroup.style.display = showLimit ? "flex" : "none";
        renderEstimatedCost();
    });

    document.getElementById("tradeQuantity").addEventListener("input", renderEstimatedCost);
    document.getElementById("limitPrice").addEventListener("input", renderEstimatedCost);
    const productSelect = document.getElementById("productType");
    const productExplanation = document.getElementById("productExplanation");
    const explainProduct = () => {
        const explanations = {
            delivery: "Delivery: pay the full position value. Shares remain in your virtual portfolio after the session.",
            intraday: "Intraday: 5× simulated exposure with 20% upfront margin. Open intraday positions are automatically squared off when the simulated market closes.",
            mtf: "MTF: 2× simulated exposure with 50% upfront margin. Financing interest and real broker-specific haircuts are not modelled."
        };
        productExplanation.textContent = explanations[productSelect.value];
        renderEstimatedCost();
    };
    productSelect.addEventListener("change", explainProduct);
    explainProduct();

    const glossary = {
        "mtf":"MTF (Margin Trading Facility) lets a trader buy eligible shares by paying part of the value while the broker funds the rest. The funded amount creates a liability and usually attracts interest. This simulator uses a simplified 2× example; real eligibility, rates and haircuts vary by broker.",
        "intraday":"Intraday means opening and closing a position within the same trading session. This simulator models 5× exposure and automatically closes intraday positions when the simulated market session ends. Leverage magnifies losses as well as gains.",
        "delivery":"Delivery means buying shares with the full purchase value and holding them beyond the trading session. In this simulator, delivery uses 1× exposure and no margin loan.",
        "stop loss":"A stop-loss is an exit instruction intended to limit a loss if price moves against a position. A stop price does not guarantee the exact fill price; gaps and slippage can cause a worse execution.",
        "limit order":"A limit order sets the maximum price you will pay to buy, or the minimum price you will accept to sell. It may never execute if the market does not reach your limit.",
        "market order":"A market order asks for execution at the best available price. The final fill can differ from the displayed price because of spread, liquidity and slippage.",
        "leverage":"Leverage gives exposure larger than the cash you put up. It magnifies both profit and loss. A 5× position can lose about 5% of your own capital from a 1% adverse move, before costs.",
        "margin call":"A margin call happens when account equity falls below the required maintenance level. A broker may ask for more funds or liquidate positions. This prototype does not model real exchange or broker margin rules.",
        "top gainers":"Top gainers are the instruments with the largest percentage rise from the chosen reference price during a period. Here the list is calculated from each synthetic stock's simulated session open.",
        "top losers":"Top losers are the instruments with the largest percentage fall from the chosen reference price during a period. These values are generated locally and are not live exchange quotes."
    };
    const question = document.getElementById("learnQuestion");
    const answer = document.getElementById("learnAnswer");
    const explain = query => {
        const normalized = query.trim().toLowerCase();
        if (!normalized) return "Type a term such as MTF, intraday, stop loss, leverage or limit order.";
        const key = Object.keys(glossary).find(term => normalized.includes(term) || term.includes(normalized));
        return key ? glossary[key] : "I don't have a reviewed definition for that phrase yet. Try MTF, intraday, delivery, stop loss, limit order, market order, leverage, margin call, top gainers or top losers.";
    };
    const answerQuestion = () => { answer.textContent = explain(question.value); };
    document.getElementById("askLearn").addEventListener("click", answerQuestion);
    question.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); answerQuestion(); } });
    document.querySelectorAll("[data-term]").forEach(button => button.addEventListener("click", () => {
        question.value = button.dataset.term; answerQuestion();
    }));

    const leverageSlider = document.getElementById("leverageSlider");
    function updateLeverageVisual() {
        const capital = Number(document.getElementById("startingCapital").value);
        const leverage = Number(leverageSlider.value);
        const exposure = capital * leverage;
        document.getElementById("capitalVizLabel").textContent = formatMoney(capital);
        document.getElementById("ownCapitalValue").textContent = formatMoney(capital);
        document.getElementById("exposureValue").textContent = formatMoney(exposure);
        document.getElementById("ownCapitalBar").style.width = (100 / leverage) + "%";
        document.getElementById("exposureBar").style.width = "100%";
        document.getElementById("leverageRisk").textContent = `${leverage}× exposure means a 1% adverse price move changes the position by about ${formatMoney(exposure * .01)} before fees. Leverage magnifies losses and gains.`;
    }
    leverageSlider.addEventListener("input", updateLeverageVisual);
    document.getElementById("startingCapital").addEventListener("change", updateLeverageVisual);
    updateLeverageVisual();

    // reset
    document.getElementById("resetBtn").addEventListener("click", resetAccount);

    // form submit
    const form = document.getElementById("tradeForm");
    form.addEventListener("submit", e => {
        e.preventDefault();
        const side = document.getElementById("tradeType").value;
        const kind = document.getElementById("orderKind").value;
        const qty = document.getElementById("tradeQuantity").value;
        const productType = document.getElementById("productType").value;
        const limitPrice =
            kind === "limit" ? document.getElementById("limitPrice").value : null;
        placeOrder(side, kind, limitPrice, qty, productType);
    });

    // initial renders
    renderStocksTable();
    renderMarketMovers();
    renderPriceChart();
    renderPortfolio();
    renderHistory();
    renderSessionStats();
    updateMarketStatus();
    renderEstimatedCost();

    // price + UI refresh
    setInterval(() => {
        if (isMarketOpen()) updateStockPrices();
        renderStocksTable(document.getElementById("searchInput").value);
        renderPortfolio();
        updateMarketStatus();
        renderEstimatedCost();
    }, 2500);
});
