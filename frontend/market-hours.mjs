const MARKET_TIME_ZONE = "Asia/Kolkata";
const MARKET_OPEN_MINUTES = 9 * 60 + 15;
const MARKET_CLOSE_MINUTES = 15 * 60 + 30;

const marketTimeFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: MARKET_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

/** Return true during regular NSE-style cash-market hours (weekdays, 09:15–15:30 IST). */
export function isMarketOpenAt(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
    const parts = Object.fromEntries(
        marketTimeFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
    );
    if (parts.weekday === "Sat" || parts.weekday === "Sun") return false;
    const minuteOfDay = Number(parts.hour) * 60 + Number(parts.minute);
    return minuteOfDay >= MARKET_OPEN_MINUTES && minuteOfDay < MARKET_CLOSE_MINUTES;
}
