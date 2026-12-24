import {
  decodeBluetoothText,
  parseBatteryLevel,
  parseHeartRateMeasurement,
} from "./bluetooth-utils.js";

const OPTIONAL_SERVICES = [
  "battery_service",
  "device_information",
  "heart_rate",
  "generic_access",
];

const elements = {
  statusDot: document.querySelector("#statusDot"),
  connectionStatus: document.querySelector("#connectionStatus"),
  connectionHint: document.querySelector("#connectionHint"),
  compatibilityNote: document.querySelector("#compatibilityNote"),
  connectButton: document.querySelector("#connectButton"),
  reconnectButton: document.querySelector("#reconnectButton"),
  disconnectButton: document.querySelector("#disconnectButton"),
  refreshButton: document.querySelector("#refreshButton"),
  clearLogButton: document.querySelector("#clearLogButton"),
  heartRateValue: document.querySelector("#heartRateValue"),
  heartRateStatus: document.querySelector("#heartRateStatus"),
  batteryValue: document.querySelector("#batteryValue"),
  batteryBar: document.querySelector("#batteryBar"),
  batteryStatus: document.querySelector("#batteryStatus"),
  deviceName: document.querySelector("#deviceName"),
  manufacturerName: document.querySelector("#manufacturerName"),
  modelNumber: document.querySelector("#modelNumber"),
  firmwareRevision: document.querySelector("#firmwareRevision"),
  softwareRevision: document.querySelector("#softwareRevision"),
  batteryIndicator: document.querySelector("#batteryIndicator"),
  deviceInfoIndicator: document.querySelector("#deviceInfoIndicator"),
  heartRateIndicator: document.querySelector("#heartRateIndicator"),
  batteryServiceState: document.querySelector("#batteryServiceState"),
  deviceInfoServiceState: document.querySelector("#deviceInfoServiceState"),
  heartRateServiceState: document.querySelector("#heartRateServiceState"),
  activityLog: document.querySelector("#activityLog"),
};

let selectedDevice = null;
let connectedServer = null;
let activeHeartRateCharacteristic = null;
let activeBatteryCharacteristic = null;

function log(message) {
  const item = document.createElement("li");
  const time = document.createElement("time");
  const text = document.createElement("span");
  time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  text.textContent = message;
  item.append(time, text);
  elements.activityLog.prepend(item);
  while (elements.activityLog.children.length > 30) {
    elements.activityLog.lastElementChild.remove();
  }
}

function setConnectionState(state, hint) {
  const connected = state === "connected";
  const failed = state === "error";
  elements.connectionStatus.textContent = connected ? "Connected" : failed ? "Connection issue" : "Not connected";
  elements.connectionHint.textContent = hint;
  elements.statusDot.classList.toggle("connected", connected);
  elements.statusDot.classList.toggle("error", failed);
  elements.connectButton.disabled = connected;
  elements.reconnectButton.disabled = !selectedDevice || connected;
  elements.disconnectButton.disabled = !connected;
  elements.refreshButton.disabled = !connected;
}

function setServiceState(indicator, label, state, message) {
  indicator.classList.remove("available", "unavailable");
  if (state === "available") indicator.classList.add("available");
  if (state === "unavailable") indicator.classList.add("unavailable");
  label.textContent = message;
}

function setText(target, value, fallback = "Not provided") {
  target.textContent = value || fallback;
}

function friendlyError(error) {
  if (error?.name === "NotFoundError") return "No device was selected.";
  if (error?.name === "NotAllowedError") return "Bluetooth permission was not granted or the request was cancelled.";
  if (error?.name === "SecurityError") return "Bluetooth requires HTTPS or localhost and browser permission.";
  if (error?.name === "NetworkError") return "The watch could not be reached. Keep it nearby and try again.";
  return error?.message || "An unexpected Bluetooth error occurred.";
}

async function getOptionalService(server, uuid) {
  try {
    return await server.getPrimaryService(uuid);
  } catch (error) {
    if (error?.name !== "NotFoundError" && error?.name !== "AccessDeniedError") {
      log(`Could not access ${uuid}: ${friendlyError(error)}`);
    }
    return null;
  }
}

async function readTextCharacteristic(service, characteristicUuid, target, label) {
  try {
    const characteristic = await service.getCharacteristic(characteristicUuid);
    const value = await characteristic.readValue();
    const decoded = decodeBluetoothText(value);
    if (decoded) setText(target, decoded);
    log(`${label} read successfully.`);
    return true;
  } catch (error) {
    log(`${label} is not readable: ${friendlyError(error)}`);
    return false;
  }
}

