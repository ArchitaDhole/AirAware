import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { AQI_CATEGORIES, getAQICategory } from "./services/airQuality";

function MapViewController({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    map.setView([latitude, longitude], map.getZoom(), { animate: true });
  }, [latitude, longitude, map]);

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
  city,
  savedLocations = [],
  onSelectCoordinates,
  onSelectSavedLocation,
  loading = false
}) {
  if (!location) return null;

  const activeCategory = getAQICategory(aqi);

  return (
    <div className="map-wrapper">
      <div className="map-toolbar">
        <span className="map-hint">
          Click anywhere on the map to inspect air quality at those coordinates.
        </span>
        <span className="map-coords">
          {location.latitude.toFixed(3)}°, {location.longitude.toFixed(3)}°
        </span>
      </div>

      <div
        className="map-frame"
        aria-label={`Interactive pollution map centered on ${city}`}
      >
        <MapContainer
          center={[location.latitude, location.longitude]}
          zoom={11}
          style={{ height: "100%", width: "100%" }}
        >
          <MapViewController
            latitude={location.latitude}
            longitude={location.longitude}
          />
          <MapClickHandler onSelectCoordinates={onSelectCoordinates} />

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {savedLocations
            .filter(
              (saved) =>
                Math.abs(saved.latitude - location.latitude) > 0.01 ||
                Math.abs(saved.longitude - location.longitude) > 0.01
            )
            .map((saved) => (
              <CircleMarker
                key={`${saved.name}-${saved.latitude}-${saved.longitude}`}
                center={[saved.latitude, saved.longitude]}
                radius={11}
                pathOptions={{
                  color: "#edf4f1",
                  weight: 2,
                  fillColor: "#43d3a3",
                  fillOpacity: 0.45
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{saved.name}</strong>
                    {saved.country && <div>{saved.country}</div>}
                    {onSelectSavedLocation && (
                      <button
                        type="button"
                        className="map-popup-btn"
                        onClick={() => onSelectSavedLocation(saved)}
                      >
                        Load Air Quality
                      </button>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          <CircleMarker
            center={[location.latitude, location.longitude]}
            radius={22}
            pathOptions={{
              color: activeCategory.color,
              weight: 3,
              fillColor: activeCategory.color,
              fillOpacity: 0.55
            }}
          >
            <Popup>
              <div className="map-popup">
                <strong>{city}</strong>
                <div>
                  US AQI:{" "}
                  <strong>{aqi ?? "Unavailable"}</strong> ({activeCategory.label})
                </div>
                {loading && <div>Updating readings...</div>}
              </div>
            </Popup>
          </CircleMarker>
        </MapContainer>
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
              {cat.label} ({cat.range})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PollutionMap;
