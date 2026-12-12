
import {
  Wind,
  Activity,
  MapPin,
  HeartPulse,
  ArrowRight,
  ShieldCheck,
  BarChart3
} from "lucide-react";

import "./LandingPage.css";

function LandingPage({ onEnter }) {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="landing-brand">
          <div className="landing-logo"><Wind size={24} /></div>
          <span>AirAware</span>
        </div>

        <button className="landing-nav-btn" onClick={onEnter}>
          Open Dashboard <ArrowRight size={16} />
        </button>
      </nav>

      <section className="landing-hero">
        <div className="landing-content">
          <div className="landing-tag">
            <span /> YOUR ENVIRONMENT, UNDERSTOOD
          </div>

          <h1>
            Every breath tells a story.
            <span> Know what you're breathing.</span>
          </h1>

          <p>
            Understand air quality around you with real-time estimates,
            pollutant insights and forecasts. Make informed decisions
            for a healthier environment.
          </p>

          <button className="landing-cta" onClick={onEnter}>
            Explore Air Quality <ArrowRight size={19} />
          </button>

          <div className="landing-trust">
            <ShieldCheck size={17} />
            Data-powered environmental awareness
          </div>
        </div>

        <div className="landing-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />

          <div className="landing-globe">
            <Wind size={85} />
          </div>

          <div className="floating-card floating-card-one">
            <Activity size={18} />
            <div>
              <strong>Live AQI</strong>
              <span>Air quality insights</span>
            </div>
          </div>

          <div className="floating-card floating-card-two">
            <MapPin size={18} />
            <div>
              <strong>City monitoring</strong>
              <span>Explore locations</span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features">
        <div className="landing-feature">
          <Activity size={24} />
          <h3>Air Quality Index</h3>
          <p>Understand the air quality of your selected city.</p>
        </div>

        <div className="landing-feature">
          <BarChart3 size={24} />
          <h3>Forecast Analytics</h3>
          <p>Explore hourly trends and pollutant forecasts.</p>
        </div>

        <div className="landing-feature">
          <MapPin size={24} />
          <h3>Pollution Map</h3>
          <p>View the selected location on an interactive map.</p>
        </div>

        <div className="landing-feature">
          <HeartPulse size={24} />
          <h3>Health Awareness</h3>
          <p>Learn what different AQI categories mean.</p>
        </div>
      </section>

      <footer className="landing-footer">
        <span>AirAware © 2026</span>
        <span>Know the air. Understand your environment.</span>
      </footer>
    </div>
  );
}

export default LandingPage;
