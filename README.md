# PulseLink — Smartwatch BLE Companion

A small browser application that connects to a compatible smartwatch over Bluetooth Low Energy (BLE) and displays data exposed through standard Bluetooth GATT services.

**Repository:** https://github.com/hereditary666/pulselink-smartwatch-ble

## Features

- Browser device chooser and explicit user permission.
- BLE GATT connection, disconnect detection, manual disconnect, and reconnect.
- Reads standard Device Information fields when available: manufacturer, model, firmware, and software revision.
- Reads the standard Battery Level characteristic and listens for battery notifications when supported.
- Subscribes to standard Heart Rate Measurement notifications and decodes both 8-bit and 16-bit values.
- Service availability indicators, status messages, and a connection activity log.
- No third-party JavaScript dependencies.

## Technology and connection plan

1. The user presses **Connect a watch**. The browser opens its Bluetooth chooser; the app does not scan in the background.
2. The user selects a nearby BLE device and grants the browser permission.
3. The app calls `device.gatt.connect()` to open a GATT connection.
4. It checks the standard Generic Access, Device Information, Battery, and Heart Rate services.
5. It reads readable text and battery characteristics, then subscribes to heart-rate notifications (and battery notifications if supported).
6. A `gattserverdisconnected` event updates the UI. The user can reconnect or disconnect manually.

## Requirements and limitations

- Use a browser with Web Bluetooth support. Support is not universal; a current desktop Chromium-based browser such as Google Chrome or Microsoft Edge is the intended test environment.
- Web Bluetooth requires a secure context. `http://localhost` works for local development; a deployed site must use HTTPS.
- The computer must have Bluetooth enabled, and the smartwatch must be nearby and expose BLE GATT services.
- Many consumer smartwatches use manufacturer-specific services or expose health data only through their official companion app. This project can only read standard services listed above; it does not claim that every smartwatch will expose them.
- Heart rate is shown only when the watch provides the standard Heart Rate Service and sends notifications. Step count, sleep, GPS, and other vendor-specific data are not implemented.
- The app does not store or upload readings to a server.

## Run locally (Windows, macOS, or Linux)

1. Install Node.js if you want to run the automated tests (Node 18+ recommended).
2. Open a terminal in the project folder.
3. Start a local static server:

   ```bash
   python -m http.server 8000
   ```

   On some Windows systems, use `py -m http.server 8000` instead.

4. Open `http://localhost:8000` in Chrome or Edge.
5. Turn on Bluetooth, keep the watch nearby, click **Connect a watch**, select the device, and approve the browser permission prompt.
6. Check the battery and service cards. Heart rate appears when the device sends a standard heart-rate notification.

## Run automated tests

```bash
npm test
```

The automated tests validate the BLE value decoders. They do not replace testing with a physical smartwatch. GitHub Actions also runs the test suite on pushes to `main` and on pull requests.

## Manual hardware test checklist

See [TESTING.md](./TESTING.md) for the hardware test cases and a results table to complete after using a real watch.

## GitHub repository

The project is published at https://github.com/hereditary666/pulselink-smartwatch-ble. Clone it with:

```bash
git clone https://github.com/hereditary666/pulselink-smartwatch-ble.git
cd pulselink-smartwatch-ble
```

Do not commit access tokens, passwords, or private device data.

## License

MIT. See [LICENSE](./LICENSE).
