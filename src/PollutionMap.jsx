
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function PollutionMap({ location, aqi, city }) {
  if (!location) return null;

  const getColor = (value) => {
    if (value <= 50) return '#43d3a3';
    if (value <= 100) return '#e6b85b';
    if (value <= 150) return '#ed9855';
    if (value <= 200) return '#e45c5c';
    if (value <= 300) return '#b47bd8';
    return '#bd536a';
  };

  return (
    <div style={{
      height: '450px',
      width: '100%',
      borderRadius: '14px',
      overflow: 'hidden',
      border: '1px solid #263344'
    }}>
      <MapContainer
        key={`${location.latitude}-${location.longitude}`}
        center={[location.latitude, location.longitude]}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <CircleMarker
          center={[location.latitude, location.longitude]}
          radius={22}
          pathOptions={{
            color: getColor(aqi ?? 0),
            fillColor: getColor(aqi ?? 0),
            fillOpacity: 0.65
          }}
        >
          <Popup>
            <strong>{city}</strong>
            <br />
            US AQI: {aqi ?? 'Unavailable'}
          </Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}

export default PollutionMap;
