import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDateTimeLabel,
  formatHourLabel,
  getAQICategory,
  getBestOutdoorWindow,
  getCurrentAirQualitySummary,
  getDominantPollutant,
  getPollutantStatus,
  getUpcomingAlerts,
  getUpcomingHourlyPoints,
  rankComparisonCities
} from "./airQuality.js";
import {
  getWeather,
  getWeatherDescription,
  getWeatherDispersionNote
} from "./weather.js";
import {
  calculateWeeklyStats,
  estimateCo2SavedKg,
  getRollingWeekDates,
  toLocalDateKey
} from "./sustainability.js";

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

test("formatDateTimeLabel and rankComparisonCities handle timestamps and unavailable AQI", () => {
  assert.equal(formatDateTimeLabel("2026-12-12T15:30"), "12 Dec, 03:30 PM");
  assert.equal(formatDateTimeLabel(null), "Timestamp unavailable");

  const ranked = rankComparisonCities([
    { id: "b", name: "Delhi", aqi: 180 },
    { id: "c", name: "Unknownville", aqi: null },
    { id: "a", name: "Pune", aqi: 64 }
  ]);

  assert.equal(ranked[0].name, "Pune");
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].name, "Delhi");
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].name, "Unknownville");
  assert.equal(ranked[2].rank, null);
});

test("weather service fetches current conditions and generates grounded dispersion notes", async () => {
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = async (url) => {
      assert.match(
        String(url),
        /temperature_2m%2Crelative_humidity_2m%2Cwind_speed_10m%2Cweather_code/
      );
      return {
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 26.4,
            relative_humidity_2m: 58,
            wind_speed_10m: 5.2,
            weather_code: 0
          }
        })
      };
    };

    const weather = await getWeather(18.52, 73.85);
    assert.equal(weather.temperature_2m, 26.4);
    assert.equal(getWeatherDescription(weather.weather_code).label, "Clear sky");

    const note = getWeatherDispersionNote(weather);
    assert.match(note, /Light winds/);
    assert.match(note, /not direct emission sources/);
    assert.equal(getWeatherDescription(null).label, "Unavailable");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sustainability service computes weekly activity totals and estimated CO2 savings", () => {
  const refDate = new Date(2026, 11, 12); // Dec 12, 2026
  const week = getRollingWeekDates(refDate);
  assert.equal(week.length, 7);
  assert.equal(week[6].dateKey, "2026-12-12");

  assert.equal(estimateCo2SavedKg("cycling", 10), 1.7);
  assert.equal(estimateCo2SavedKg("public_transport", 10), 0.9);
  assert.equal(estimateCo2SavedKg("walking", -5), 0);

  const logs = [
    { id: "1", type: "cycling", distanceKm: 6, date: toLocalDateKey(refDate) },
    { id: "2", type: "walking", distanceKm: 2, date: "2026-12-10" },
    { id: "3", type: "public_transport", distanceKm: 10, date: "2026-12-08" },
    { id: "4", type: "cycling", distanceKm: 20, date: "2026-11-01" } // outside 7-day window
  ];

  const stats = calculateWeeklyStats(logs, refDate);
  assert.equal(stats.totalTrips, 3);
  assert.equal(stats.totalDistanceKm, 18);
  assert.equal(stats.estimatedCo2Kg, 2.26);
  assert.equal(stats.byType.cycling.distanceKm, 6);
  assert.equal(stats.byType.walking.distanceKm, 2);
  assert.equal(stats.byType.public_transport.distanceKm, 10);
});
