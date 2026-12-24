import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeBluetoothText,
  parseBatteryLevel,
  parseHeartRateMeasurement,
} from "../src/bluetooth-utils.js";

const view = (...bytes) => new DataView(Uint8Array.from(bytes).buffer);

test("parses an 8-bit heart-rate measurement", () => {
  assert.deepEqual(parseHeartRateMeasurement(view(0x00, 72)), { bpm: 72 });
});

test("parses a 16-bit little-endian heart-rate measurement", () => {
  assert.deepEqual(parseHeartRateMeasurement(view(0x01, 0x2c, 0x01)), { bpm: 300 });
});

test("rejects a truncated heart-rate measurement", () => {
  assert.throws(() => parseHeartRateMeasurement(view(0x01, 0x2c)), /missing the heart-rate value/);
});

test("parses valid battery percentages", () => {
  assert.equal(parseBatteryLevel(view(0)), 0);
  assert.equal(parseBatteryLevel(view(85)), 85);
  assert.equal(parseBatteryLevel(view(100)), 100);
});

test("rejects battery values above 100", () => {
  assert.throws(() => parseBatteryLevel(view(101)), /between 0 and 100/);
});

test("decodes Bluetooth text and trims NUL padding", () => {
  assert.equal(decodeBluetoothText(view(0x4d, 0x49, 0x00, 0x00)), "MI");
});