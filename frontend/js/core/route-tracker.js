import { localTimestamp } from "./format.js";
import { haversine } from "./geo.js";

const SIMULATED_START = { lat: 43.25, lon: -4.85 };
const SIMULATION_STEP = 1200;
const GEOLOCATION_FALLBACK = 7000;

const listeners = new Set();
let current = null;

function snapshot() {
  if (!current) {
    return {
      active: false,
      tripId: null,
      km: 0,
      startedAt: null,
      mode: null,
      status: "idle",
    };
  }

  return {
    active: true,
    tripId: current.tripId,
    km: current.km,
    startedAt: current.startedAt,
    mode: current.mode,
    status: current.status,
  };
}

function emit() {
  const state = snapshot();

  listeners.forEach((listener) => {
    try {
      listener(state);
    } catch (error) {
      console.error("No se pudo actualizar el estado del GPS", error);
    }
  });
}

function clearFallback() {
  if (!current?.fallbackTimer) return;
  window.clearTimeout(current.fallbackTimer);
  current.fallbackTimer = null;
}

function stopGeolocation() {
  if (!current) return;

  if (current.watchId !== null) {
    try {
      navigator.geolocation.clearWatch(current.watchId);
    } catch {
      // El navegador ya puede haber cerrado el seguimiento.
    }
    current.watchId = null;
  }

  clearFallback();
}

function releaseTracking() {
  if (!current) return;

  if (current.simulationTimer) {
    window.clearInterval(current.simulationTimer);
    current.simulationTimer = null;
  }

  stopGeolocation();
}

function handlePosition(position) {
  if (!current) return;

  const coords = position.coords;
  if (!coords) return;

  clearFallback();

  const point = { lat: coords.latitude, lon: coords.longitude };

  if (current.lastPoint) {
    const distance = haversine(current.lastPoint, point);

    if (distance < 0.005) return;

    if (distance > 5) {
      current.lastPoint = point;
      return;
    }

    if (coords.accuracy && coords.accuracy > 300) return;

    current.km += distance;
  }

  current.lastPoint = point;
  current.mode = "gps";
  current.status = "active";
  emit();
}

function startSimulation() {
  if (!current || current.simulationTimer) return;

  stopGeolocation();

  current.mode = "simulated";
  current.status = "active";
  current.lastPoint = { ...SIMULATED_START };
  emit();

  current.simulationTimer = window.setInterval(() => {
    if (!current?.lastPoint) return;

    const next = {
      lat: current.lastPoint.lat + 0.00055,
      lon: current.lastPoint.lon + 0.00065,
    };

    current.km += haversine(current.lastPoint, next);
    current.lastPoint = next;
    emit();
  }, SIMULATION_STEP);
}

function handleGeolocationError() {
  if (!current) return;
  if (current.status === "active") return;
  startSimulation();
}

function connectGeolocation() {
  const geolocation = typeof navigator !== "undefined" ? navigator.geolocation : null;

  if (!geolocation || typeof geolocation.watchPosition !== "function") {
    startSimulation();
    return;
  }

  current.fallbackTimer = window.setTimeout(() => {
    if (!current || current.lastPoint) return;
    startSimulation();
  }, GEOLOCATION_FALLBACK);

  try {
    current.watchId = geolocation.watchPosition(handlePosition, handleGeolocationError, {
      enableHighAccuracy: true,
      maximumAge: 4000,
      timeout: 9000,
    });
  } catch {
    startSimulation();
  }
}

export function getState() {
  return snapshot();
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(snapshot());

  return () => listeners.delete(listener);
}

export function startRoute(tripId) {
  if (current) {
    return { started: current.tripId === tripId, state: snapshot() };
  }

  current = {
    tripId,
    startedAt: localTimestamp(),
    km: 0,
    lastPoint: null,
    mode: "gps",
    status: "connecting",
    watchId: null,
    fallbackTimer: null,
    simulationTimer: null,
  };

  emit();
  connectGeolocation();
  return { started: true, state: snapshot() };
}

export function stopRoute() {
  if (!current) return null;

  const completed = {
    inicio: current.startedAt,
    fin: localTimestamp(),
    km: Number(current.km.toFixed(2)),
  };

  releaseTracking();
  current = null;
  emit();
  return completed;
}

export function discardRoute() {
  if (!current) return null;

  const discarded = {
    tripId: current.tripId,
    km: Number(current.km.toFixed(2)),
  };

  releaseTracking();
  current = null;
  emit();
  return discarded;
}
