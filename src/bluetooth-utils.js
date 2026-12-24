/** Decode the standard BLE Battery Level characteristic (one unsigned byte). */
export function parseBatteryLevel(dataView) {
  if (!(dataView instanceof DataView) || dataView.byteLength < 1) {
    throw new TypeError("Battery Level must contain at least one byte.");
  }

  const level = dataView.getUint8(0);
  if (level > 100) {
    throw new RangeError("Battery Level must be between 0 and 100.");
  }
  return level;
}

/** Decode the standard BLE Heart Rate Measurement characteristic. */
export function parseHeartRateMeasurement(dataView) {
  if (!(dataView instanceof DataView) || dataView.byteLength < 2) {
    throw new TypeError("Heart Rate Measurement is too short.");
  }

  const flags = dataView.getUint8(0);
  const uses16BitValue = (flags & 0x01) !== 0;
  const requiredLength = uses16BitValue ? 3 : 2;
  if (dataView.byteLength < requiredLength) {
    throw new TypeError("Heart Rate Measurement is missing the heart-rate value.");
  }

  const bpm = uses16BitValue
    ? dataView.getUint16(1, true)
    : dataView.getUint8(1);

  return { bpm };
}

/** Decode a UTF-8 text characteristic and remove trailing NUL padding. */
export function decodeBluetoothText(dataView) {
  if (!(dataView instanceof DataView)) {
    throw new TypeError("Bluetooth text must be provided as a DataView.");
  }
  return new TextDecoder("utf-8").decode(dataView).replace(/\0+$/u, "").trim();
}