import { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, MapPin, Search, X } from "lucide-react";
import { searchCities } from "../services/airQuality";

function LocationControls({
  city,
  cityInput,
  setCityInput,
  location,
  loading,
  locationLoading,
  onSearchSubmit,
  onSelectSuggestion,
  onDetectLocation,
  savedLocations,
  isCurrentSaved,
  onToggleSaveLocation,
  onSelectSavedLocation,
  onRemoveSavedLocation
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchingList, setSearchingList] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = cityInput.trim();
    if (trimmed.length < 2 || trimmed.toLowerCase() === city.toLowerCase()) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingList(true);
      try {
        const results = await searchCities(trimmed, 5, controller.signal);
        setSuggestions(results);
        setDropdownOpen(results.length > 0);
        setActiveIndex(-1);
      } catch (err) {
        if (err.name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setSearchingList(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityInput, city]);

  const handleChoose = (place) => {
    setDropdownOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);
    onSelectSuggestion(place);
  };

  const handleKeyDown = (event) => {
    if (!dropdownOpen || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      handleChoose(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="location-section">
      <div className="location-row">
        <div className="location">
          <MapPin size={19} aria-hidden="true" />

          <div>
            <span>SELECTED LOCATION</span>
            <h3>
              {city}
              {location?.admin1 ? `, ${location.admin1}` : ""}
            </h3>
            <small>{location?.country || "Locating..."}</small>
          </div>
        </div>

        <div className="location-controls">
          <div className="search-autocomplete" ref={wrapperRef}>
            <form className="search-box" onSubmit={onSearchSubmit} role="search">
              <Search size={18} aria-hidden="true" />

              <input
                value={cityInput}
                onChange={(event) => {
                  const nextVal = event.target.value;
                  setCityInput(nextVal);
                  if (nextVal.trim().length < 2) {
                    setSuggestions([]);
                    setDropdownOpen(false);
                    setSearchingList(false);
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0 && cityInput.trim().length >= 2) {
                    setDropdownOpen(true);
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search a city..."
                aria-label="Search city"
                aria-autocomplete="list"
                aria-expanded={dropdownOpen}
                aria-controls="city-suggestions-listbox"
              />

              {cityInput && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    setCityInput("");
                    setSuggestions([]);
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search input"
                >
                  <X size={14} />
                </button>
              )}

              <button type="submit" disabled={loading || locationLoading}>
                {loading ? "..." : "Search"}
              </button>
            </form>

            {dropdownOpen && (
              <ul
                id="city-suggestions-listbox"
                className="suggestions-list"
                role="listbox"
                aria-label="Matching cities"
              >
                {searchingList && (
                  <li className="suggestion-status">Searching cities...</li>
                )}
                {suggestions.map((place, index) => (
                  <li
                    key={place.id || `${place.name}-${place.latitude}-${place.longitude}`}
                    role="option"
                    aria-selected={index === activeIndex}
                  >
                    <button
                      type="button"
                      className={`suggestion-item ${index === activeIndex ? "active" : ""}`}
                      onClick={() => handleChoose(place)}
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <div>
                        <strong>{place.name}</strong>
                        <span>
                          {[place.admin1, place.country].filter(Boolean).join(", ")}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            className="refresh location-button"
            onClick={onDetectLocation}
            disabled={loading || locationLoading}
            type="button"
          >
            <MapPin size={16} aria-hidden="true" />
            {locationLoading ? "Detecting..." : "Use My Location"}
          </button>

          {location && (
            <button
              className={`refresh location-button ${isCurrentSaved ? "saved-active" : ""}`}
              onClick={onToggleSaveLocation}
              type="button"
              aria-pressed={isCurrentSaved}
              title={isCurrentSaved ? "Remove from saved cities" : "Pin city for quick access"}
            >
              {isCurrentSaved ? (
                <BookmarkCheck size={16} aria-hidden="true" />
              ) : (
                <Bookmark size={16} aria-hidden="true" />
              )}
              {isCurrentSaved ? "Saved" : "Save City"}
            </button>
          )}
        </div>
      </div>

      {savedLocations.length > 0 && (
        <div className="saved-bar" aria-label="Saved cities">
          <span className="saved-label">SAVED CITIES</span>
          <div className="saved-pills">
            {savedLocations.map((saved) => {
              const isSelected =
                location &&
                Math.abs(saved.latitude - location.latitude) < 0.01 &&
                Math.abs(saved.longitude - location.longitude) < 0.01;

              return (
                <div
                  key={`${saved.name}-${saved.latitude}-${saved.longitude}`}
                  className={`saved-pill ${isSelected ? "active" : ""}`}
                >
                  <button
                    type="button"
                    className="saved-pill-btn"
                    onClick={() => onSelectSavedLocation(saved)}
                  >
                    {saved.name}
                  </button>
                  <button
                    type="button"
                    className="saved-pill-remove"
                    onClick={() => onRemoveSavedLocation(saved)}
                    aria-label={`Remove ${saved.name} from saved cities`}
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default LocationControls;
