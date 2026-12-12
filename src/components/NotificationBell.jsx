import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, Info } from "lucide-react";

function NotificationBell({ city, alerts, aqi, category }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const peakAlert = alerts.reduce(
    (max, item) => (!max || item.aqi > max.aqi ? item : max),
    null
  );

  return (
    <div className="notification-wrapper" ref={containerRef}>
      <button
        type="button"
        className="notification-button"
        aria-label={`Air quality alerts (${alerts.length} upcoming)`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={18} aria-hidden="true" />
        {alerts.length > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="notification-popover"
          role="dialog"
          aria-label="Air quality forecast alerts"
        >
          <div className="popover-header">
            <strong>Air Quality Alerts · {city}</strong>
            <span>Next 24h</span>
          </div>

          {alerts.length > 0 && peakAlert ? (
            <div className="popover-alert">
              <AlertTriangle size={17} aria-hidden="true" />
              <div>
                <strong>
                  {alerts.length} hour{alerts.length > 1 ? "s" : ""} forecasted
                  above 100 US AQI
                </strong>
                <p>
                  Peak forecasted at <strong>{peakAlert.label}</strong> (US AQI{" "}
                  {peakAlert.aqi} · {peakAlert.category.label}). Consider
                  scheduling outdoor activity earlier or wearing a mask.
                </p>
              </div>
            </div>
          ) : (
            <div className="popover-clear">
              <CheckCircle2 size={17} aria-hidden="true" />
              <div>
                <strong>No high-AQI spikes forecasted</strong>
                <p>
                  Upcoming 24-hour forecasts for {city} remain at or below 100
                  US AQI. Current: {aqi ?? "--"} ({category?.label || "Unavailable"}).
                </p>
              </div>
            </div>
          )}

          <div className="popover-footer">
            <Info size={14} aria-hidden="true" />
            <span>Live estimates sourced from Open-Meteo Air Quality API.</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
