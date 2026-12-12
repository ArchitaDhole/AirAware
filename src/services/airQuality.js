const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const REVERSE_GEO_URL = "https://nominatim.openstreetmap.org/reverse";

export const AQI_CATEGORIES = [
  {
    max: 50,
    range: "0–50",
    label: "Good",
    level: "good",
    color: "#43d3a3",
    bg: "rgba(67, 211, 163, 0.14)",
    advice: "Air quality is satisfactory. Outdoor activities and natural ventilation are ideal."
  },
  {
    max: 100,
    range: "51–100",
    label: "Moderate",
    level: "moderate",
    color: "#e6b85b",
    bg: "rgba(230, 184, 91, 0.15)",
    advice: "Air quality is acceptable. Unusually sensitive individuals should monitor symptoms."
  },
  {
    max: 150,
    range: "101–150",
    label: "Unhealthy for Sensitive Groups",
    level: "sensitive",
    color: "#ed9855",
    bg: "rgba(237, 152, 85, 0.16)",
    advice: "Sensitive groups (children, older adults, asthma/heart conditions) should reduce prolonged outdoor exertion."
  },
  {
    max: 200,
    range: "151–200",
    label: "Unhealthy",
    level: "unhealthy",
    color: "#e45c5c",
    bg: "rgba(228, 92, 92, 0.16)",
    advice: "Everyone may begin to experience health effects. Limit prolonged outdoor exertion."
  },
  {
    max: 300,
    range: "201–300",
    label: "Very Unhealthy",
    level: "very-unhealthy",
    color: "#b47bd8",
    bg: "rgba(180, 123, 216, 0.18)",
    advice: "Health alert: avoid strenuous outdoor activity and keep indoor air filtered."
  },
  {
    max: Infinity,
    range: "301+",
    label: "Hazardous",
    level: "hazardous",
    color: "#bd536a",
    bg: "rgba(189, 83, 106, 0.2)",
    advice: "Health warning of emergency conditions: stay indoors and follow official local advisories."
  }
];

export const POLLUTANT_CONFIG = [
  {
    key: "pm2_5",
    name: "PM2.5",
    fullName: "Fine Particulate Matter",
    unit: "μg/m³",
    whoGuideline: 15,
    whoPeriod: "24h WHO guideline",
    limits: [12, 35, 55],
    sourceHint: "Combustion, traffic exhaust, biomass burning, and secondary aerosols.",
    description: "Tiny inhalable particles (≤2.5 μm) that can penetrate deep into the lungs and bloodstream."
  },
  {
    key: "pm10",
    name: "PM10",
    fullName: "Coarse Particulate Matter",
    unit: "μg/m³",
    whoGuideline: 45,
    whoPeriod: "24h WHO guideline",
    limits: [54, 154, 254],
    sourceHint: "Road dust, construction activity, pollen, and windblown soil.",
    description: "Coarse airborne particles (≤10 μm) that can irritate eyes, nose, and airways."
  },
  {
    key: "nitrogen_dioxide",
    name: "NO₂",
    fullName: "Nitrogen Dioxide",
    unit: "μg/m³",
    whoGuideline: 25,
    whoPeriod: "24h WHO guideline",
    limits: [53, 100, 360],
    sourceHint: "Fossil-fuel vehicles, diesel engines, and thermal power generation.",
    description: "A reactive traffic and combustion gas that contributes to respiratory inflammation and smog."
  },
  {
    key: "ozone",
    name: "O₃",
    fullName: "Ground-level Ozone",
    unit: "μg/m³",
    whoGuideline: 100,
    whoPeriod: "8h WHO guideline",
    limits: [54, 70, 85],
    sourceHint: "Photochemical reaction between sunlight, NOₓ, and volatile organic compounds.",
    description: "A secondary pollutant that peaks on warm, sunny afternoons and irritates lung tissue."
  },
  {
    key: "carbon_monoxide",
    name: "CO",
    fullName: "Carbon Monoxide",
    unit: "μg/m³",
    whoGuideline: 4000,
    whoPeriod: "24h WHO guideline",
    limits: [4000, 8000, 12000],
    sourceHint: "Incomplete combustion in vehicles, generators, and indoor fuel stoves.",
    description: "A colorless, odorless gas that reduces oxygen delivery in the bloodstream at elevated levels."
  },
  {
    key: "sulphur_dioxide",
    name: "SO₂",
    fullName: "Sulphur Dioxide",
    unit: "μg/m³",
    whoGuideline: 40,
    whoPeriod: "24h WHO guideline",
    limits: [35, 75, 185],
    sourceHint: "Coal/oil combustion, industrial boilers, and metal smelting.",
    description: "A pungent industrial gas associated with acid rain and airway constriction."
  }
];

