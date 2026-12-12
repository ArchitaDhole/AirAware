import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Wind,
  LayoutDashboard,
  BarChart3,
  MapPin,
  HeartPulse,
  Info,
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
  Leaf,
  Clock,
  Bike,
  Home,
  AlertCircle,
  Thermometer,
  CloudRain,
  CloudFog,
  CloudLightning,
  CloudSnow
} from "lucide-react";

import LandingPage from "./LandingPage";
import LocationControls from "./components/LocationControls";
import NotificationBell from "./components/NotificationBell";

import {
  AQI_CATEGORIES,
  POLLUTANT_CONFIG,
  getCityCoordinates,
  getAirQuality,
  getAQICategory,
  getPollutantStatus,
  getDominantPollutant,
  getUpcomingHourlyPoints,
  getBestOutdoorWindow,
  getUpcomingAlerts,
  reverseGeocodeLocation,
  formatDateTimeLabel
} from "./services/airQuality";
import {
  getWeather,
  getWeatherDescription,
  getWeatherDispersionNote
} from "./services/weather";

import "./App.css";

const PollutionMap = lazy(() => import("./PollutionMap"));
const AnalyticsView = lazy(() => import("./components/AnalyticsView"));
const ForecastChart = lazy(() => import("./components/ForecastChart"));
const SustainabilityTracker = lazy(
  () => import("./components/SustainabilityTracker")
);

const weatherIcons = {
  clear: Sun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
  unknown: Cloud
};

async function fetchEnvironmentalSnapshot(latitude, longitude, signal) {
  const [airRes, weatherRes] = await Promise.allSettled([
    getAirQuality(latitude, longitude, signal),
    getWeather(latitude, longitude, signal)
  ]);

  if (airRes.status === "rejected") {
    throw airRes.reason;
  }

  return {
    airQuality: airRes.value,
    weather: weatherRes.status === "fulfilled" ? weatherRes.value : null,
    weatherUnavailable:
      weatherRes.status === "rejected" && weatherRes.reason?.name !== "AbortError"
  };
}

const SAVED_STORAGE_KEY = "airaware.savedLocations.v1";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Analytics", icon: BarChart3 },
  { name: "Pollution Map", icon: MapPin },
  { name: "Health Guide", icon: HeartPulse },
  { name: "Sustainability", icon: Leaf },
  { name: "About AirAware", icon: Info }
];

const pollutantIcons = {
  pm2_5: Wind,
  pm10: Droplets,
  nitrogen_dioxide: FlaskConical,
  ozone: Sun,
  carbon_monoxide: Cloud,
  sulphur_dioxide: Activity
};

