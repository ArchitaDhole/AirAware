
import { useEffect, useMemo, useState } from "react";

import {
  Wind,
  LayoutDashboard,
  BarChart3,
  MapPin,
  HeartPulse,
  Info,
  Search,
  Bell,
  RefreshCw,
  Droplets,
  Sun,
  Cloud,
  Activity,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  Gauge,
  FlaskConical,
  Leaf
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

import PollutionMap from "./PollutionMap";
import LandingPage from "./LandingPage";

import {
  getCityCoordinates,
  getAirQuality,
  getAQICategory
} from "./services/airQuality";

import "./App.css";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Analytics", icon: BarChart3 },
  { name: "Pollution Map", icon: MapPin },
  { name: "Health Guide", icon: HeartPulse },
  { name: "About AirAware", icon: Info }
];

const pollutants = [
  {
    key: "pm2_5",
    name: "PM2.5",
    fullName: "Fine Particulate Matter",
    unit: "μg/m³",
    icon: Wind,
    description: "Tiny particles that can travel deep into the lungs."
  },
  {
    key: "pm10",
    name: "PM10",
    fullName: "Coarse Particulate Matter",
    unit: "μg/m³",
    icon: Droplets,
    description: "Dust, pollen and other larger airborne particles."
  },
  {
    key: "nitrogen_dioxide",
    name: "NO₂",
    fullName: "Nitrogen Dioxide",
    unit: "μg/m³",
    icon: FlaskConical,
    description: "A gas commonly produced by traffic and combustion."
  },
  {
    key: "ozone",
    name: "O₃",
    fullName: "Ground-level Ozone",
    unit: "μg/m³",
    icon: Sun,
    description: "A pollutant that forms through reactions in sunlight."
  },
  {
    key: "carbon_monoxide",
    name: "CO",
    fullName: "Carbon Monoxide",
    unit: "μg/m³",
    icon: Cloud,
    description: "A gas produced by incomplete fuel combustion."
  },
  {
    key: "sulphur_dioxide",
    name: "SO₂",
    fullName: "Sulphur Dioxide",
    unit: "μg/m³",
    icon: Activity,
    description: "A gas associated with burning sulphur-containing fuels."
  }
];

const healthCategories = [
  {
    range: "0–50",
    label: "Good",
    color: "#43d3a3",
    advice: "Air quality is satisfactory. Outdoor activities are generally suitable."
  },
  {
    range: "51–100",
    label: "Moderate",
    color: "#e6b85b",
    advice: "Air quality is acceptable. Unusually sensitive people may experience some effects."
  },
  {
    range: "101–150",
    label: "Unhealthy for Sensitive Groups",
    color: "#ed9855",
    advice: "Sensitive individuals should consider reducing prolonged outdoor exertion."
  },
  {
    range: "151–200",
    label: "Unhealthy",
    color: "#e45c5c",
    advice: "Consider limiting prolonged outdoor activities, especially if sensitive to pollution."
  },
  {
    range: "201–300",
    label: "Very Unhealthy",
    color: "#b47bd8",
    advice: "Health alert: reduce outdoor exposure and follow local health guidance."
  },
  {
    range: "301+",
    label: "Hazardous",
    color: "#bd536a",
    advice: "Avoid prolonged outdoor exposure and follow official health advisories."
  }
];

