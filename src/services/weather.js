const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const WMO_WEATHER_LABELS = {
  0: { label: "Clear sky", kind: "clear" },
  1: { label: "Mainly clear", kind: "clear" },
  2: { label: "Partly cloudy", kind: "cloudy" },
  3: { label: "Overcast", kind: "cloudy" },
  45: { label: "Fog", kind: "fog" },
  48: { label: "Rime fog", kind: "fog" },
  51: { label: "Light drizzle", kind: "rain" },
  53: { label: "Moderate drizzle", kind: "rain" },
  55: { label: "Dense drizzle", kind: "rain" },
  56: { label: "Freezing drizzle", kind: "rain" },
  57: { label: "Heavy freezing drizzle", kind: "rain" },
  61: { label: "Slight rain", kind: "rain" },
  63: { label: "Moderate rain", kind: "rain" },
  65: { label: "Heavy rain", kind: "rain" },
  66: { label: "Freezing rain", kind: "rain" },
  67: { label: "Heavy freezing rain", kind: "rain" },
  71: { label: "Slight snow", kind: "snow" },
  73: { label: "Moderate snow", kind: "snow" },
  75: { label: "Heavy snow", kind: "snow" },
  77: { label: "Snow grains", kind: "snow" },
  80: { label: "Slight rain showers", kind: "rain" },
  81: { label: "Moderate rain showers", kind: "rain" },
  82: { label: "Violent rain showers", kind: "rain" },
  85: { label: "Slight snow showers", kind: "snow" },
  86: { label: "Heavy snow showers", kind: "snow" },
  95: { label: "Thunderstorm", kind: "storm" },
  96: { label: "Thunderstorm with hail", kind: "storm" },
  99: { label: "Severe thunderstorm with hail", kind: "storm" }
};

export async function getWeather(latitude, longitude, signal) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "wind_speed_10m",
      "weather_code"
    ].join(","),
    timezone: "auto"
  });

  const response = await fetch(`${WEATHER_URL}?${params}`, { signal });

  if (!response.ok) {
    throw new Error("Unable to fetch current weather conditions.");
  }

  const data = await response.json();
  return data?.current || null;
}

export function getWeatherDescription(code) {
  if (code === null || code === undefined || Number.isNaN(Number(code))) {
    return { label: "Unavailable", kind: "unknown" };
  }

  return (
    WMO_WEATHER_LABELS[Number(code)] || {
      label: `Weather code ${code}`,
      kind: "cloudy"
    }
  );
}

export function getWeatherDispersionNote(weather) {
  if (!weather) {
    return "Weather telemetry is currently unavailable. Meteorological factors like wind, rain, and temperature can influence how pollutants disperse, though local emission levels remain the primary driver.";
  }

  const notes = [];
  const wind = weather.wind_speed_10m;
  const humidity = weather.relative_humidity_2m;
  const temp = weather.temperature_2m;
  const { kind } = getWeatherDescription(weather.weather_code);

  if (typeof wind === "number") {
    if (wind < 8) {
      notes.push(
        "Light winds may reduce horizontal dispersion, allowing local emissions to linger near ground level."
      );
    } else if (wind >= 20) {
      notes.push(
        "Brisk winds often help disperse local pollutants, though dry surfaces can still lift coarse dust (PM10)."
      );
    } else {
      notes.push(
        "Moderate wind speeds typically assist gradual mixing and dilution of surface-level air pollutants."
      );
    }
  }

  if (kind === "rain" || kind === "storm") {
    notes.push(
      "Precipitation can wash out larger airborne particles (wet deposition), though gaseous pollutants may persist."
    );
  } else if (kind === "fog" || (typeof humidity === "number" && humidity >= 80)) {
    notes.push(
      "High humidity or mist can coincide with stagnant air layers that make particulate haze more visible."
    );
  } else if (typeof temp === "number" && temp >= 28 && kind === "clear") {
    notes.push(
      "Warm, sunny weather can accelerate ground-level ozone (O₃) formation when precursor gases are present."
    );
  }

  notes.push(
    "Note: Weather conditions influence dispersion and atmospheric chemistry, not direct emission sources."
  );

  return notes.join(" ");
}
