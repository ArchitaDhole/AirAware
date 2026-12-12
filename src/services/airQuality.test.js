import test from "node:test";
import assert from "node:assert/strict";
import {
  formatHourLabel,
  getAQICategory,
  getBestOutdoorWindow,
  getCurrentAirQualitySummary,
  getDominantPollutant,
  getPollutantStatus,
  getUpcomingAlerts,
  getUpcomingHourlyPoints
} from "./airQuality.js";

test("getAQICategory handles null/undefined and standard US AQI brackets", () => {
  assert.equal(getAQICategory(null).label, "Unavailable");
  assert.equal(getAQICategory(undefined).label, "Unavailable");
  assert.equal(getAQICategory(35).label, "Good");
  assert.equal(getAQICategory(75).label, "Moderate");
  assert.equal(getAQICategory(125).label, "Unhealthy for Sensitive Groups");
  assert.equal(getAQICategory(175).label, "Unhealthy");
  assert.equal(getAQICategory(250).label, "Very Unhealthy");
  assert.equal(getAQICategory(350).label, "Hazardous");
});

test("getPollutantStatus handles null and threshold levels accurately", () => {
  assert.equal(getPollutantStatus(null, "pm2_5").label, "Unavailable");
  assert.equal(getPollutantStatus(8.2, "pm2_5").label, "Low");
  assert.equal(getPollutantStatus(24.0, "pm2_5").label, "Moderate");
  assert.equal(getPollutantStatus(48.0, "pm2_5").label, "High");
  assert.equal(getPollutantStatus(80.0, "pm2_5").label, "Very High");
});

test("getDominantPollutant selects pollutant with highest threshold ratio", () => {
  const dominant = getDominantPollutant({
    pm2_5: 42,
    pm10: 50,
    nitrogen_dioxide: 20,
    ozone: 30,
    carbon_monoxide: 400,
    sulphur_dioxide: 5
  });

  assert.equal(dominant.key, "pm2_5");
  assert.equal(dominant.status.label, "High");
  assert.equal(getDominantPollutant(null), null);
});

test("formatHourLabel formats Open-Meteo city-local ISO strings", () => {
  assert.equal(formatHourLabel("2026-12-12T00:00"), "12:00 AM");
  assert.equal(formatHourLabel("2026-12-12T15:00"), "03:00 PM");
  assert.equal(formatHourLabel(null), "--");
});

test("upcoming points, best window, and alerts compute accurately from forecast", () => {
  const hourly = {
    time: [
      "2026-12-12T12:00",
      "2026-12-12T13:00",
      "2026-12-12T14:00",
      "2026-12-12T15:00",
      "2026-12-12T16:00"
    ],
    us_aqi: [120, 40, 45, 50, 115],
    pm2_5: [35, 10, 12, 14, 32],
    pm10: [60, 20, 22, 25, 55]
  };

  const upcoming = getUpcomingHourlyPoints(hourly, "2026-12-12T13:00", 24);
  assert.equal(upcoming.length, 4);
  assert.equal(upcoming[0].label, "01:00 PM");

  const window = getBestOutdoorWindow(upcoming);
  assert.equal(window.startLabel, "01:00 PM");
  assert.equal(window.endLabel, "03:00 PM");
  assert.equal(window.avgAqi, 45);

  const alerts = getUpcomingAlerts(upcoming);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].aqi, 115);
});

test("getCurrentAirQualitySummary returns current metrics and handles HTTP errors", async () => {
  const originalFetch = globalThis.fetch;

  try {
    let requestedUrl = "";
    globalThis.fetch = async (url) => {
      requestedUrl = String(url);
      return {
        ok: true,
        json: async () => ({
          current: { us_aqi: 68, pm2_5: 18.4, pm10: 34.2 }
        })
      };
    };

    const summary = await getCurrentAirQualitySummary(18.52, 73.85);
    assert.match(requestedUrl, /current=us_aqi%2Cpm2_5%2Cpm10/);
    assert.deepEqual(summary, { us_aqi: 68, pm2_5: 18.4, pm10: 34.2 });

    globalThis.fetch = async () => ({ ok: false, status: 503 });
    await assert.rejects(
      () => getCurrentAirQualitySummary(18.52, 73.85),
      /Unable to fetch summary air-quality data/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
