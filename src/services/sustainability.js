export const SUSTAINABILITY_STORAGE_KEY = "airaware.sustainabilityLogs.v1";

/**
 * Transparent passenger-car displacement estimates (kg CO2e saved per km)
 * relative to an average single-occupancy petrol car (~0.17 kg CO2/km).
 * These are user-entered estimates, not measured environmental telemetry.
 */
export const ACTIVITY_TYPES = [
  {
    id: "cycling",
    label: "Cycling",
    co2SavedPerKm: 0.17,
    description: "Zero-tailpipe commute or errand replacing a motorized trip."
  },
  {
    id: "walking",
    label: "Walking",
    co2SavedPerKm: 0.17,
    description: "Zero-emission short trip on foot instead of driving."
  },
  {
    id: "public_transport",
    label: "Public Transport",
    co2SavedPerKm: 0.09,
    description: "Bus, metro, or rail trip displacing solo private vehicle travel."
  }
];

export function toLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getActivityMeta(typeId) {
  return ACTIVITY_TYPES.find((item) => item.id === typeId) || ACTIVITY_TYPES[0];
}

export function estimateCo2SavedKg(typeId, distanceKm) {
  const numeric = Number(distanceKm);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  const meta = getActivityMeta(typeId);
  return Number((numeric * meta.co2SavedPerKm).toFixed(2));
}

export function readSustainabilityLogs() {
  try {
    const raw = localStorage.getItem(SUSTAINABILITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSustainabilityLogs(logs) {
  try {
    localStorage.setItem(SUSTAINABILITY_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function getRollingWeekDates(referenceDate = new Date()) {
  const days = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset
    );
    days.push({
      dateKey: toLocalDateKey(d),
      shortLabel: d.toLocaleDateString("en-US", { weekday: "short" })
    });
  }
  return days;
}

export function calculateWeeklyStats(logs, referenceDate = new Date()) {
  const weekDays = getRollingWeekDates(referenceDate);
  const weekKeySet = new Set(weekDays.map((d) => d.dateKey));

  const byType = {
    cycling: { trips: 0, distanceKm: 0, co2Kg: 0 },
    walking: { trips: 0, distanceKm: 0, co2Kg: 0 },
    public_transport: { trips: 0, distanceKm: 0, co2Kg: 0 }
  };

  const dailyTotals = Object.fromEntries(
    weekDays.map((d) => [d.dateKey, { ...d, distanceKm: 0, trips: 0 }])
  );

  let totalTrips = 0;
  let totalDistanceKm = 0;
  let estimatedCo2Kg = 0;

  for (const entry of logs) {
    if (!entry || !weekKeySet.has(entry.date)) continue;
    const distance = Number(entry.distanceKm);
    if (!Number.isFinite(distance) || distance <= 0) continue;

    const co2 = estimateCo2SavedKg(entry.type, distance);
    totalTrips += 1;
    totalDistanceKm += distance;
    estimatedCo2Kg += co2;

    if (byType[entry.type]) {
      byType[entry.type].trips += 1;
      byType[entry.type].distanceKm = Number(
        (byType[entry.type].distanceKm + distance).toFixed(1)
      );
      byType[entry.type].co2Kg = Number(
        (byType[entry.type].co2Kg + co2).toFixed(2)
      );
    }

    if (dailyTotals[entry.date]) {
      dailyTotals[entry.date].trips += 1;
      dailyTotals[entry.date].distanceKm = Number(
        (dailyTotals[entry.date].distanceKm + distance).toFixed(1)
      );
    }
  }

  return {
    totalTrips,
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    estimatedCo2Kg: Number(estimatedCo2Kg.toFixed(2)),
    byType,
    dailyBreakdown: weekDays.map((d) => dailyTotals[d.dateKey])
  };
}
