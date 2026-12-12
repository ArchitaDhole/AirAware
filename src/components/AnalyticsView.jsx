import { useState } from "react";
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
import { ArrowLeftRight, BarChart3, Droplets, Gauge, Wind } from "lucide-react";
import {
  getAQICategory,
  getAirQuality,
  getCityCoordinates
} from "../services/airQuality";

function AnalyticsView({
  city,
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
  const [compareResult, setCompareResult] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState("");

  const runComparison = async (target) => {
    setCompareLoading(true);
    setCompareError("");

    try {
      const coords =
        typeof target === "string"
          ? await getCityCoordinates(target)
          : target;
      const data = await getAirQuality(coords.latitude, coords.longitude);
      setCompareResult({
        name: coords.name,
        country: coords.country,
        aqi: data?.current?.us_aqi,
        pm25: data?.current?.pm2_5,
        pm10: data?.current?.pm10,
        category: getAQICategory(data?.current?.us_aqi)
      });
    } catch (err) {
      setCompareError(err.message || "Unable to compare city.");
    } finally {
      setCompareLoading(false);
    }
  };

  const handleCompareSubmit = (event) => {
    event.preventDefault();
    if (!compareInput.trim()) return;
    runComparison(compareInput.trim());
  };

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
            against WHO guidelines, and city-to-city comparisons for {city}.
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

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="section-label">REGIONAL BENCHMARKING</span>
            <h2>Compare with another city</h2>
          </div>
        </div>

        <div className="compare-panel">
          <div className="compare-controls">
            <form className="search-box" onSubmit={handleCompareSubmit}>
              <ArrowLeftRight size={17} aria-hidden="true" />
              <input
                value={compareInput}
                onChange={(e) => setCompareInput(e.target.value)}
                placeholder="Compare city (e.g. Delhi, Tokyo)..."
                aria-label="Compare city name"
              />
              <button type="submit" disabled={compareLoading}>
                {compareLoading ? "..." : "Compare"}
              </button>
            </form>

            {savedLocations.length > 0 && (
              <div className="compare-quick">
                {savedLocations
                  .filter((s) => s.name.toLowerCase() !== city.toLowerCase())
                  .slice(0, 4)
                  .map((saved) => (
                    <button
                      key={`${saved.name}-${saved.latitude}`}
                      type="button"
                      className="refresh"
                      onClick={() => runComparison(saved)}
                      disabled={compareLoading}
                    >
                      vs {saved.name}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {compareError && <div className="error-message">{compareError}</div>}

          {compareResult ? (
            <div className="compare-grid">
              <div className="compare-card">
                <span className="section-label">ACTIVE CITY</span>
                <h3>{city}</h3>
                <div
                  className="compare-aqi"
                  style={{ color: category?.color || "#43d3a3" }}
                >
                  {aqi ?? "--"} <small>{category?.label || "Unavailable"}</small>
                </div>
                <div className="compare-metrics">
                  <span>
                    PM2.5:{" "}
                    <strong>
                      {current?.pm2_5 !== undefined && current?.pm2_5 !== null
                        ? `${current.pm2_5.toFixed(1)} μg/m³`
                        : "--"}
                    </strong>
                  </span>
                  <span>
                    PM10:{" "}
                    <strong>
                      {current?.pm10 !== undefined && current?.pm10 !== null
                        ? `${current.pm10.toFixed(1)} μg/m³`
                        : "--"}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="compare-card">
                <span className="section-label">BENCHMARK CITY</span>
                <h3>
                  {compareResult.name}
                  {compareResult.country ? `, ${compareResult.country}` : ""}
                </h3>
                <div
                  className="compare-aqi"
                  style={{ color: compareResult.category.color }}
                >
                  {compareResult.aqi ?? "--"}{" "}
                  <small>{compareResult.category.label}</small>
                </div>
                <div className="compare-metrics">
                  <span>
                    PM2.5:{" "}
                    <strong>
                      {compareResult.pm25 !== undefined && compareResult.pm25 !== null
                        ? `${compareResult.pm25.toFixed(1)} μg/m³`
                        : "--"}
                    </strong>
                  </span>
                  <span>
                    PM10:{" "}
                    <strong>
                      {compareResult.pm10 !== undefined && compareResult.pm10 !== null
                        ? `${compareResult.pm10.toFixed(1)} μg/m³`
                        : "--"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="compare-empty">
              Enter a city or select a saved location above to compare live US AQI
              and particulate matter side-by-side.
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
