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
      <nav className="landing-nav" aria-label="Landing navigation">
        <div className="landing-brand">
          <div className="landing-logo" aria-hidden="true">
            <Wind size={24} />
          </div>
          <span>AirAware</span>
        </div>

        <button type="button" className="landing-nav-btn" onClick={onEnter}>
          Open Dashboard <ArrowRight size={16} aria-hidden="true" />
        </button>
      </nav>

      <main>
        <section className="landing-hero">
          <div className="landing-content">
            <div className="landing-tag">
              <span aria-hidden="true" /> YOUR ENVIRONMENT, UNDERSTOOD
            </div>

            <h1>
              Every breath tells a story.
              <span> Know what you&apos;re breathing.</span>
            </h1>

            <p>
              Monitor live air quality, identify dominant urban pollutants, find
              cleaner outdoor windows, and make sustainable everyday choices
              with real-time environmental forecasts.
            </p>

            <button type="button" className="landing-cta" onClick={onEnter}>
              Explore Air Quality <ArrowRight size={19} aria-hidden="true" />
            </button>

            <div className="landing-trust">
              <ShieldCheck size={17} aria-hidden="true" />
              Powered by open environmental data &amp; WHO guideline benchmarks
            </div>
          </div>

          <div className="landing-visual" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />

            <div className="landing-globe">
              <Wind size={85} />
            </div>

            <div className="floating-card floating-card-one">
              <Activity size={18} />
              <div>
                <strong>Live AQI &amp; Windows</strong>
                <span>Clean-air scheduling</span>
              </div>
            </div>

            <div className="floating-card floating-card-two">
              <MapPin size={18} />
              <div>
                <strong>Interactive Map</strong>
                <span>Inspect any location</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-features" aria-label="Key capabilities">
          <div className="landing-feature">
            <Activity size={24} aria-hidden="true" />
            <h3>Live AQI &amp; Clean Windows</h3>
            <p>
              Track US AQI, dominant pollutants, and the cleanest 3-hour window
              in your city&apos;s forecast.
            </p>
          </div>

          <div className="landing-feature">
            <BarChart3 size={24} aria-hidden="true" />
            <h3>WHO-Benchmarked Analytics</h3>
            <p>
              Compare 24-hour PM2.5 and PM10 trends against WHO guidelines and
              benchmark cities side-by-side.
            </p>
          </div>

          <div className="landing-feature">
            <MapPin size={24} aria-hidden="true" />
            <h3>Interactive Pollution Map</h3>
            <p>
              Click anywhere on the map to inspect local air quality and manage
              pinned monitoring locations.
            </p>
          </div>

          <div className="landing-feature">
            <HeartPulse size={24} aria-hidden="true" />
            <h3>Health &amp; Eco Guidance</h3>
            <p>
              Get activity, ventilation, and sustainable commuting tips tailored
              to current air conditions.
            </p>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>AirAware © 2026 · Made by Archita Mahesh Dhole</span>
        <span>Know the air. Understand your environment.</span>
      </footer>
    </div>
  );
}

export default LandingPage;
