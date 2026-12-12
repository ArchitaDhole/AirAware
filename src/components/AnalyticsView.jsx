import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from "recharts";
import {
  BarChart3,
  Droplets,
  Gauge,
  Plus,
  RefreshCw,
  Trophy,
  Wind,
  X
} from "lucide-react";
import {
  formatDateTimeLabel,
  getAQICategory,
  getCityCoordinates,
  getCurrentAirQualitySummary,
  rankComparisonCities
} from "../services/airQuality";

const coordKey = (lat, lon) =>
  lat !== undefined && lon !== undefined
    ? `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`
    : "";

const formatValue = (value, unit = "") =>
  value !== undefined && value !== null && !Number.isNaN(Number(value))
    ? `${Number(value).toFixed(1)}${unit}`
    : "Unavailable";

function AnalyticsView({
  city,
  location,
  aqi,
  category,
  current,
  upcomingData,
  savedLocations,
  searchSlot,
  errorSlot
}) {
  const [particulateMetric, setParticulateMetric] = useState("pm25");
  const [compareInput, setCompareInput] = useState("");
  const [addedCities, setAddedCities] = useState([]);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState("");

  const addComparisonCity = async (target) => {
    setCompareLoading(true);
    setCompareError("");

    try {
      const coords =
        typeof target === "string"
          ? await getCityCoordinates(target)
          : target;

      const targetKey = coordKey(coords.latitude, coords.longitude);
      const activeKey = location
        ? coordKey(location.latitude, location.longitude)
        : "";

      if (activeKey && targetKey === activeKey) {
        setCompareError(`${coords.name} is already the active city in the comparison.`);
        setCompareLoading(false);
        return;
      }

      const summary = await getCurrentAirQualitySummary(
        coords.latitude,
        coords.longitude
      );

      const nextEntry = {
        id: targetKey || coords.name.toLowerCase(),
        name: coords.name,
        country: coords.country || "",
        latitude: coords.latitude,
        longitude: coords.longitude,
        aqi: summary?.us_aqi ?? null,
        pm25: summary?.pm2_5 ?? null,
        pm10: summary?.pm10 ?? null,
        time: summary?.time || null,
        category: getAQICategory(summary?.us_aqi)
      };

      setAddedCities((prev) => {
        const filtered = prev.filter((item) => item.id !== nextEntry.id);
        return [...filtered, nextEntry];
      });
      setCompareInput("");
    } catch (err) {
      setCompareError(err.message || "Unable to load city comparison data.");
    } finally {
      setCompareLoading(false);
    }
  };

  const refreshComparedCities = async () => {
    if (addedCities.length === 0) return;
    setCompareLoading(true);
    setCompareError("");

    try {
      const results = await Promise.allSettled(
        addedCities.map(async (item) => {
          const summary = await getCurrentAirQualitySummary(
            item.latitude,
            item.longitude
          );
          return {
            ...item,
            aqi: summary?.us_aqi ?? null,
            pm25: summary?.pm2_5 ?? null,
            pm10: summary?.pm10 ?? null,
            time: summary?.time || null,
            category: getAQICategory(summary?.us_aqi)
          };
        })
      );

      setAddedCities((prev) =>
        prev.map((item, idx) =>
          results[idx].status === "fulfilled" ? results[idx].value : item
        )
      );
    } catch {
      setCompareError("Unable to refresh one or more compared cities.");
    } finally {
      setCompareLoading(false);
    }
  };

  const removeComparedCity = (id) => {
    setAddedCities((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCompareSubmit = (event) => {
    event.preventDefault();
    if (!compareInput.trim()) return;
    addComparisonCity(compareInput.trim());
  };

  const rankedCities = useMemo(() => {
    const activeEntry = {
      id: location
        ? coordKey(location.latitude, location.longitude)
        : `active-${city}`,
      name: city,
      country: location?.country || "",
      aqi: aqi ?? null,
      pm25: current?.pm2_5 ?? null,
      pm10: current?.pm10 ?? null,
      time: current?.time || null,
      category: category || getAQICategory(null),
      isActive: true
    };

    const dedupedAdded = addedCities.filter((item) => item.id !== activeEntry.id);
    return rankComparisonCities([activeEntry, ...dedupedAdded]);
  }, [city, location, aqi, current, category, addedCities]);

  const maxRankedAqi = useMemo(() => {
    const validValues = rankedCities
      .filter((item) => item.hasValidAqi)
      .map((item) => Number(item.aqi));
    return Math.max(...validValues, 100);
  }, [rankedCities]);

  const isPm25 = particulateMetric === "pm25";
  const whoLimit = isPm25 ? 15 : 45;
  const activeFieldLabel = isPm25 ? "PM2.5" : "PM10";

  return (
    <>
      {searchSlot}
      {errorSlot}

      <section className="welcome">
        <div>
          <span className="welcome-label">DATA &amp; TRENDS</span>
          <h1>Air Quality Analytics</h1>
          <p>
            Explore upcoming 24-hour AQI forecasts, particulate concentrations
            against WHO guidelines, and multi-city rankings for {city}.
          </p>
        </div>

        <div className="welcome-icon" aria-hidden="true">
          <BarChart3 size={75} />
        </div>
      </section>

      <section className="stats-grid analytics-stats">
        <div className="stat-card">
          <div className="card-heading">
            <span>CURRENT US AQI</span>
            <Gauge size={20} aria-hidden="true" />
          </div>
          <div
            className="weather-value"
            style={{ color: category?.color || "#edf4f1" }}
          >
            {aqi ?? "--"}
          </div>
          <p>{category?.label || "Unavailable"}</p>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>PM2.5 (WHO 24H: 15 μg/m³)</span>
            <Wind size={20} aria-hidden="true" />
          </div>
          <div className="weather-value">
            {current?.pm2_5 !== undefined && current?.pm2_5 !== null
              ? current.pm2_5.toFixed(1)
              : "--"}
            <small> μg/m³</small>
          </div>
          <p>Fine particulate matter</p>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>PM10 (WHO 24H: 45 μg/m³)</span>
            <Droplets size={20} aria-hidden="true" />
          </div>
          <div className="weather-value">
            {current?.pm10 !== undefined && current?.pm10 !== null
              ? current.pm10.toFixed(1)
              : "--"}
            <small> μg/m³</small>
          </div>
          <p>Coarse particulate matter</p>
        </div>
      </section>

      <section className="section chart-section">
        <div className="section-heading">
          <div>
            <span className="section-label">NEXT 24 HOURS</span>
            <h2>Hourly US AQI forecast</h2>
          </div>
        </div>

        <div className="chart">
          {upcomingData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={upcomingData}>
                <defs>
                  <linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#43d3a3" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#43d3a3" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="#263344" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#8293a5" tick={{ fontSize: 11 }} minTickGap={25} />
                <YAxis stroke="#8293a5" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#142131",
                    border: "1px solid #314557",
                    borderRadius: 9,
                    color: "#edf4f1"
                  }}
                  formatter={(value) => [value, "US AQI"]}
                />
                <ReferenceLine
                  y={100}
                  stroke="#e6b85b"
                  strokeDasharray="4 4"
                  label={{
                    value: "Moderate limit (100)",
                    position: "insideTopRight",
                    fill: "#e6b85b",
                    fontSize: 10
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#43d3a3"
                  strokeWidth={3}
                  fill="url(#analyticsGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="placeholder">Analytics data unavailable.</div>
          )}
        </div>
      </section>

      <section className="section chart-section">
        <div className="section-heading">
          <div>
            <span className="section-label">PARTICULATE MATTER VS. WHO GUIDELINE</span>
            <h2>{activeFieldLabel} 24-hour forecast</h2>
          </div>

          <div className="metric-toggle" role="group" aria-label="Select particulate metric">
            <button
              type="button"
              className={`toggle-btn ${isPm25 ? "active" : ""}`}
              onClick={() => setParticulateMetric("pm25")}
            >
              PM2.5
            </button>
            <button
              type="button"
              className={`toggle-btn ${!isPm25 ? "active" : ""}`}
              onClick={() => setParticulateMetric("pm10")}
            >
              PM10
            </button>
          </div>
        </div>

        <div className="chart">
          {upcomingData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={upcomingData}>
                <CartesianGrid stroke="#263344" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#8293a5" tick={{ fontSize: 11 }} minTickGap={25} />
                <YAxis stroke="#8293a5" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#142131",
                    border: "1px solid #314557",
                    borderRadius: 9,
                    color: "#edf4f1"
                  }}
                  formatter={(value) => [`${value} μg/m³`, activeFieldLabel]}
                />
                <ReferenceLine
                  y={whoLimit}
                  stroke="#ed9855"
                  strokeDasharray="4 4"
                  label={{
                    value: `WHO 24h (${whoLimit} μg/m³)`,
                    position: "insideTopRight",
                    fill: "#ed9855",
                    fontSize: 10
                  }}
                />
                <Bar
                  dataKey={particulateMetric}
                  fill={isPm25 ? "#43d3a3" : "#5bb8e6"}
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="placeholder">Forecast data unavailable.</div>
          )}
        </div>
      </section>

      <section className="section" aria-label="Multi-city pollution comparison">
        <div className="section-heading">
          <div>
            <span className="section-label">MULTI-CITY BENCHMARKING</span>
            <h2>City pollution comparison &amp; ranking</h2>
          </div>

          {addedCities.length > 0 && (
            <button
              type="button"
              className="refresh"
              onClick={refreshComparedCities}
              disabled={compareLoading}
            >
              <RefreshCw
                size={14}
                className={compareLoading ? "spin" : ""}
                aria-hidden="true"
              />
              Refresh Comparison
            </button>
          )}
        </div>

        <div className="compare-panel">
          <div className="compare-controls">
            <form className="search-box" onSubmit={handleCompareSubmit}>
              <Plus size={17} aria-hidden="true" />
              <input
                value={compareInput}
                onChange={(e) => setCompareInput(e.target.value)}
                placeholder="Add city to compare (e.g. Delhi, London)..."
                aria-label="Add city to comparison"
              />
              <button type="submit" disabled={compareLoading}>
                {compareLoading ? "..." : "Add City"}
              </button>
            </form>

            {savedLocations.length > 0 && (
              <div className="compare-quick">
                {savedLocations
                  .filter(
                    (s) =>
                      coordKey(s.latitude, s.longitude) !==
                        (location
                          ? coordKey(location.latitude, location.longitude)
                          : "") &&
                      !addedCities.some(
                        (c) => c.id === coordKey(s.latitude, s.longitude)
                      )
                  )
                  .slice(0, 4)
                  .map((saved) => (
                    <button
                      key={`${saved.name}-${saved.latitude}`}
                      type="button"
                      className="refresh"
                      onClick={() => addComparisonCity(saved)}
                      disabled={compareLoading}
                    >
                      + {saved.name}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {compareError && (
            <div className="error-message" role="alert">
              <span>{compareError}</span>
            </div>
          )}

          <div className="ranking-box">
            <div className="ranking-header">
              <Trophy size={15} aria-hidden="true" />
              <span>CLEANEST AIR RANKING (LOWEST US AQI FIRST)</span>
            </div>

            <div className="ranking-bars">
              {rankedCities.map((row) => {
                const widthPct = row.hasValidAqi
                  ? Math.max((Number(row.aqi) / maxRankedAqi) * 100, 6)
                  : 0;

                return (
                  <div className="ranking-row" key={row.id}>
                    <div className="ranking-label">
                      <span className="rank-num">
                        {row.rank ? `#${row.rank}` : "--"}
                      </span>
                      <span className="rank-city">
                        {row.name}
                        {row.isActive && (
                          <span className="active-city-tag">Active</span>
                        )}
                      </span>
                    </div>

                    <div className="ranking-track">
                      {row.hasValidAqi ? (
                        <div
                          className="ranking-fill"
                          style={{
                            width: `${widthPct}%`,
                            background: row.category.color
                          }}
                        />
                      ) : (
                        <span className="ranking-na">AQI unavailable</span>
                      )}
                    </div>

                    <span
                      className="ranking-score"
                      style={{ color: row.category.color }}
                    >
                      {row.hasValidAqi ? row.aqi : "--"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="table-scroll">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>City</th>
                  <th>US AQI</th>
                  <th>PM2.5</th>
                  <th>PM10</th>
                  <th>Data Timestamp</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rankedCities.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className="rank-pill">
                        {row.rank ? `#${row.rank}` : "--"}
                      </span>
                    </td>
                    <td>
                      <div className="table-city">
                        <strong>{row.name}</strong>
                        {row.isActive && (
                          <span className="active-city-tag">Active</span>
                        )}
                      </div>
                      {row.country && (
                        <span className="table-country">{row.country}</span>
                      )}
                    </td>
                    <td>
                      <span
                        className="pollutant-status"
                        style={{
                          color: row.category.color,
                          background: row.category.bg
                        }}
                      >
                        {row.hasValidAqi
                          ? `${row.aqi} · ${row.category.label}`
                          : "Unavailable"}
                      </span>
                    </td>
                    <td>{formatValue(row.pm25, " μg/m³")}</td>
                    <td>{formatValue(row.pm10, " μg/m³")}</td>
                    <td className="table-time">
                      {formatDateTimeLabel(row.time)}
                    </td>
                    <td>
                      {row.isActive ? (
                        <span className="table-muted">Primary</span>
                      ) : (
                        <button
                          type="button"
                          className="table-remove-btn"
                          onClick={() => removeComparedCity(row.id)}
                          aria-label={`Remove ${row.name} from comparison`}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {addedCities.length === 0 && (
            <p className="compare-empty">
              Add one or more cities above (or click a saved city) to rank AQI,
              PM2.5, PM10, and timestamps side-by-side.
            </p>
          )}
        </div>
      </section>

      <div className="about-note">
        <h3>About these charts</h3>
        <p>
          Visualizations use live hourly model estimates and forecasts from
          Open-Meteo, benchmarked against World Health Organization (WHO) 2021
          24-hour air quality guideline thresholds.
        </p>
      </div>
    </>
  );
}

export default AnalyticsView;