function updateBattery(dataView, source = "read") {
  try {
    const level = parseBatteryLevel(dataView);
    elements.batteryValue.textContent = String(level);
    elements.batteryBar.style.width = `${level}%`;
    elements.batteryStatus.textContent = source === "notification" ? "Live update received" : "Latest reading received";
  } catch (error) {
    elements.batteryStatus.textContent = "The watch returned an invalid battery value";
    log(error.message);
  }
}

function updateHeartRate(dataView) {
  try {
    const { bpm } = parseHeartRateMeasurement(dataView);
    elements.heartRateValue.textContent = String(bpm);
    elements.heartRateStatus.textContent = `Updated at ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    log(`Could not decode heart-rate data: ${error.message}`);
  }
}

async function loadWatchInformation(server) {
  elements.heartRateValue.textContent = "--";
  elements.heartRateStatus.textContent = "Waiting for a compatible sensor";
  elements.batteryValue.textContent = "--";
  elements.batteryBar.style.width = "0%";
  elements.batteryStatus.textContent = "No battery reading yet";
  setServiceState(elements.batteryIndicator, elements.batteryServiceState, "unknown", "Checking…");
  setServiceState(elements.deviceInfoIndicator, elements.deviceInfoServiceState, "unknown", "Checking…");
  setServiceState(elements.heartRateIndicator, elements.heartRateServiceState, "unknown", "Checking…");

  const accessService = await getOptionalService(server, "generic_access");
  if (accessService) {
    try {
      const nameCharacteristic = await accessService.getCharacteristic("device_name");
      const nameValue = await nameCharacteristic.readValue();
      setText(elements.deviceName, decodeBluetoothText(nameValue), selectedDevice?.name || "Unknown device");
    } catch {
      setText(elements.deviceName, selectedDevice?.name || "Unknown device");
    }
  } else {
    setText(elements.deviceName, selectedDevice?.name || "Unknown device");
  }

  const infoService = await getOptionalService(server, "device_information");
  if (infoService) {
    setServiceState(elements.deviceInfoIndicator, elements.deviceInfoServiceState, "available", "Service available");
    const results = await Promise.all([
      readTextCharacteristic(infoService, "manufacturer_name_string", elements.manufacturerName, "Manufacturer"),
      readTextCharacteristic(infoService, "model_number_string", elements.modelNumber, "Model number"),
      readTextCharacteristic(infoService, "firmware_revision_string", elements.firmwareRevision, "Firmware revision"),
      readTextCharacteristic(infoService, "software_revision_string", elements.softwareRevision, "Software revision"),
    ]);
    if (!results.some(Boolean)) {
      elements.deviceInfoServiceState.textContent = "Service found, but readable details were not available";
    }
  } else {
    setServiceState(elements.deviceInfoIndicator, elements.deviceInfoServiceState, "unavailable", "Not exposed by this watch");
  }

  const batteryService = await getOptionalService(server, "battery_service");
  if (batteryService) {
    try {
      activeBatteryCharacteristic = await batteryService.getCharacteristic("battery_level");
      const value = await activeBatteryCharacteristic.readValue();
      updateBattery(value);
      setServiceState(elements.batteryIndicator, elements.batteryServiceState, "available", "Service available · reading received");
      activeBatteryCharacteristic.addEventListener("characteristicvaluechanged", (event) => updateBattery(event.target.value, "notification"));
      if (activeBatteryCharacteristic.properties.notify) {
        await activeBatteryCharacteristic.startNotifications();
        elements.batteryStatus.textContent = "Live updates enabled";
      }
    } catch (error) {
      activeBatteryCharacteristic = null;
      setServiceState(elements.batteryIndicator, elements.batteryServiceState, "unavailable", "Service found, but battery level could not be read");
      log(`Battery reading unavailable: ${friendlyError(error)}`);
    }
  } else {
    setServiceState(elements.batteryIndicator, elements.batteryServiceState, "unavailable", "Not exposed by this watch");
  }

  const heartRateService = await getOptionalService(server, "heart_rate");
  if (heartRateService) {
    try {
      activeHeartRateCharacteristic = await heartRateService.getCharacteristic("heart_rate_measurement");
      activeHeartRateCharacteristic.addEventListener("characteristicvaluechanged", (event) => updateHeartRate(event.target.value));
      await activeHeartRateCharacteristic.startNotifications();
      setServiceState(elements.heartRateIndicator, elements.heartRateServiceState, "available", "Notifications enabled · waiting for reading");
      elements.heartRateStatus.textContent = "Listening for live heart-rate updates";
      log("Heart-rate notifications enabled.");
    } catch (error) {
      activeHeartRateCharacteristic = null;
      setServiceState(elements.heartRateIndicator, elements.heartRateServiceState, "unavailable", "Service found, but notifications are unavailable");
      log(`Heart-rate notifications unavailable: ${friendlyError(error)}`);
    }
  } else {
    setServiceState(elements.heartRateIndicator, elements.heartRateServiceState, "unavailable", "Not exposed by this watch");
  }
}

async function connectSelectedDevice() {
  if (!selectedDevice?.gatt) throw new Error("Select a Bluetooth device first.");
  elements.connectionHint.textContent = "Connecting to the watch…";
  connectedServer = await selectedDevice.gatt.connect();
  setConnectionState("connected", `Connected to ${selectedDevice.name || "your smartwatch"}.`);
  log(`Connected to ${selectedDevice.name || "Bluetooth device"}.`);
  await loadWatchInformation(connectedServer);
}

async function chooseAndConnect() {
  if (!navigator.bluetooth) {
    setConnectionState("error", "This browser does not provide Web Bluetooth. Try a supported Chromium browser on desktop.");
    return;
  }
  if (!window.isSecureContext) {
    setConnectionState("error", "Open this app on localhost or through HTTPS to use Bluetooth.");
    return;
  }

  elements.connectButton.disabled = true;
  elements.connectionHint.textContent = "Choose your smartwatch in the browser dialog…";
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: OPTIONAL_SERVICES,
    });

    if (selectedDevice) {
      selectedDevice.removeEventListener("gattserverdisconnected", handleDisconnect);
    }
    selectedDevice = device;
    selectedDevice.addEventListener("gattserverdisconnected", handleDisconnect);
    setText(elements.deviceName, selectedDevice.name || "Unknown device");
    log(`Device selected: ${selectedDevice.name || "Unnamed BLE device"}.`);
    await connectSelectedDevice();
  } catch (error) {
    setConnectionState(error?.name === "NotFoundError" ? "disconnected" : "error", friendlyError(error));
    log(`Connection was not completed: ${friendlyError(error)}`);
  } finally {
    elements.connectButton.disabled = Boolean(connectedServer?.connected);
    elements.reconnectButton.disabled = !selectedDevice || Boolean(connectedServer?.connected);
  }
}

function handleDisconnect() {
  connectedServer = null;
  activeHeartRateCharacteristic = null;
  activeBatteryCharacteristic = null;
  setConnectionState("disconnected", "The Bluetooth connection ended. Reconnect to continue reading data.");
  elements.heartRateStatus.textContent = "Disconnected";
  elements.batteryStatus.textContent = elements.batteryValue.textContent === "--" ? "Disconnected" : "Last value shown · disconnected";
  log("Watch disconnected.");
}

async function reconnect() {
  if (!selectedDevice) return;
  try {
    await connectSelectedDevice();
  } catch (error) {
    setConnectionState("error", friendlyError(error));
    log(`Reconnect failed: ${friendlyError(error)}`);
  }
}

function disconnect() {
  if (selectedDevice?.gatt?.connected) {
    selectedDevice.gatt.disconnect();
  } else {
    handleDisconnect();
  }
}

async function refreshInformation() {
  if (!connectedServer?.connected) return;
  elements.refreshButton.disabled = true;
  try {
    await loadWatchInformation(connectedServer);
    log("Watch information refreshed.");
  } catch (error) {
    log(`Refresh failed: ${friendlyError(error)}`);
  } finally {
    elements.refreshButton.disabled = !connectedServer?.connected;
  }
}

function checkBrowserSupport() {
  if (!navigator.bluetooth) {
    elements.compatibilityNote.textContent = "Web Bluetooth is unavailable in this browser. Use a supported desktop Chromium browser (for example, Chrome or Edge).";
    return;
  }
  if (!window.isSecureContext) {
    elements.compatibilityNote.textContent = "Bluetooth is blocked on insecure pages. Run the app from http://localhost or HTTPS.";
    return;
  }
  elements.compatibilityNote.textContent = "Browser Bluetooth API detected. Turn on Bluetooth and keep the watch nearby.";
}

elements.connectButton.addEventListener("click", chooseAndConnect);
elements.reconnectButton.addEventListener("click", reconnect);
elements.disconnectButton.addEventListener("click", disconnect);
elements.refreshButton.addEventListener("click", refreshInformation);
elements.clearLogButton.addEventListener("click", () => {
  elements.activityLog.replaceChildren();
  log("Activity log cleared.");
});

checkBrowserSupport();
setConnectionState("disconnected", "Choose a nearby BLE device to get started.");