export async function searchCities(city, count = 6, signal) {
  const query = city?.trim();
  if (!query) return [];

  const params = new URLSearchParams({
    name: query,
    count: String(count),
    language: "en",
    format: "json"
  });

  const response = await fetch(`${GEO_URL}?${params}`, { signal });

  if (!response.ok) {
    throw new Error("City search failed. Please check your connection.");
  }

  const data = await response.json();
  return data.results || [];
}

export async function getCityCoordinates(city, signal) {
  const results = await searchCities(city, 1, signal);

  if (!results.length) {
    throw new Error("City not found. Try another city name.");
  }

  return results[0];
}

export async function reverseGeocodeLocation(latitude, longitude, signal) {
  const fallback = {
    latitude,
    longitude,
    name: "Selected Location",
    admin1: `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`,
    country: "Coordinates"
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    if (signal) {
      signal.addEventListener("abort", () => controller.abort(), { once: true });
    }

    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(latitude),
      lon: String(longitude),
      zoom: "10"
    });

    const response = await fetch(`${REVERSE_GEO_URL}?${params}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" }
    });

    clearTimeout(timeoutId);

    if (!response.ok) return fallback;

    const data = await response.json();
    const addr = data?.address || {};
    const name =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      addr.state_district ||
      data?.name;

    if (!name) return fallback;

    return {
      latitude,
      longitude,
      name,
      admin1: addr.state || addr.region || "",
      country: addr.country || "Location"
    };
  } catch {
    return fallback;
  }
}

export async function getAirQuality(latitude, longitude, signal) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      "us_aqi",
      "pm2_5",
      "pm10",
      "carbon_monoxide",
      "nitrogen_dioxide",
      "sulphur_dioxide",
      "ozone"
    ].join(","),
    hourly: ["us_aqi", "pm2_5", "pm10"].join(","),
    forecast_days: "2",
    timezone: "auto"
  });

  const response = await fetch(`${AIR_URL}?${params}`, { signal });

  if (!response.ok) {
    throw new Error("Unable to fetch air-quality data from Open-Meteo.");
  }

  return response.json();
}

export async function getCurrentAirQualitySummary(latitude, longitude, signal) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: ["us_aqi", "pm2_5", "pm10"].join(","),
    timezone: "auto"
  });

  const response = await fetch(`${AIR_URL}?${params}`, { signal });

  if (!response.ok) {
    throw new Error("Unable to fetch summary air-quality data.");
  }

  const data = await response.json();
  return data?.current || null;
}

export function getAQICategory(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return {
      label: "Unavailable",
      level: "unavailable",
      color: "#8293a5",
      bg: "rgba(130, 147, 165, 0.14)",
      advice: "Air quality index data is currently unavailable for this location."
    };
  }

  const numeric = Number(aqi);
  return AQI_CATEGORIES.find((cat) => numeric <= cat.max) || AQI_CATEGORIES[AQI_CATEGORIES.length - 1];
}

export function getPollutantStatus(value, key) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      label: "Unavailable",
      level: "unavailable",
      color: "#8293a5",
      bg: "rgba(130, 147, 165, 0.12)",
      ratio: 0
    };
  }

  const meta = POLLUTANT_CONFIG.find((p) => p.key === key);
  const thresholds = meta?.limits || [50, 100, 150];
  const ratio = Number(value) / thresholds[0];

  if (value <= thresholds[0]) {
    return {
      label: "Low",
      level: "low",
      color: "#43d3a3",
      bg: "rgba(67, 211, 163, 0.12)",
      ratio
    };
  }
  if (value <= thresholds[1]) {
    return {
      label: "Moderate",
      level: "moderate",
      color: "#e6b85b",
      bg: "rgba(230, 184, 91, 0.14)",
      ratio
    };
  }
  if (value <= thresholds[2]) {
    return {
      label: "High",
      level: "high",
      color: "#ed9855",
      bg: "rgba(237, 152, 85, 0.16)",
      ratio
    };
  }

  return {
    label: "Very High",
    level: "very-high",
    color: "#e45c5c",
    bg: "rgba(228, 92, 92, 0.16)",
    ratio
  };
}

export function getDominantPollutant(current) {
  if (!current) return null;

  let top = null;

  for (const meta of POLLUTANT_CONFIG) {
    const val = current[meta.key];
    if (val === null || val === undefined || Number.isNaN(Number(val))) continue;
    const status = getPollutantStatus(val, meta.key);
    if (!top || status.ratio > top.status.ratio) {
      top = {
        ...meta,
        value: val,
        status
      };
    }
  }

  return top;
}

export function formatHourLabel(isoTime) {
  if (!isoTime || !isoTime.includes("T")) return "--";
  const timePart = isoTime.split("T")[1];
  const [hourStr, minuteStr = "00"] = timePart.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return "--";
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${String(displayHour).padStart(2, "0")}:${minuteStr.slice(0, 2)} ${suffix}`;
}

