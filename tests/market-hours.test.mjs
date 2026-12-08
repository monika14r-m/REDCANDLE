import test from "node:test";
import assert from "node:assert/strict";
import { isMarketOpenAt } from "../frontend/market-hours.mjs";

const at = (iso) => new Date(iso);

test("opens at 09:15 India time on weekdays", () => {
    assert.equal(isMarketOpenAt(at("2026-11-23T03:45:00Z")), true);
});
test("rejects the minute before opening", () => {
    assert.equal(isMarketOpenAt(at("2026-11-23T03:44:00Z")), false);
});
test("includes 15:29 IST and closes at 15:30", () => {
    assert.equal(isMarketOpenAt(at("2026-11-23T09:59:00Z")), true);
    assert.equal(isMarketOpenAt(at("2026-11-23T10:00:00Z")), false);
});
test("closes on weekends regardless of local time", () => {
    assert.equal(isMarketOpenAt(at("2026-11-21T05:00:00Z")), false);
    assert.equal(isMarketOpenAt(at("2026-11-22T05:00:00Z")), false);
});
test("uses India Standard Time consistently through the year", () => {
    assert.equal(isMarketOpenAt(at("2026-06-15T03:45:00Z")), true);
    assert.equal(isMarketOpenAt(at("2026-06-15T03:44:00Z")), false);
    assert.equal(isMarketOpenAt(at("2026-06-15T09:59:00Z")), true);
    assert.equal(isMarketOpenAt(at("2026-06-15T10:00:00Z")), false);
});
test("invalid date values are safely closed", () => {
    assert.equal(isMarketOpenAt(new Date("invalid")), false);
    assert.equal(isMarketOpenAt(null), false);
    assert.equal(isMarketOpenAt("2026-11-23T03:45:00Z"), false);
});
