# Test Plan and Results

## Test environment

- Operating system: ______________________________
- Browser and version: ___________________________
- Smartwatch make/model: _________________________
- Watch firmware: ________________________________
- Test date: _____________________________________

## Automated tests

Run `npm test` from the project folder.

| Test | Expected result | Result |
|---|---|---|
| Decode 8-bit heart-rate value | Returns the BPM value | Pass — included in test suite |
| Decode 16-bit heart-rate value | Returns the little-endian BPM value | Pass — included in test suite |
| Reject truncated heart-rate data | Throws a clear decoding error | Pass — included in test suite |
| Decode battery level | Returns an integer from 0 to 100 | Pass — included in test suite |
| Reject invalid battery level | Rejects values above 100 | Pass — included in test suite |
| Decode device text | Removes trailing NUL padding | Pass — included in test suite |

## Physical smartwatch tests

These tests require a real watch that exposes standard BLE GATT services. Do not mark them as passed until they have been performed on hardware.

| Test | Steps | Expected result | Actual result |
|---|---|---|---|
| Browser support | Open the app at `http://localhost:8000` in a supported browser | Browser support message is displayed | Not yet run — requires user hardware/browser |
| Device selection | Click **Connect a watch** and select the watch | Browser chooser appears and the selected device name is shown | Not yet run |
| GATT connection | Approve permission and connect | Status changes to Connected | Not yet run |
| Device information | Check Watch details | Manufacturer/model/revision fields appear if exposed | Not yet run |
| Battery reading | Check Watch Battery card | Battery percentage appears if Battery Service is exposed | Not yet run |
| Heart-rate notifications | Use a watch that exposes Heart Rate Service and produces readings | BPM updates appear as notifications arrive | Not yet run |
| Disconnect handling | Turn off the watch or press Disconnect | UI changes to disconnected state | Not yet run |
| Reconnect | Turn the watch back on and press Reconnect | Connection is restored when the device is available | Not yet run |
| Unsupported services | Connect a device that omits one of the standard services | UI reports that the service is not exposed; app remains usable | Not yet run |

## Test conclusion

The local automated decoder tests are included in the repository. Physical connection and sensor retrieval are **not yet verified** because they require a compatible smartwatch and a Bluetooth-enabled test computer. Complete the physical test table before reporting hardware validation as successful.