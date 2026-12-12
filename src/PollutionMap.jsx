import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents
} from "react-leaflet";
import {
  AlertCircle,
  Bookmark,
  Crosshair,
  Droplets,
  MapPin,
  RefreshCw,
  Wind
} from "lucide-react";
import "leaflet/dist/leaflet.css";
import {
  AQI_CATEGORIES,
  getAQICategory,
  getCurrentAirQualitySummary,
  getPollutantStatus
} from "./services/airQuality";

const coordKey = (lat, lon) => `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`;

const isSameCoords = (a, b) =>
  Math.abs(a.latitude - b.latitude) <= 0.01 &&
  Math.abs(a.longitude - b.longitude) <= 0.01;

const formatReading = (val) =>
  val !== undefined && val !== null && !Number.isNaN(Number(val))
    ? Number(val).toFixed(1)
    : null;

function MapViewController({ latitude, longitude, recenterTrigger }) {
  const map = useMap();

  useEffect(() => {
    const targetZoom = recenterTrigger > 0 ? 11 : map.getZoom();
    map.setView([latitude, longitude], targetZoom, { animate: true });
  }, [latitude, longitude, recenterTrigger, map]);

  return null;
}

function MapClickHandler({ onSelectCoordinates }) {
  useMapEvents({
    click(event) {
      if (onSelectCoordinates) {
        onSelectCoordinates(event.latlng.lat, event.latlng.lng);
      }
    }
  });

  return null;
}

