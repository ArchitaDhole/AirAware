import { useEffect, useMemo, useState } from "react";
import {
  Bike,
  Bus,
  Calendar,
  Footprints,
  Info,
  Leaf,
  Plus,
  Trash2
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  calculateWeeklyStats,
  estimateCo2SavedKg,
  getActivityMeta,
  readSustainabilityLogs,
  saveSustainabilityLogs,
  toLocalDateKey
} from "../services/sustainability";

const activityIcons = {
  cycling: Bike,
  walking: Footprints,
  public_transport: Bus
};

function SustainabilityTracker() {
  const [logs, setLogs] = useState(readSustainabilityLogs);
  const [activityType, setActivityType] = useState("cycling");
  const [distance, setDistance] = useState("");
  const [date, setDate] = useState(() => toLocalDateKey());
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    saveSustainabilityLogs(logs);
  }, [logs]);

  const weeklyStats = useMemo(() => calculateWeeklyStats(logs), [logs]);

  const maxDailyKm = useMemo(
    () =>
      Math.max(
        ...weeklyStats.dailyBreakdown.map((d) => d.distanceKm),
        5
      ),
    [weeklyStats]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const numericDistance = Number(distance);

    if (!Number.isFinite(numericDistance) || numericDistance <= 0) {
      setFormError("Please enter a valid distance greater than 0 km.");
      return;
    }

    if (numericDistance > 500) {
      setFormError("Please enter a single-trip distance of 500 km or less.");
      return;
    }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: activityType,
      distanceKm: Number(numericDistance.toFixed(1)),
      date: date || toLocalDateKey(),
      note: note.trim()
    };

    setLogs((prev) => [entry, ...prev]);
    setDistance("");
    setNote("");
    setFormError("");
  };

  const removeEntry = (id) => {
    setLogs((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAllLogs = () => {
    setLogs([]);
  };

  return (
    <>
      <section className="welcome">
        <div>
          <span className="welcome-label">PERSONAL CLIMATE ACTION</span>
          <h1>Sustainability Tracker</h1>
          <p>
            Log low-emission trips such as cycling, walking, and public
            transport to track your weekly sustainable mobility habits.
          </p>
        </div>

        <div className="welcome-icon" aria-hidden="true">
          <Leaf size={75} />
        </div>
      </section>

      <div className="estimate-notice" role="note">
        <Info size={18} aria-hidden="true" />
        <div>
          <strong>User-Entered Estimates vs. Measured Environmental Data:</strong>{" "}
          Activities and CO₂ savings shown here are self-reported entries stored
          locally in your browser using standard emission-factor assumptions
          (cycling/walking: ~0.17 kg CO₂e/km; public transit: ~0.09 kg CO₂e/km
          vs. a solo petrol car). They are separate from live Open-Meteo AQI and
          weather telemetry.
        </div>
      </div>

      <section className="stats-grid" aria-label="Weekly sustainability summary">
        <div className="stat-card">
          <div className="card-heading">
            <span>WEEKLY ECO-TRIPS (7 DAYS)</span>
            <Calendar size={20} aria-hidden="true" />
          </div>
          <div className="weather-value">{weeklyStats.totalTrips}</div>
          <p>Self-logged low-emission journeys</p>
          <span className="stat-note">Stored locally in this browser</span>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>GREEN DISTANCE THIS WEEK</span>
            <Bike size={20} aria-hidden="true" />
          </div>
          <div className="weather-value">
            {weeklyStats.totalDistanceKm.toFixed(1)}
            <small> km</small>
          </div>
          <p>Combined cycling, walking &amp; transit</p>
          <span className="stat-note">User-entered distance total</span>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>EST. CO₂ AVOIDED (7 DAYS)</span>
            <Leaf size={20} aria-hidden="true" />
          </div>
          <div className="weather-value" style={{ color: "#43d3a3" }}>
            {weeklyStats.estimatedCo2Kg.toFixed(2)}
            <small> kg</small>
          </div>
          <p>Estimated tailpipe emissions avoided</p>
          <span className="stat-note">
            Based on reference car displacement factors
          </span>
        </div>
      </section>

      <div className="tracker-layout section">
        <section className="tracker-card" aria-label="Record eco-friendly activity">
          <div className="section-heading">
            <div>
              <span className="section-label">LOG ACTIVITY</span>
              <h2>Record a sustainable trip</h2>
            </div>
          </div>

          <form className="tracker-form" onSubmit={handleSubmit}>
            <div className="activity-selector" role="radiogroup" aria-label="Activity type">
              {ACTIVITY_TYPES.map((type) => {
                const Icon = activityIcons[type.id] || Leaf;
                const isSelected = activityType === type.id;

                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`activity-option ${isSelected ? "active" : ""}`}
                    onClick={() => setActivityType(type.id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <div>
                      <strong>{type.label}</strong>
                      <span>~{type.co2SavedPerKm} kg CO₂/km est.</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="tracker-inputs">
              <label className="tracker-field">
                <span>Distance (km)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="500"
                  placeholder="e.g. 4.5"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  required
                />
              </label>

              <label className="tracker-field">
                <span>Date</span>
                <input
                  type="date"
                  value={date}
                  max={toLocalDateKey()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
            </div>

            <label className="tracker-field">
              <span>Optional Note</span>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g. Morning commute to campus"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            {formError && (
              <div className="error-message" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <button type="submit" className="tracker-submit">
              <Plus size={16} aria-hidden="true" />
              Add Activity Log
            </button>
          </form>
        </section>

        <section className="tracker-card" aria-label="Weekly breakdown">
          <div className="section-heading">
            <div>
              <span className="section-label">LAST 7 DAYS</span>
              <h2>Weekly activity breakdown</h2>
            </div>
          </div>

          <div className="week-bars" aria-label="Daily green distance chart">
            {weeklyStats.dailyBreakdown.map((day) => {
              const heightPct =
                day.distanceKm > 0
                  ? Math.max((day.distanceKm / maxDailyKm) * 100, 10)
                  : 4;

              return (
                <div className="week-bar-col" key={day.dateKey}>
                  <span className="week-bar-val">
                    {day.distanceKm > 0 ? `${day.distanceKm}` : "0"}
                  </span>
                  <div className="week-bar-track">
                    <div
                      className={`week-bar-fill ${day.distanceKm > 0 ? "filled" : ""}`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.shortLabel} (${day.dateKey}): ${day.distanceKm} km`}
                    />
                  </div>
                  <span className="week-bar-day">{day.shortLabel}</span>
                </div>
              );
            })}
          </div>

          <div className="mode-breakdown">
            {ACTIVITY_TYPES.map((type) => {
              const Icon = activityIcons[type.id] || Leaf;
              const stats = weeklyStats.byType[type.id];

              return (
                <div className="mode-row" key={type.id}>
                  <div className="mode-info">
                    <Icon size={16} aria-hidden="true" />
                    <span>{type.label}</span>
                  </div>
                  <div className="mode-metrics">
                    <strong>{stats.distanceKm.toFixed(1)} km</strong>
                    <span>
                      {stats.trips} trip{stats.trips === 1 ? "" : "s"} · ~
                      {stats.co2Kg.toFixed(2)} kg CO₂ est.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="section" aria-label="Recorded activity history">
        <div className="section-heading">
          <div>
            <span className="section-label">LOCAL ACTIVITY LOG</span>
            <h2>Recorded eco-trips ({logs.length})</h2>
          </div>

          {logs.length > 0 && (
            <button
              type="button"
              className="refresh"
              onClick={clearAllLogs}
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear All
            </button>
          )}
        </div>

        {logs.length > 0 ? (
          <div className="log-list">
            {logs.map((entry) => {
              const meta = getActivityMeta(entry.type);
              const Icon = activityIcons[entry.type] || Leaf;
              const estCo2 = estimateCo2SavedKg(entry.type, entry.distanceKm);

              return (
                <div className="log-item" key={entry.id}>
                  <div className="log-left">
                    <div className="pollutant-icon" aria-hidden="true">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="log-title">
                        <strong>{meta.label}</strong>
                        <span className="log-distance">{entry.distanceKm} km</span>
                        <span className="estimate-badge">User Estimate</span>
                      </div>
                      <div className="log-meta">
                        <span>{entry.date}</span>
                        <span>· ~{estCo2.toFixed(2)} kg CO₂ avoided (est.)</span>
                        {entry.note && <span>· {entry.note}</span>}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="table-remove-btn"
                    onClick={() => removeEntry(entry.id)}
                    aria-label={`Delete ${meta.label} log from ${entry.date}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="about-note">
            <h3>No eco-friendly activities logged yet</h3>
            <p>
              Use the form above to record your cycling, walking, or public
              transport trips and build your 7-day sustainability summary.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

export default SustainabilityTracker;