export function formatDateTimeLabel(isoTime) {
  if (!isoTime || !isoTime.includes("T")) return "Timestamp unavailable";
  const [datePart] = isoTime.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return formatHourLabel(isoTime);

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const monthLabel = monthNames[month - 1] || "";
  return `${day} ${monthLabel}, ${formatHourLabel(isoTime)}`;
}

export function getUpcomingHourlyPoints(hourly, currentTime, limit = 24) {
  if (!hourly?.time || !hourly?.us_aqi) return [];

  const baseline = currentTime ? currentTime.slice(0, 13) : "";

  return hourly.time
    .map((time, index) => ({
      time,
      label: formatHourLabel(time),
      aqi: hourly.us_aqi?.[index],
      pm25: hourly.pm2_5?.[index],
      pm10: hourly.pm10?.[index]
    }))
    .filter((item) => {
      const isUpcoming = baseline ? item.time.slice(0, 13) >= baseline : true;
      return isUpcoming && item.aqi !== null && item.aqi !== undefined;
    })
    .slice(0, limit);
}

export function getBestOutdoorWindow(upcomingPoints) {
  if (!upcomingPoints || upcomingPoints.length < 3) return null;

  let best = null;

  for (let i = 0; i <= upcomingPoints.length - 3; i++) {
    const slice = upcomingPoints.slice(i, i + 3);
    const avgAqi = slice.reduce((sum, p) => sum + p.aqi, 0) / 3;

    if (!best || avgAqi < best.avgAqi) {
      best = {
        startLabel: slice[0].label,
        endLabel: slice[2].label,
        avgAqi: Math.round(avgAqi),
        category: getAQICategory(Math.round(avgAqi))
      };
    }
  }

  return best;
}

export function getUpcomingAlerts(upcomingPoints) {
  if (!upcomingPoints?.length) return [];

  return upcomingPoints
    .filter((point) => point.aqi > 100)
    .map((point) => ({
      time: point.time,
      label: point.label,
      aqi: point.aqi,
      category: getAQICategory(point.aqi)
    }));
}

export function rankComparisonCities(entries) {
  if (!Array.isArray(entries)) return [];

  const withRankableAqi = entries.map((entry) => ({
    ...entry,
    hasValidAqi:
      entry.aqi !== null &&
      entry.aqi !== undefined &&
      !Number.isNaN(Number(entry.aqi))
  }));

  withRankableAqi.sort((a, b) => {
    if (a.hasValidAqi && b.hasValidAqi) {
      return Number(a.aqi) - Number(b.aqi);
    }
    if (a.hasValidAqi) return -1;
    if (b.hasValidAqi) return 1;
    return String(a.name).localeCompare(String(b.name));
  });

  let rankCounter = 0;
  return withRankableAqi.map((entry) => {
    if (entry.hasValidAqi) {
      rankCounter += 1;
      return { ...entry, rank: rankCounter };
    }
    return { ...entry, rank: null };
  });
}
