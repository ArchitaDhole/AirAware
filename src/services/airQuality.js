
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

export async function getCityCoordinates(city) {
  const params = new URLSearchParams({
    name: city,
    count: "1",
    language: "en",
    format: "json"
  });

  const response = await fetch(`${GEO_URL}?${params}`);

  if (!response.ok) throw new Error("City search failed.");

  const data = await response.json();

  if (!data.results?.length) {
    throw new Error("City not found. Try another city.");
  }

  return data.results[0];
}

export async function getAirQuality(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      "us_aqi",
      "pm2_5",
      "pm10",
      "carbon_monoxide",
      "nitrogen_dioxide",
      "sulphur_dioxide",
      "ozone"
    ].join(","),
    hourly: [
      "us_aqi",
      "pm2_5",
      "pm10"
    ].join(","),
    forecast_days: "2",
    timezone: "auto"
  });

  const response = await fetch(`${AIR_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Unable to fetch air-quality data.");
  }

  return response.json();
}

export function getAQICategory(aqi) {
  if (aqi <= 50) return { label: "Good", color: "#43d3a3" };
  if (aqi <= 100) return { label: "Moderate", color: "#e6b85b" };
  if (aqi <= 150) return { label: "Unhealthy for Sensitive Groups", color: "#ed9855" };
  if (aqi <= 200) return { label: "Unhealthy", color: "#e45c5c" };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "#b47bd8" };

  return { label: "Hazardous", color: "#bd536a" };
}