function readSavedLocations() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getActionRecommendations(level) {
  switch (level) {
    case "good":
      return [
        {
          icon: Activity,
          title: "Outdoor Exercise",
          text: "Ideal conditions for running, cycling, and outdoor sports."
        },
        {
          icon: Home,
          title: "Indoor Ventilation",
          text: "Open windows to refresh indoor air naturally without energy-heavy purifiers."
        },
        {
          icon: Bike,
          title: "Sustainable Commute",
          text: "Great time to walk, cycle, or use public transit to keep emissions low."
        },
        {
          icon: ShieldCheck,
          title: "Sensitive Groups",
          text: "No special air-quality precautions needed for sensitive individuals."
        }
      ];
    case "moderate":
      return [
        {
          icon: Activity,
          title: "Outdoor Exercise",
          text: "Generally suitable for most people; monitor comfort during intense workouts."
        },
        {
          icon: Home,
          title: "Indoor Ventilation",
          text: "Ventilate during the cleanest forecast window rather than rush-hour peaks."
        },
        {
          icon: Bike,
          title: "Sustainable Commute",
          text: "Prefer low-traffic green corridors when walking or cycling."
        },
        {
          icon: ShieldCheck,
          title: "Sensitive Groups",
          text: "People with asthma or heart conditions should consider lighter outdoor exertion."
        }
      ];
    case "sensitive":
      return [
        {
          icon: Activity,
          title: "Outdoor Exercise",
          text: "Shorten prolonged outdoor workouts and shift activity to the cleanest forecast hours."
        },
        {
          icon: Home,
          title: "Indoor Ventilation",
          text: "Keep roadside windows closed during peak traffic; use HEPA filtration if available."
        },
        {
          icon: Bike,
          title: "Sustainable Commute",
          text: "Choose public transit or carpooling over congested open-road cycling."
        },
        {
          icon: ShieldCheck,
          title: "Sensitive Groups",
          text: "Children, older adults, and respiratory patients should reduce outdoor exposure."
        }
      ];
    case "unhealthy":
    case "very-unhealthy":
    case "hazardous":
      return [
        {
          icon: Activity,
          title: "Outdoor Exercise",
          text: "Move workouts indoors and avoid strenuous outdoor physical exertion."
        },
        {
          icon: Home,
          title: "Indoor Ventilation",
          text: "Keep windows sealed, run air filtration, and avoid indoor smoke or incense."
        },
        {
          icon: Bike,
          title: "Sustainable Commute",
          text: "Work remotely if possible, use enclosed transit, and wear a well-fitted N95/KN95 mask outdoors."
        },
        {
          icon: ShieldCheck,
          title: "Sensitive Groups",
          text: "Stay indoors as much as possible and follow local public-health advisories."
        }
      ];
    default:
      return [
        {
          icon: Activity,
          title: "Outdoor Activity",
          text: "Check local readings once air-quality telemetry is available."
        },
        {
          icon: Home,
          title: "Indoor Air",
          text: "Maintain clean indoor ventilation away from direct traffic exhaust."
        },
        {
          icon: Bike,
          title: "Low-Emission Travel",
          text: "Choosing transit, walking, or cycling helps cut urban NO₂ and PM2.5 emissions."
        },
        {
          icon: ShieldCheck,
          title: "Stay Informed",
          text: "Retry data loading or select another city to view live advisories."
        }
      ];
  }
}