function PollutionMap({
  location,
  aqi,
  pm25,
  pm10,
  city,
  savedLocations = [],
  onSelectCoordinates,
  onSelectSavedLocation,
  onRefresh,
  loading = false,
  error = ""
}) {
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [savedReadings, setSavedReadings] = useState({});

  useEffect(() => {
    const activeLoc = location;
    const targets = savedLocations.filter((saved) => {
      if (activeLoc && isSameCoords(saved, activeLoc)) return false;
      return !savedReadings[coordKey(saved.latitude, saved.longitude)];
    });

    if (targets.length === 0) return;

    const controller = new AbortController();

    (async () => {
      const results = await Promise.allSettled(
        targets.map(async (saved) => {
          const current = await getCurrentAirQualitySummary(
            saved.latitude,
            saved.longitude,
            controller.signal
          );
          return {
            key: coordKey(saved.latitude, saved.longitude),
            current
          };
        })
      );

      if (controller.signal.aborted) return;

      setSavedReadings((prev) => {
        const next = { ...prev };
        results.forEach((res, idx) => {
          const key = coordKey(targets[idx].latitude, targets[idx].longitude);
          if (res.status === "fulfilled") {
            next[res.value.key] = {
              status: "ready",
              data: res.value.current
            };
          } else if (res.reason?.name !== "AbortError") {
            next[key] = { status: "error", data: null };
          }
        });
        return next;
      });
    })();

    return () => controller.abort();
  }, [savedLocations, location, savedReadings]);

  if (!location) return null;

  const activeCategory = getAQICategory(aqi);
  const pm25Formatted = formatReading(pm25);
  const pm10Formatted = formatReading(pm10);
  const pm25Status = getPollutantStatus(pm25, "pm2_5");
  const pm10Status = getPollutantStatus(pm10, "pm10");
  const isInitialLoading = loading && aqi === undefined && pm25 === undefined;

  const otherSavedCities = savedLocations.filter(
    (saved) => !isSameCoords(saved, location)
  );

  return (
    <div className="map-wrapper">
      <div className="map-toolbar">
        <span className="map-hint">
          Click anywhere on the map to inspect real-time Open-Meteo readings for
          those coordinates.
        </span>

        <div className="map-toolbar-actions">
          <span className="map-coords" aria-label="Selected coordinates">
            {location.latitude.toFixed(3)}°, {location.longitude.toFixed(3)}°
          </span>

          <button
            type="button"
            className="refresh map-action-btn"
            onClick={() => setRecenterTrigger((c) => c + 1)}
            title="Recenter map on selected location"
          >
            <Crosshair size={14} aria-hidden="true" />
            Recenter
          </button>

          {onRefresh && (
            <button
              type="button"
              className="refresh map-action-btn"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh air quality readings"
            >
              <RefreshCw
                size={14}
                className={loading ? "spin" : ""}
                aria-hidden="true"
              />
              {loading ? "Updating..." : "Refresh"}
            </button>
          )}
        </div>
      </div>

      <div className="map-layout">
        <div className="map-canvas-column">
          <div
            className="map-frame"
            aria-label={`Interactive pollution map centered on ${city}`}
          >
            {loading && (
              <div className="map-loading-badge" role="status" aria-live="polite">
                <RefreshCw size={13} className="spin" aria-hidden="true" />
                Updating location data...
              </div>
            )}

            <MapContainer
              center={[location.latitude, location.longitude]}
              zoom={11}
              style={{ height: "100%", width: "100%" }}
            >
              <MapViewController
                latitude={location.latitude}
                longitude={location.longitude}
                recenterTrigger={recenterTrigger}
              />
              <MapClickHandler onSelectCoordinates={onSelectCoordinates} />

              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {otherSavedCities.map((saved) => {
                const entry =
                  savedReadings[coordKey(saved.latitude, saved.longitude)];
                const savedAqi = entry?.data?.us_aqi;
                const savedPm25 = formatReading(entry?.data?.pm2_5);
                const savedPm10 = formatReading(entry?.data?.pm10);
                const savedCat = getAQICategory(savedAqi);
                const isPending = !entry;

                return (
                  <CircleMarker
                    key={`${saved.name}-${coordKey(saved.latitude, saved.longitude)}`}
                    center={[saved.latitude, saved.longitude]}
                    radius={13}
                    pathOptions={{
                      color: "#edf4f1",
                      weight: 2,
                      fillColor: savedCat.color,
                      fillOpacity: isPending ? 0.45 : 0.72
                    }}
                  >
                    <Popup>
                      <div className="map-popup">
                        <strong>{saved.name}</strong>
                        {(saved.admin1 || saved.country) && (
                          <div className="map-popup-sub">
                            {[saved.admin1, saved.country]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}
                        <div className="map-popup-metric">
                          US AQI:{" "}
                          <strong>
                            {isPending
                              ? "Loading..."
                              : savedAqi ?? "Unavailable"}
                          </strong>{" "}
                          {!isPending && `(${savedCat.label})`}
                        </div>
                        {!isPending && (savedPm25 || savedPm10) && (
                          <div className="map-popup-sub">
                            PM2.5: {savedPm25 ?? "--"} · PM10:{" "}
                            {savedPm10 ?? "--"} μg/m³
                          </div>
                        )}
                        {onSelectSavedLocation && (
                          <button
                            type="button"
                            className="map-popup-btn"
                            onClick={() => onSelectSavedLocation(saved)}
                          >
                            Inspect Location
                          </button>
                        )}
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

              <CircleMarker
                center={[location.latitude, location.longitude]}
                radius={22}
                pathOptions={{
                  color: activeCategory.color,
                  weight: 3,
                  fillColor: activeCategory.color,
                  fillOpacity: 0.58
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{city}</strong>
                    {(location.admin1 || location.country) && (
                      <div className="map-popup-sub">
                        {[location.admin1, location.country]
                          .filter(Boolean)
                          .join(", ")}
                      </div>
                    )}
                    <div className="map-popup-metric">
                      US AQI: <strong>{aqi ?? "Unavailable"}</strong> (
                      {activeCategory.label})
                    </div>
                    <div className="map-popup-sub">
                      PM2.5: {pm25Formatted ?? "--"} · PM10:{" "}
                      {pm10Formatted ?? "--"} μg/m³
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            </MapContainer>
          </div>
        </div>

        <aside
          className="map-info-panel"
          aria-label="Selected location air quality details"
          aria-busy={loading}
        >
          <div className="map-panel-header">
            <div className="map-panel-pin" aria-hidden="true">
              <MapPin size={18} />
            </div>
            <div className="map-panel-title">
              <span className="section-label">SELECTED LOCATION</span>
              <h3>{city}</h3>
              <p>
                {[location.admin1, location.country]
                  .filter(Boolean)
                  .join(", ") || "Open-Meteo Coordinate Sample"}
              </p>
            </div>
          </div>

          {error && (
            <div className="map-panel-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {isInitialLoading ? (
            <div className="skeleton-stack">
              <div className="skeleton skeleton-lg" />
              <div className="skeleton skeleton-sm" />
              <div className="skeleton skeleton-md" />
            </div>
          ) : (
            <>
              <div className="map-aqi-summary">
                <div className="map-aqi-row">
                  <div>
                    <span className="map-metric-label">US AQI</span>
                    <div
                      className="map-aqi-number"
                      style={{ color: activeCategory.color }}
                    >
                      {aqi ?? "--"}
                    </div>
                  </div>

                  <span
                    className="pollutant-status"
                    style={{
                      color: activeCategory.color,
                      background: activeCategory.bg
                    }}
                  >
                    {activeCategory.label}
                  </span>
                </div>

                <div
                  className="aqi-bar"
                  role="progressbar"
                  aria-valuenow={aqi ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={500}
                  aria-label="Selected location US AQI level"
                >
                  <div
                    className="aqi-bar-fill"
                    style={{
                      width: `${
                        aqi !== null && aqi !== undefined
                          ? Math.min(Math.max(aqi / 5, 4), 100)
                          : 0
                      }%`,
                      background: activeCategory.color
                    }}
                  />
                </div>

                <p className="map-aqi-advice">{activeCategory.advice}</p>
              </div>

              <div className="map-particulates">
                <div className="map-particulate-card">
                  <div className="map-particulate-top">
                    <span className="map-metric-label">
                      <Wind size={13} aria-hidden="true" /> PM2.5
                    </span>
                    <span
                      className="pollutant-status"
                      style={{
                        color: pm25Status.color,
                        background: pm25Status.bg
                      }}
                    >
                      {pm25Status.label}
                    </span>
                  </div>
                  <div className="map-particulate-value">
                    {pm25Formatted ?? "--"}
                    <small> μg/m³</small>
                  </div>
                  <span className="map-particulate-note">WHO 24h: 15 μg/m³</span>
                </div>

                <div className="map-particulate-card">
                  <div className="map-particulate-top">
                    <span className="map-metric-label">
                      <Droplets size={13} aria-hidden="true" /> PM10
                    </span>
                    <span
                      className="pollutant-status"
                      style={{
                        color: pm10Status.color,
                        background: pm10Status.bg
                      }}
                    >
                      {pm10Status.label}
                    </span>
                  </div>
                  <div className="map-particulate-value">
                    {pm10Formatted ?? "--"}
                    <small> μg/m³</small>
                  </div>
                  <span className="map-particulate-note">WHO 24h: 45 μg/m³</span>
                </div>
              </div>
            </>
          )}

          {savedLocations.length > 0 && (
            <div className="map-saved-list">
              <div className="map-saved-header">
                <Bookmark size={13} aria-hidden="true" />
                <span>SAVED CITIES ON MAP ({savedLocations.length})</span>
              </div>

              <div className="map-saved-items">
                {savedLocations.map((saved) => {
                  const isActive = isSameCoords(saved, location);
                  const entry = isActive
                    ? { status: "ready", data: { us_aqi: aqi } }
                    : savedReadings[coordKey(saved.latitude, saved.longitude)];
                  const savedAqi = entry?.data?.us_aqi;
                  const savedCat = getAQICategory(savedAqi);
                  const badgeText = isActive
                    ? aqi ?? "--"
                    : !entry
                      ? "..."
                      : savedAqi ?? "N/A";

                  return (
                    <button
                      type="button"
                      key={`${saved.name}-${coordKey(saved.latitude, saved.longitude)}`}
                      className={`map-saved-item ${isActive ? "active" : ""}`}
                      onClick={() => onSelectSavedLocation?.(saved)}
                    >
                      <span className="map-saved-name">{saved.name}</span>
                      <span
                        className="map-saved-aqi"
                        style={{
                          color: savedCat.color,
                          background: savedCat.bg
                        }}
                      >
                        {badgeText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>

      <div className="map-scale" aria-label="AQI Color Legend">
        {AQI_CATEGORIES.map((cat) => (
          <div className="map-scale-item" key={cat.level}>
            <span
              className="map-scale-dot"
              style={{ background: cat.color }}
              aria-hidden="true"
            />
            <span>
              <strong>{cat.label}</strong> ({cat.range})
            </span>
          </div>
        ))}
        <div className="map-scale-item">
          <span
            className="map-scale-dot"
            style={{ background: "#8293a5" }}
            aria-hidden="true"
          />
          <span>
            <strong>Unavailable</strong> (No data)
          </span>
        </div>
      </div>
    </div>
  );
}

export default PollutionMap;