function formatTime(time) {
  if (!time) return "--";

  return new Date(time).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getPollutantStatus(value, key) {
  if (value === null || value === undefined) return "Unavailable";

  const limits = {
    pm2_5: [12, 35, 55],
    pm10: [54, 154, 254],
    nitrogen_dioxide: [53, 100, 360],
    ozone: [54, 70, 85],
    carbon_monoxide: [4000, 8000, 12000],
    sulphur_dioxide: [35, 75, 185]
  };

  const thresholds = limits[key] || [50, 100, 150];

  if (value <= thresholds[0]) return "Low";
  if (value <= thresholds[1]) return "Moderate";
  if (value <= thresholds[2]) return "High";

  return "Very High";
}

function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activePage, setActivePage] = useState("Dashboard");
  const [cityInput, setCityInput] = useState("Pune");
  const [city, setCity] = useState("Pune");
  const [location, setLocation] = useState(null);
  const [airData, setAirData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const current = airData?.current;
  const hourly = airData?.hourly;

  const aqi = current?.us_aqi;
  const category = aqi !== undefined ? getAQICategory(aqi) : null;

  // Load air quality using a city name
  const loadCity = async (cityName = cityInput) => {
    const searchCity = cityName.trim();

    if (!searchCity) {
      setError("Please enter a city name.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const coordinates = await getCityCoordinates(searchCity);

      const airQuality = await getAirQuality(
        coordinates.latitude,
        coordinates.longitude
      );

      setLocation(coordinates);
      setAirData(airQuality);
      setCity(coordinates.name);
      setCityInput(coordinates.name);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Detect the user's current location
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const airQuality = await getAirQuality(latitude, longitude);

          const coordinates = {
            latitude,
            longitude,
            name: "Your Current Location",
            country: "Device location"
          };

          setLocation(coordinates);
          setAirData(airQuality);
          setCity("Your Current Location");
          setCityInput("");
          setLastUpdated(new Date());
        } catch {
          setError(
            "Unable to retrieve air-quality data for your current location."
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (geoError) => {
        if (geoError.code === 1) {
          setError("Location permission denied. Please allow location access in your browser.");
        } else if (geoError.code === 2) {
          setError("Your current location could not be determined. Please try again.");
        } else {
          setError("Location request timed out. Please try again.");
        }

        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 300000
      }
    );
  };

  // Refresh using the currently selected coordinates
  const refreshAirQuality = async () => {
    if (!location) {
      loadCity(city);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const updatedData = await getAirQuality(
        location.latitude,
        location.longitude
      );

      setAirData(updatedData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.message || "Unable to refresh air-quality data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCity("Pune");
  }, []);

  const hourlyChartData = useMemo(() => {
    if (!hourly?.time || !hourly?.us_aqi) return [];

    const currentTime = current?.time
      ? new Date(current.time).getTime()
      : Date.now();

    return hourly.time
      .map((time, index) => ({
        time,
        timestamp: new Date(time).getTime(),
        aqi: hourly.us_aqi[index],
        pm25: hourly.pm2_5?.[index],
        pm10: hourly.pm10?.[index]
      }))
      .filter(
        (item) =>
          item.timestamp >= currentTime &&
          item.aqi !== null &&
          item.aqi !== undefined
      )
      .slice(0, 24)
      .map((item) => ({
        ...item,
        label: formatTime(item.time)
      }));
  }, [hourly, current]);

  const analyticsData = useMemo(() => {
    if (!hourly?.time) return [];

    return hourly.time
      .map((time, index) => ({
        time,
        label: formatTime(time),
        aqi: hourly.us_aqi?.[index],
        pm25: hourly.pm2_5?.[index]
      }))
      .filter(
        (item) =>
          item.aqi !== null &&
          item.aqi !== undefined &&
          item.pm25 !== null &&
          item.pm25 !== undefined
      )
      .slice(0, 24);
  }, [hourly]);

  const pollutantValues = pollutants.map((pollutant) => ({
    ...pollutant,
    value: current?.[pollutant.key]
  }));

  const handleSearch = (event) => {
    event.preventDefault();
    loadCity(cityInput);
  };

  const changePage = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const renderSidebar = () => (
    <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">
          <Wind size={23} />
        </div>

        <span>AirAware</span>

        <button
          className="mobile-close"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="nav-label">MENU</div>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => changePage(item.name)}
            >
              <Icon size={19} />
              <span>{item.name}</span>

              {activePage === item.name && (
                <ChevronRight size={16} className="nav-arrow" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="eco-card">
          <Leaf size={22} />
          <h4>Breathe better.</h4>
          <p>Stay informed about the air around you.</p>
        </div>

        <div className="sidebar-version">AIR AWARE · VERSION 1.0</div>
      </div>
    </aside>
  );

  const renderTopbar = () => (
    <header className="topbar">
      <button
        className="mobile-menu"
        onClick={() => setMobileMenuOpen(true)}
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      <div>
        <span className="topbar-subtitle">ENVIRONMENT MONITORING</span>
        <h2>{activePage}</h2>
      </div>

      <div className="top-actions">
        <div className="live">
          <span className="live-dot" />
          LIVE DATA
        </div>

        <button
          className="notification-button"
          title="Data information"
          onClick={() =>
            alert("Air quality data is provided by Open-Meteo.")
          }
        >
          <Bell size={18} />
        </button>
      </div>
    </header>
  );

  // Search and location detection controls
  const renderSearch = () => (
    <div className="location-row">
      <div className="location">
        <MapPin size={19} />

        <div>
          <span>SELECTED LOCATION</span>
          <h3>
            {city}
            {location?.admin1 ? `, ${location.admin1}` : ""}
          </h3>
          <small>{location?.country || "Searching for location..."}</small>
        </div>
      </div>

      <div className="location-controls">
        <form className="search-box" onSubmit={handleSearch}>
          <Search size={18} />

          <input
            value={cityInput}
            onChange={(event) => setCityInput(event.target.value)}
            placeholder="Search a city..."
            aria-label="Search city"
          />

          <button type="submit" disabled={loading || locationLoading}>
            {loading ? "..." : "Search"}
          </button>
        </form>

        <button
          className="refresh location-button"
          onClick={detectLocation}
          disabled={loading || locationLoading}
          type="button"
        >
          <MapPin size={16} />
          {locationLoading ? "Detecting..." : "Use My Location"}
        </button>
      </div>
    </div>
  );

  const renderError = () =>
    error ? <div className="error-message">{error}</div> : null;

  const renderDashboard = () => (
    <>
      <section className="welcome">
        <div>
          <span className="welcome-label">AIR QUALITY OVERVIEW</span>
          <h1>Good day. Stay air-aware.</h1>
          <p>
            Explore air quality conditions and understand the pollutants
            around {city}.
          </p>
        </div>

        <div className="welcome-icon">
          <Wind size={75} />
        </div>
      </section>

      {renderSearch()}
      {renderError()}

      <section className="stats-grid">
        <div className="aqi-card">
          <div className="card-heading">
            <div>
              <span>US AIR QUALITY INDEX</span>
              <h3>Current AQI</h3>
            </div>
            <Gauge size={22} />
          </div>

          {loading && !current ? (
            <div className="placeholder">Loading air quality...</div>
          ) : (
            <>
              <div
                className="aqi-value"
                style={{ color: category?.color || "#43d3a3" }}
              >
                {aqi ?? "--"}
              </div>

              <div className="aqi-category">
                <span
                  className="aqi-status-dot"
                  style={{
                    background: category?.color || "#8293a5"
                  }}
                />
                {category?.label || "Unavailable"}
              </div>

              <div className="aqi-bar">
                <div
                  className="aqi-bar-fill"
                  style={{
                    width: `${Math.min((aqi || 0) / 5, 100)}%`,
                    background: category?.color || "#43d3a3"
                  }}
                />
              </div>

              <div className="bar-labels">
                <span>Good</span>
                <span>Moderate</span>
                <span>Hazardous</span>
              </div>
            </>
          )}
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>FINE PARTICLES</span>
            <Wind size={20} />
          </div>

          <div className="weather-value">
            {current?.pm2_5 !== undefined
              ? current.pm2_5.toFixed(1)
              : "--"}
            <small> μg/m³</small>
          </div>

          <p>PM2.5 concentration</p>
          <span className="stat-note">Fine particulate matter</span>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>COARSE PARTICLES</span>
            <Droplets size={20} />
          </div>

          <div className="weather-value">
            {current?.pm10 !== undefined
              ? current.pm10.toFixed(1)
              : "--"}
            <small> μg/m³</small>
          </div>

          <p>PM10 concentration</p>
          <span className="stat-note">Coarse particulate matter</span>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="section-label">POLLUTANT BREAKDOWN</span>
            <h2>What's in the air?</h2>
          </div>

          <span className="updated">
            <Activity size={13} /> CURRENT READINGS
          </span>
        </div>

        <div className="pollutant-grid">
          {pollutantValues.map((pollutant) => {
            const Icon = pollutant.icon;

            const status = getPollutantStatus(
              pollutant.value,
              pollutant.key
            );

            return (
              <div className="pollutant-card" key={pollutant.key}>
                <div className="pollutant-icon">
                  <Icon size={21} />
                </div>

                <div className="pollutant-title">
                  <h3>{pollutant.name}</h3>
                  <span>{pollutant.fullName}</span>
                </div>

                <div className="pollutant-value">
                  {pollutant.value !== undefined &&
                  pollutant.value !== null
                    ? pollutant.value.toFixed(1)
                    : "--"}
                  <small> {pollutant.unit}</small>
                </div>

                <div className="pollutant-status">
                  <span>{status}</span>
                </div>

                <p>{pollutant.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section chart-section">
        <div className="section-heading">
          <div>
            <span className="section-label">AIR QUALITY TREND</span>
            <h2>Hourly AQI forecast</h2>
          </div>

          <button
            className="refresh"
            onClick={refreshAirQuality}
            disabled={loading || locationLoading}
          >
            <RefreshCw size={15} />
            {loading ? "Updating..." : "Refresh"}
          </button>
        </div>

        <div className="chart">
          {hourlyChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={hourlyChartData}>
                <defs>
                  <linearGradient
                    id="aqiGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#43d3a3"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="100%"
                      stopColor="#43d3a3"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#263344"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  stroke="#8293a5"
                  tick={{ fontSize: 11 }}
                  minTickGap={25}
                />

                <YAxis
                  stroke="#8293a5"
                  tick={{ fontSize: 11 }}
                />

                <Tooltip
                  contentStyle={{
                    background: "#142131",
                    border: "1px solid #314557",
                    borderRadius: 9,
                    color: "#edf4f1"
                  }}
                  formatter={(value) => [value, "US AQI"]}
                />

                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#43d3a3"
                  strokeWidth={3}
                  fill="url(#aqiGradient)"
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="placeholder">
              {loading ? "Loading chart..." : "Hourly data unavailable."}
            </div>
          )}
        </div>
      </section>

      <section className="section insight-section">
        <div className="section-heading">
          <div>
            <span className="section-label">AIR QUALITY INSIGHTS</span>
            <h2>Understanding your readings</h2>
          </div>
        </div>

        <div className="insights-grid">
          <div className="insight-card">
            <Activity size={22} />
            <h3>Current air quality</h3>
            <p>
              {category
                ? `The current US AQI for ${city} is ${aqi}, classified as ${category.label}.`
                : "Current air quality information is not available."}
            </p>
          </div>

          <div className="insight-card">
            <Droplets size={22} />
            <h3>Particulate matter</h3>
            <p>
              PM2.5 and PM10 are two different sizes of airborne particles.
              Their concentrations help describe particulate pollution.
            </p>
          </div>

          <div className="insight-card">
            <ShieldCheck size={22} />
            <h3>Stay informed</h3>
            <p>
              AQI is an indicator, not a medical diagnosis. Follow local
              advisories when air quality is poor.
            </p>
          </div>
        </div>
      </section>
    </>
  );

  const renderAnalytics = () => (
    <>
      {renderSearch()}
      {renderError()}

      <section className="welcome">
        <div>
          <span className="welcome-label">DATA & TRENDS</span>
          <h1>Air Quality Analytics</h1>
          <p>
            Explore hourly air quality and particulate matter estimates
            for {city}.
          </p>
        </div>

        <div className="welcome-icon">
          <BarChart3 size={75} />
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="card-heading">
            <span>CURRENT US AQI</span>
            <Gauge size={20} />
          </div>
          <div className="weather-value">{aqi ?? "--"}</div>
          <p>{category?.label || "Unavailable"}</p>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>PM2.5</span>
            <Wind size={20} />
          </div>
          <div className="weather-value">
            {current?.pm2_5 !== undefined
              ? current.pm2_5.toFixed(1)
              : "--"}
            <small> μg/m³</small>
          </div>
          <p>Fine particulate matter</p>
        </div>

        <div className="stat-card">
          <div className="card-heading">
            <span>PM10</span>
            <Droplets size={20} />
          </div>
          <div className="weather-value">
            {current?.pm10 !== undefined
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
            <span className="section-label">24-HOUR OVERVIEW</span>
            <h2>AQI trend</h2>
          </div>
        </div>

        <div className="chart">
          {analyticsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analyticsData}>
                <defs>
                  <linearGradient
                    id="analyticsGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#43d3a3"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="100%"
                      stopColor="#43d3a3"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#263344"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  stroke="#8293a5"
                  tick={{ fontSize: 11 }}
                  minTickGap={25}
                />

                <YAxis stroke="#8293a5" />

                <Tooltip
                  contentStyle={{
                    background: "#142131",
                    border: "1px solid #314557",
                    borderRadius: 9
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
            <span className="section-label">PARTICULATE MATTER</span>
            <h2>PM2.5 forecast</h2>
          </div>
        </div>

        <div className="chart">
          {analyticsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData}>
                <CartesianGrid
                  stroke="#263344"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  stroke="#8293a5"
                  tick={{ fontSize: 11 }}
                  minTickGap={25}
                />

                <YAxis stroke="#8293a5" />

                <Tooltip
                  contentStyle={{
                    background: "#142131",
                    border: "1px solid #314557",
                    borderRadius: 9
                  }}
                />

                <Bar
                  dataKey="pm25"
                  fill="#43d3a3"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="placeholder">Forecast data unavailable.</div>
          )}
        </div>
      </section>

      <div className="about-note">
        <h3>About these charts</h3>
        <p>
          These visualizations use hourly estimates and forecasts from
          Open-Meteo. They are not direct measurements from every street
          or monitoring station.
        </p>
      </div>
    </>
  );

  const renderMap = () => (
    <>
      {renderSearch()}
      {renderError()}

      <section className="welcome">
        <div>
          <span className="welcome-label">LOCATION OVERVIEW</span>
          <h1>Pollution Map</h1>
          <p>
            Explore the selected city's location and its current reported
            air quality estimate.
          </p>
        </div>

        <div className="welcome-icon">
          <MapPin size={75} />
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="section-label">SELECTED CITY</span>
            <h2>{city}</h2>
          </div>

          <span className="updated">
            <MapPin size={13} /> LOCATION VIEW
          </span>
        </div>

        {location ? (
          <PollutionMap
            location={location}
            aqi={aqi}
            city={city}
          />
        ) : (
          <div className="placeholder">
            {loading ? "Loading location..." : "Location unavailable."}
          </div>
        )}

        <p className="map-legend">
          <strong>Note:</strong> The marker identifies the selected city's
          coordinates and displays its air-quality estimate. It does not
          represent live pollution measurements at every point on the map.
        </p>
      </section>
    </>
  );

  const renderHealthGuide = () => (
    <>
      <section className="welcome">
        <div>
          <span className="welcome-label">HEALTH & AWARENESS</span>
          <h1>Understand the air you breathe.</h1>
          <p>
            Learn about AQI categories and general precautions associated
            with different air-quality levels.
          </p>
        </div>

        <div className="welcome-icon">
          <HeartPulse size={75} />
        </div>
      </section>

      <section className="health-current">
        <span className="section-label">
          CURRENT CONDITIONS · {city.toUpperCase()}
        </span>

        <h2 style={{ color: category?.color || "#43d3a3" }}>
          {aqi ?? "--"}
        </h2>

        <h3>{category?.label || "Air quality unavailable"}</h3>

        <p>Current US AQI estimate for the selected location.</p>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="section-label">AQI REFERENCE</span>
            <h2>What do the levels mean?</h2>
          </div>
        </div>

        <div className="health-list">
          {healthCategories.map((item) => (
            <div className="health-item" key={item.label}>
              <div
                className="health-color"
                style={{ background: item.color }}
              />

              <div>
                <h3>
                  {item.label}
                  <span> · AQI {item.range}</span>
                </h3>
                <p>{item.advice}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="about-note">
        <h3>Remember</h3>
        <p>
          AQI is an environmental indicator, not a medical diagnosis.
          Individual sensitivity can vary. If you have concerns about
          symptoms or exposure, seek advice from a qualified health
          professional and follow official local advisories.
        </p>
      </div>
    </>
  );

  const renderAbout = () => (
    <>
      <section className="about-hero">
        <div className="brand-icon">
          <Wind size={30} />
        </div>

        <h2>AirAware</h2>
        <p>Know the air. Understand your environment.</p>
      </section>

      <section className="about-grid">
        <div className="stat-card">
          <Activity size={25} />
          <h3>Monitor</h3>
          <p>Explore air quality estimates for selected cities.</p>
        </div>

        <div className="stat-card">
          <BarChart3 size={25} />
          <h3>Analyze</h3>
          <p>Understand hourly trends and pollutant information.</p>
        </div>

        <div className="stat-card">
          <HeartPulse size={25} />
          <h3>Learn</h3>
          <p>Discover AQI categories and general health guidance.</p>
        </div>
      </section>

      <section className="about-note">
        <h3>Our purpose</h3>
        <p>
          AirAware is an environmental awareness platform designed to make
          air-quality information easier to understand. It brings together
          AQI estimates, pollutant readings, visual analytics and general
          health guidance in one dashboard.
        </p>
      </section>

      <section className="about-note">
        <h3>Data source</h3>
        <p>
          Air-quality information is retrieved from the Open-Meteo Air
          Quality API. City coordinates are retrieved using the Open-Meteo
          Geocoding API.
        </p>
        <p>
          The AQI displayed by this application is the US AQI. It should
          not be interpreted as the CPCB AQI used in India.
        </p>
      </section>

      <section className="about-note">
        <h3>Important information</h3>
        <p>
          Data availability, update frequency and accuracy depend on the
          external data provider. Forecasts and model estimates may differ
          from measurements at local monitoring stations. AirAware is an
          informational tool and does not provide medical advice.
        </p>
      </section>
    </>
  );

  const renderPage = () => {
    switch (activePage) {
      case "Analytics":
        return renderAnalytics();

      case "Pollution Map":
        return renderMap();

      case "Health Guide":
        return renderHealthGuide();

      case "About AirAware":
        return renderAbout();

      default:
        return renderDashboard();
    }
  };

  if (showLanding) {
    return (
      <LandingPage onEnter={() => setShowLanding(false)} />
    );
  }

  return (
    <div className="app">
      {renderSidebar()}

      {mobileMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <main className="main">
        {renderTopbar()}

        <div className="page-content">
          {renderPage()}

          <footer>
            <div>
              <Wind size={16} />
              <span>AirAware © 2026</span>
            </div>

            <span>
              {lastUpdated
                ? `Last updated: ${lastUpdated.toLocaleTimeString("en-IN")}`
                : "Waiting for data..."}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