function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activePage, setActivePage] = useState("Dashboard");
  const [cityInput, setCityInput] = useState("Pune");
  const [city, setCity] = useState("Pune");
  const [location, setLocation] = useState(null);
  const [airData, setAirData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [weatherUnavailable, setWeatherUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedLocations, setSavedLocations] = useState(readSavedLocations);

  const requestControllerRef = useRef(null);
  const lastActionRef = useRef({ type: "city", value: "Pune" });

  const current = airData?.current;
  const hourly = airData?.hourly;

  const aqi = current?.us_aqi;
  const category = aqi !== undefined && aqi !== null ? getAQICategory(aqi) : null;

  const startManagedRequest = useCallback(() => {
    if (requestControllerRef.current) {
      requestControllerRef.current.abort();
    }
    const controller = new AbortController();
    requestControllerRef.current = controller;
    return controller;
  }, []);

  const loadByCoordinates = useCallback(
    async (place, updateInput = true) => {
      const controller = startManagedRequest();
      lastActionRef.current = { type: "coords", value: place };

      setLoading(true);
      setError("");

      try {
        const snapshot = await fetchEnvironmentalSnapshot(
          place.latitude,
          place.longitude,
          controller.signal
        );

        setLocation(place);
        setAirData(snapshot.airQuality);
        setWeatherData(snapshot.weather);
        setWeatherUnavailable(snapshot.weatherUnavailable);
        setCity(place.name);
        if (updateInput) {
          setCityInput(place.name);
        }
        setLastUpdated(new Date());
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Unable to fetch air-quality data. Please try again.");
      } finally {
        if (requestControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [startManagedRequest]
  );

  const loadCity = useCallback(
    async (cityName) => {
      const searchCity = cityName.trim();

      if (!searchCity) {
        setError("Please enter a city name.");
        return;
      }

      const controller = startManagedRequest();
      lastActionRef.current = { type: "city", value: searchCity };

      setLoading(true);
      setError("");

      try {
        const coordinates = await getCityCoordinates(searchCity, controller.signal);
        const snapshot = await fetchEnvironmentalSnapshot(
          coordinates.latitude,
          coordinates.longitude,
          controller.signal
        );

        setLocation(coordinates);
        setAirData(snapshot.airQuality);
        setWeatherData(snapshot.weather);
        setWeatherUnavailable(snapshot.weatherUnavailable);
        setCity(coordinates.name);
        setCityInput(coordinates.name);
        setLastUpdated(new Date());
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Something went wrong. Please try again.");
      } finally {
        if (requestControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [startManagedRequest]
  );

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const controller = startManagedRequest();
        try {
          const { latitude, longitude } = position.coords;

          const [snapshot, resolvedPlace] = await Promise.all([
            fetchEnvironmentalSnapshot(latitude, longitude, controller.signal),
            reverseGeocodeLocation(latitude, longitude, controller.signal)
          ]);

          lastActionRef.current = { type: "coords", value: resolvedPlace };
          setLocation(resolvedPlace);
          setAirData(snapshot.airQuality);
          setWeatherData(snapshot.weather);
          setWeatherUnavailable(snapshot.weatherUnavailable);
          setCity(resolvedPlace.name);
          setCityInput(
            resolvedPlace.name === "Selected Location" ? "" : resolvedPlace.name
          );
          setLastUpdated(new Date());
        } catch (err) {
          if (err.name !== "AbortError") {
            setError("Unable to retrieve air-quality data for your current location.");
          }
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
  }, [startManagedRequest]);

  const inspectMapCoordinates = useCallback(
    async (latitude, longitude) => {
      const controller = startManagedRequest();
      setLoading(true);
      setError("");

      try {
        const [snapshot, resolvedPlace] = await Promise.all([
          fetchEnvironmentalSnapshot(latitude, longitude, controller.signal),
          reverseGeocodeLocation(latitude, longitude, controller.signal)
        ]);

        lastActionRef.current = { type: "coords", value: resolvedPlace };
        setLocation(resolvedPlace);
        setAirData(snapshot.airQuality);
        setWeatherData(snapshot.weather);
        setWeatherUnavailable(snapshot.weatherUnavailable);
        setCity(resolvedPlace.name);
        setCityInput(
          resolvedPlace.name === "Selected Location" ? "" : resolvedPlace.name
        );
        setLastUpdated(new Date());
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Unable to inspect selected coordinates.");
      } finally {
        if (requestControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [startManagedRequest]
  );

  const refreshAirQuality = useCallback(async () => {
    if (location) {
      await loadByCoordinates(location, false);
      return;
    }

    const last = lastActionRef.current;
    if (last.type === "coords" && last.value) {
      await loadByCoordinates(last.value, false);
    } else {
      await loadCity(last.value || city);
    }
  }, [location, loadByCoordinates, loadCity, city]);

  useEffect(() => {
    const controller = new AbortController();
    requestControllerRef.current = controller;

    (async () => {
      try {
        const coordinates = await getCityCoordinates("Pune", controller.signal);
        const snapshot = await fetchEnvironmentalSnapshot(
          coordinates.latitude,
          coordinates.longitude,
          controller.signal
        );
        setLocation(coordinates);
        setAirData(snapshot.airQuality);
        setWeatherData(snapshot.weather);
        setWeatherUnavailable(snapshot.weatherUnavailable);
        setCity(coordinates.name);
        setCityInput(coordinates.name);
        setLastUpdated(new Date());
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load initial air-quality data.");
        }
      } finally {
        if (requestControllerRef.current === controller) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedLocations));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLocations]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const upcomingHourlyData = useMemo(
    () => getUpcomingHourlyPoints(hourly, current?.time, 24),
    [hourly, current?.time]
  );

  const bestWindow = useMemo(
    () => getBestOutdoorWindow(upcomingHourlyData),
    [upcomingHourlyData]
  );

  const upcomingAlerts = useMemo(
    () => getUpcomingAlerts(upcomingHourlyData),
    [upcomingHourlyData]
  );

  const dominantPollutant = useMemo(() => getDominantPollutant(current), [current]);

  const pollutantValues = useMemo(
    () =>
      POLLUTANT_CONFIG.map((pollutant) => ({
        ...pollutant,
        icon: pollutantIcons[pollutant.key] || Activity,
        value: current?.[pollutant.key]
      })),
    [current]
  );

  const isCurrentSaved = useMemo(() => {
    if (!location) return false;
    return savedLocations.some(
      (item) =>
        Math.abs(item.latitude - location.latitude) < 0.01 &&
        Math.abs(item.longitude - location.longitude) < 0.01
    );
  }, [location, savedLocations]);

  const toggleSaveLocation = () => {
    if (!location) return;
    if (isCurrentSaved) {
      setSavedLocations((prev) =>
        prev.filter(
          (item) =>
            Math.abs(item.latitude - location.latitude) >= 0.01 ||
            Math.abs(item.longitude - location.longitude) >= 0.01
        )
      );
    } else {
      setSavedLocations((prev) => [
        {
          name: city,
          admin1: location.admin1 || "",
          country: location.country || "",
          latitude: location.latitude,
          longitude: location.longitude
        },
        ...prev.slice(0, 5)
      ]);
    }
  };

  const removeSavedLocation = (target) => {
    setSavedLocations((prev) =>
      prev.filter(
        (item) =>
          Math.abs(item.latitude - target.latitude) >= 0.01 ||
          Math.abs(item.longitude - target.longitude) >= 0.01
      )
    );
  };

  const handleSearch = (event) => {
    event.preventDefault();
    loadCity(cityInput);
  };

  const changePage = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const formatMetric = (value) =>
    value !== undefined && value !== null && !Number.isNaN(Number(value))
      ? Number(value).toFixed(1)
      : "--";

  const renderSidebar = () => (
    <aside
      className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}
      aria-label="Primary navigation"
    >
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <Wind size={23} />
        </div>

        <span>AirAware</span>

        <button
          type="button"
          className="mobile-close"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="nav-label">MENU</div>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.name;

          return (
            <button
              type="button"
              key={item.name}
              className={`nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => changePage(item.name)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{item.name}</span>

              {isActive && (
                <ChevronRight size={16} className="nav-arrow" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="eco-card">
          <Leaf size={22} aria-hidden="true" />
          <h4>Breathe smarter.</h4>
          <p>Plan cleaner outdoor windows and track local pollution drivers.</p>
        </div>

        <div className="sidebar-version">AIRAWARE · SUSTAINABILITY EDITION</div>
      </div>
    </aside>
  );

  const renderTopbar = () => {
    const statusLabel = loading
      ? "SYNCING..."
      : error
        ? "DATA ISSUE"
        : "LIVE DATA";

    return (
      <header className="topbar">
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
        >
          <Menu size={22} />
        </button>

        <div className="topbar-title">
          <span className="topbar-subtitle">ENVIRONMENT MONITORING</span>
          <h2>{activePage}</h2>
        </div>

        <div className="top-actions">
          <div className={`live ${error ? "live-error" : ""}`}>
            <span className="live-dot" aria-hidden="true" />
            {statusLabel}
          </div>

          <NotificationBell
            city={city}
            alerts={upcomingAlerts}
            aqi={aqi}
            category={category}
          />
        </div>
      </header>
    );
  };

  const searchControlsSlot = (
    <LocationControls
      city={city}
      cityInput={cityInput}
      setCityInput={setCityInput}
      location={location}
      loading={loading}
      locationLoading={locationLoading}
      onSearchSubmit={handleSearch}
      onSelectSuggestion={(place) => loadByCoordinates(place, true)}
      onDetectLocation={detectLocation}
      savedLocations={savedLocations}
      isCurrentSaved={isCurrentSaved}
      onToggleSaveLocation={toggleSaveLocation}
      onSelectSavedLocation={(place) => loadByCoordinates(place, true)}
      onRemoveSavedLocation={removeSavedLocation}
    />
  );

  const errorBannerSlot = error ? (
    <div className="error-message" role="alert" aria-live="polite">
      <div className="error-content">
        <AlertCircle size={18} aria-hidden="true" />
        <span>{error}</span>
      </div>
      <button type="button" className="retry-btn" onClick={refreshAirQuality}>
        Retry
      </button>
    </div>
  ) : null;

  const renderDashboard = () => {
    const isInitialLoad = loading && !current;
    const actionRecommendations = getActionRecommendations(category?.level);
    const weatherMeta = getWeatherDescription(weatherData?.weather_code);
    const WeatherConditionIcon = weatherIcons[weatherMeta.kind] || Cloud;
    const dispersionNote = getWeatherDispersionNote(weatherData);

    return (
      <>
        <section className="welcome">
          <div>
            <span className="welcome-label">AIR QUALITY OVERVIEW</span>
            <h1>Good day. Stay air-aware.</h1>
            <p>
              Explore real-time air quality conditions, clean-air outdoor
              windows, and pollutant drivers around {city}.
            </p>
          </div>

          <div className="welcome-icon" aria-hidden="true">
            <Wind size={75} />
          </div>
        </section>

        {searchControlsSlot}
        {errorBannerSlot}

        <section className="stats-grid" aria-busy={loading}>
          <div className="aqi-card">
            <div className="card-heading">
              <div>
                <span>US AIR QUALITY INDEX</span>
                <h3>Current AQI</h3>
              </div>
              <Gauge size={22} aria-hidden="true" />
            </div>

            {isInitialLoad ? (
              <div className="skeleton-stack">
                <div className="skeleton skeleton-lg" />
                <div className="skeleton skeleton-sm" />
                <div className="skeleton skeleton-bar" />
              </div>
            ) : (
              <>
                <div
                  className="aqi-value"
                  style={{ color: category?.color || "#8293a5" }}
                >
                  {aqi ?? "--"}
                </div>

                <div className="aqi-category">
                  <span
                    className="aqi-status-dot"
                    style={{ background: category?.color || "#8293a5" }}
                    aria-hidden="true"
                  />
                  <span>{category?.label || "Unavailable"}</span>
                  {dominantPollutant && (
                    <span className="dominant-chip">
                      Primary: {dominantPollutant.name}
                    </span>
                  )}
                </div>

                <div
                  className="aqi-bar"
                  role="progressbar"
                  aria-valuenow={aqi ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={500}
                  aria-label="Current US AQI scale"
                >
                  <div
                    className="aqi-bar-fill"
                    style={{
                      width: `${aqi !== null && aqi !== undefined ? Math.min(Math.max(aqi / 5, 4), 100) : 0}%`,
                      background: category?.color || "#8293a5"
                    }}
                  />
                </div>

                <div className="bar-labels">
                  <span>0 Good</span>
                  <span>100 Moderate</span>
                  <span>300+ Hazardous</span>
                </div>
              </>
            )}
          </div>

          <div className="stat-card">
            <div className="card-heading">
              <span>CLEANEST OUTDOOR WINDOW</span>
              <Clock size={20} aria-hidden="true" />
            </div>

            {isInitialLoad ? (
              <div className="skeleton-stack">
                <div className="skeleton skeleton-md" />
                <div className="skeleton skeleton-sm" />
              </div>
            ) : bestWindow ? (
              <>
                <div className="window-value">
                  {bestWindow.startLabel} – {bestWindow.endLabel}
                </div>
                <p>
                  Forecasted avg{" "}
                  <strong style={{ color: bestWindow.category.color }}>
                    US AQI {bestWindow.avgAqi} ({bestWindow.category.label})
                  </strong>
                </p>
                <span className="stat-note">
                  Best 3-hour window in the next 24h for exercise or natural
                  indoor ventilation.
                </span>
              </>
            ) : (
              <>
                <div className="window-value">--</div>
                <p>Forecast window unavailable</p>
                <span className="stat-note">
                  Hourly forecast data is needed to calculate clean-air windows.
                </span>
              </>
            )}
          </div>

          <div className="stat-card">
            <div className="card-heading">
              <span>PARTICULATE MATTER</span>
              <Droplets size={20} aria-hidden="true" />
            </div>

            {isInitialLoad ? (
              <div className="skeleton-stack">
                <div className="skeleton skeleton-md" />
                <div className="skeleton skeleton-sm" />
              </div>
            ) : (
              <>
                <div className="pm-split">
                  <div>
                    <span className="pm-sublabel">PM2.5</span>
                    <div className="weather-value">
                      {formatMetric(current?.pm2_5)}
                      <small> μg/m³</small>
                    </div>
                  </div>
                  <div>
                    <span className="pm-sublabel">PM10</span>
                    <div className="weather-value">
                      {formatMetric(current?.pm10)}
                      <small> μg/m³</small>
                    </div>
                  </div>
                </div>
                <p>WHO 24h guidelines: 15 μg/m³ (PM2.5) · 45 μg/m³ (PM10)</p>
                <span className="stat-note">
                  {dominantPollutant
                    ? `Likely driver: ${dominantPollutant.sourceHint}`
                    : "Inhalable fine and coarse airborne particles"}
                </span>
              </>
            )}
          </div>
        </section>

        <section className="section weather-section" aria-label="Local weather and dispersion">
          <div className="section-heading">
            <div>
              <span className="section-label">METEOROLOGICAL CONTEXT</span>
              <h2>Weather &amp; air dispersion</h2>
            </div>

            <span className="updated">
              <WeatherConditionIcon size={13} aria-hidden="true" />{" "}
              {weatherData?.time
                ? formatDateTimeLabel(weatherData.time)
                : weatherUnavailable
                  ? "WEATHER UNAVAILABLE"
                  : "SYNCING..."}
            </span>
          </div>

          <div className="weather-grid">
            <div className="weather-mini-card">
              <div className="weather-mini-top">
                <span>TEMPERATURE</span>
                <Thermometer size={16} aria-hidden="true" />
              </div>
              <div className="weather-mini-value">
                {weatherData?.temperature_2m !== undefined &&
                weatherData?.temperature_2m !== null
                  ? `${weatherData.temperature_2m.toFixed(1)}°C`
                  : "--"}
              </div>
            </div>

            <div className="weather-mini-card">
              <div className="weather-mini-top">
                <span>HUMIDITY</span>
                <Droplets size={16} aria-hidden="true" />
              </div>
              <div className="weather-mini-value">
                {weatherData?.relative_humidity_2m !== undefined &&
                weatherData?.relative_humidity_2m !== null
                  ? `${Math.round(weatherData.relative_humidity_2m)}%`
                  : "--"}
              </div>
            </div>

            <div className="weather-mini-card">
              <div className="weather-mini-top">
                <span>WIND SPEED</span>
                <Wind size={16} aria-hidden="true" />
              </div>
              <div className="weather-mini-value">
                {weatherData?.wind_speed_10m !== undefined &&
                weatherData?.wind_speed_10m !== null
                  ? `${weatherData.wind_speed_10m.toFixed(1)} km/h`
                  : "--"}
              </div>
            </div>

            <div className="weather-mini-card">
              <div className="weather-mini-top">
                <span>CONDITIONS</span>
                <WeatherConditionIcon size={16} aria-hidden="true" />
              </div>
              <div className="weather-mini-value weather-condition-text">
                {weatherData ? weatherMeta.label : "Unavailable"}
              </div>
            </div>
          </div>

          <div className="weather-context-note">
            <Info size={16} aria-hidden="true" />
            <p>{dispersionNote}</p>
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="section-label">POLLUTANT BREAKDOWN</span>
              <h2>What&apos;s in the air?</h2>
            </div>

            <span className="updated">
              <Activity size={13} aria-hidden="true" /> CURRENT READINGS
            </span>
          </div>

          <div className="pollutant-grid">
            {pollutantValues.map((pollutant) => {
              const Icon = pollutant.icon;
              const status = getPollutantStatus(pollutant.value, pollutant.key);

              return (
                <div className="pollutant-card" key={pollutant.key}>
                  <div className="pollutant-top">
                    <div className="pollutant-icon" aria-hidden="true">
                      <Icon size={21} />
                    </div>
                    <span
                      className="pollutant-status"
                      style={{ color: status.color, background: status.bg }}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="pollutant-title">
                    <h3>{pollutant.name}</h3>
                    <span>{pollutant.fullName}</span>
                  </div>

                  <div className="pollutant-value">
                    {formatMetric(pollutant.value)}
                    <small> {pollutant.unit}</small>
                  </div>

                  <div className="pollutant-guideline">
                    {pollutant.whoPeriod}: {pollutant.whoGuideline} {pollutant.unit}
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
              <h2>Upcoming 24-hour AQI forecast</h2>
            </div>

            <button
              type="button"
              className="refresh"
              onClick={refreshAirQuality}
              disabled={loading || locationLoading}
            >
              <RefreshCw
                size={15}
                className={loading ? "spin" : ""}
                aria-hidden="true"
              />
              {loading ? "Updating..." : "Refresh"}
            </button>
          </div>

          <div className="chart">
            {upcomingHourlyData.length > 0 ? (
              <Suspense
                fallback={<div className="placeholder">Loading forecast chart...</div>}
              >
                <ForecastChart data={upcomingHourlyData} />
              </Suspense>
            ) : (
              <div className="placeholder">
                {loading ? "Loading forecast chart..." : "Hourly forecast data unavailable."}
              </div>
            )}
          </div>
        </section>

        <section className="section insight-section">
          <div className="section-heading">
            <div>
              <span className="section-label">SUSTAINABILITY &amp; ACTION</span>
              <h2>Smart guidance for {city}</h2>
            </div>
          </div>

          <div className="insights-grid">
            {actionRecommendations.slice(0, 3).map((rec) => {
              const Icon = rec.icon;
              return (
                <div className="insight-card" key={rec.title}>
                  <Icon size={22} aria-hidden="true" />
                  <h3>{rec.title}</h3>
                  <p>{rec.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </>
    );
  };

  const renderMap = () => (
    <>
      {searchControlsSlot}
      {errorBannerSlot}

      <section className="welcome">
        <div>
          <span className="welcome-label">LOCATION OVERVIEW</span>
          <h1>Interactive Pollution Map</h1>
          <p>
            Inspect {city}&apos;s air quality estimate, jump between saved
            cities, or click anywhere on the map to sample local conditions.
          </p>
        </div>

        <div className="welcome-icon" aria-hidden="true">
          <MapPin size={75} />
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="section-label">ACTIVE PIN</span>
            <h2>
              {city} · {category ? `US AQI ${aqi} (${category.label})` : "Unavailable"}
            </h2>
          </div>

          <span className="updated">
            <MapPin size={13} aria-hidden="true" /> INTERACTIVE VIEW
          </span>
        </div>

        {location ? (
          <Suspense
            fallback={<div className="placeholder">Loading interactive map...</div>}
          >
            <PollutionMap
              location={location}
              aqi={aqi}
              pm25={current?.pm2_5}
              pm10={current?.pm10}
              city={city}
              savedLocations={savedLocations}
              onSelectCoordinates={inspectMapCoordinates}
              onSelectSavedLocation={(place) => loadByCoordinates(place, true)}
              onRefresh={refreshAirQuality}
              loading={loading}
              error={error}
            />
          </Suspense>
        ) : (
          <div className="placeholder">
            {loading
              ? "Loading location..."
              : "Location unavailable. Search a city or use your current location above."}
          </div>
        )}

        <p className="map-legend">
          <strong>Note:</strong> Air quality estimates reflect Open-Meteo
          gridded environmental modeling at the selected coordinates rather than
          street-level hardware sensors.
        </p>
      </section>
    </>
  );

  const renderHealthGuide = () => {
    const actionRecommendations = getActionRecommendations(category?.level);

    return (
      <>
        {searchControlsSlot}
        {errorBannerSlot}

        <section className="welcome">
          <div>
            <span className="welcome-label">HEALTH &amp; SUSTAINABILITY GUIDE</span>
            <h1>Understand the air you breathe.</h1>
            <p>
              Actionable precautions, indoor ventilation guidance, and
              low-emission habits calibrated to {city}&apos;s live AQI.
            </p>
          </div>

          <div className="welcome-icon" aria-hidden="true">
            <HeartPulse size={75} />
          </div>
        </section>

        <section
          className="health-current"
          style={{ borderLeftColor: category?.color || "#43d3a3" }}
        >
          <span className="section-label">
            CURRENT CONDITIONS · {city.toUpperCase()}
          </span>

          <h2 style={{ color: category?.color || "#43d3a3" }}>
            {aqi ?? "--"}
          </h2>

          <h3>{category?.label || "Air quality unavailable"}</h3>

          <p>
            {category?.advice ||
              "Current US AQI estimate is unavailable for the selected location."}
          </p>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="section-label">RECOMMENDED ACTIONS NOW</span>
              <h2>Daily health &amp; eco-living tips</h2>
            </div>
          </div>

          <div className="advice-grid">
            {actionRecommendations.map((item) => {
              const Icon = item.icon;
              return (
                <div className="insight-card" key={item.title}>
                  <Icon size={22} aria-hidden="true" />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="section-label">US AQI REFERENCE</span>
              <h2>What do the levels mean?</h2>
            </div>
          </div>

          <div className="health-list">
            {AQI_CATEGORIES.map((item) => {
              const isCurrentBracket = category?.level === item.level;
              return (
                <div
                  className={`health-item ${isCurrentBracket ? "current-bracket" : ""}`}
                  key={item.label}
                >
                  <div
                    className="health-color"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  />

                  <div>
                    <h3>
                      {item.label}
                      <span> · AQI {item.range}</span>
                      {isCurrentBracket && (
                        <span className="bracket-tag">CURRENT</span>
                      )}
                    </h3>
                    <p>{item.advice}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="about-note">
          <h3>Important disclaimer</h3>
          <p>
            AQI is an environmental indicator, not a medical diagnosis.
            Individual sensitivity varies. If you experience respiratory or
            cardiovascular symptoms, consult a qualified healthcare professional
            and follow official local advisories.
          </p>
        </div>
      </>
    );
  };

  const renderAbout = () => (
    <>
      <section className="about-hero">
        <div className="brand-icon" aria-hidden="true">
          <Wind size={30} />
        </div>

        <h2>AirAware</h2>
        <p>Know the air. Act sustainably. Protect your environment.</p>
      </section>

      <section className="about-grid">
        <div className="stat-card">
          <Activity size={25} aria-hidden="true" />
          <h3>Monitor</h3>
          <p>
            Track real-time US AQI, 6 key pollutants, and optimal clean-air
            outdoor windows across any city or coordinates.
          </p>
        </div>

        <div className="stat-card">
          <BarChart3 size={25} aria-hidden="true" />
          <h3>Analyze</h3>
          <p>
            Benchmark 24-hour particulate forecasts against WHO guidelines and
            compare air quality across cities side-by-side.
          </p>
        </div>

        <div className="stat-card">
          <HeartPulse size={25} aria-hidden="true" />
          <h3>Act</h3>
          <p>
            Turn raw pollution numbers into practical decisions on ventilation,
            commuting, and personal exposure reduction.
          </p>
        </div>
      </section>

      <section className="about-note">
        <h3>Sustainability mission</h3>
        <p>
          AirAware bridges the gap between raw environmental telemetry and
          daily sustainable action. By highlighting dominant pollutant sources
          and clean-air windows, it empowers citizens and communities to reduce
          exposure and support cleaner urban mobility.
        </p>
      </section>

      <section className="about-note">
        <h3>Data sources &amp; standards</h3>
        <p>
          Air-quality and forecast telemetry are retrieved live from the
          Open-Meteo Air Quality API, current meteorological conditions from the
          Open-Meteo Weather Forecast API, city search uses the Open-Meteo
          Geocoding API, map tiles are rendered from OpenStreetMap, and
          coordinate labels use Nominatim reverse geocoding.
        </p>
        <p>
          AirAware displays the <strong>US AQI</strong> standard alongside WHO
          2021 particulate guideline benchmarks. It should not be interpreted as
          India&apos;s CPCB National AQI scale.
        </p>
      </section>

      <section className="about-note">
        <h3>Creator</h3>
        <p>
          Made by <strong>Archita Mahesh Dhole</strong>.
        </p>
      </section>
    </>
  );

  const renderPage = () => {
    switch (activePage) {
      case "Analytics":
        return (
          <Suspense
            fallback={<div className="placeholder">Loading analytics module...</div>}
          >
            <AnalyticsView
              city={city}
              location={location}
              aqi={aqi}
              category={category}
              current={current}
              upcomingData={upcomingHourlyData}
              savedLocations={savedLocations}
              searchSlot={searchControlsSlot}
              errorSlot={errorBannerSlot}
            />
          </Suspense>
        );

      case "Pollution Map":
        return renderMap();

      case "Health Guide":
        return renderHealthGuide();

      case "Sustainability":
        return (
          <Suspense
            fallback={
              <div className="placeholder">Loading sustainability tracker...</div>
            }
          >
            <SustainabilityTracker />
          </Suspense>
        );

      case "About AirAware":
        return renderAbout();

      default:
        return renderDashboard();
    }
  };

  if (showLanding) {
    return <LandingPage onEnter={() => setShowLanding(false)} />;
  }

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {renderSidebar()}

      {mobileMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <main className="main" id="main-content" tabIndex={-1}>
        {renderTopbar()}

        <div className="page-content">
          {renderPage()}

          <footer>
            <div>
              <Wind size={16} aria-hidden="true" />
              <span>AirAware © 2026 · Made by Archita Mahesh Dhole</span>
            </div>

            <span>
              {lastUpdated
                ? `Last updated: ${lastUpdated.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                  })}`
                : "Waiting for telemetry..."}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
