import { useState, useEffect, useCallback } from 'react';
import './App.css';

const API_KEY_STORAGE_KEY = 'openweather_api_key_v1';
const DEFAULT_CITY = 'Howrah';

function formatUnixTime(unixSeconds, timezoneOffsetSeconds = 0) {
  if (!unixSeconds) return '--:--';
  const localMs = (unixSeconds + timezoneOffsetSeconds) * 1000;
  const date = new Date(localMs);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  });
}

function WeatherCard({ weather }) {
  const iconCode = weather.weather?.[0]?.icon;
  const iconUrl = iconCode
    ? `https://openweathermap.org/img/wn/${iconCode}@2x.png`
    : '';
  const conditionText = weather.weather?.[0]?.description || 'Clear';
  const tempC = Math.round(weather.main?.temp ?? 0);
  const feelsLikeC = Math.round(weather.main?.feels_like ?? 0);
  const humidity = weather.main?.humidity ?? '--';
  const windSpeedKmh =
    typeof weather.wind?.speed === 'number'
      ? (weather.wind.speed * 3.6).toFixed(1)
      : '--';

  const sunriseTime = formatUnixTime(weather.sys?.sunrise, weather.timezone);
  const sunsetTime = formatUnixTime(weather.sys?.sunset, weather.timezone);

  return (
    <article className="weather-card">
      <div className="weather-top">
        <div>
          <h2>
            {weather.name}
            {weather.sys?.country ? `, ${weather.sys.country}` : ''}
          </h2>
          <p className="condition-label">{conditionText}</p>
        </div>

        <div className="temp-block">
          {iconUrl && (
            <img src={iconUrl} alt={conditionText} className="weather-icon" />
          )}
          <div>
            <div className="main-temp">{tempC}°C</div>
            <div className="feels-like">Feels like {feelsLikeC}°C</div>
          </div>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-box">
          <span>Humidity</span>
          <strong>{humidity}%</strong>
        </div>
        <div className="metric-box">
          <span>Wind Speed</span>
          <strong>{windSpeedKmh} km/h</strong>
        </div>
        <div className="metric-box">
          <span>Sunrise</span>
          <strong>{sunriseTime}</strong>
        </div>
        <div className="metric-box">
          <span>Sunset</span>
          <strong>{sunsetTime}</strong>
        </div>
      </div>
    </article>
  );
}

function App() {
  const [cityInput, setCityInput] = useState(DEFAULT_CITY);
  const [activeCity, setActiveCity] = useState(DEFAULT_CITY);
  const [apiKey, setApiKey] = useState(() => {
    return (
      import.meta.env.VITE_OPENWEATHER_API_KEY ||
      localStorage.getItem(API_KEY_STORAGE_KEY) ||
      ''
    );
  });
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    try {
      if (apiKey.trim()) {
        localStorage.setItem(API_KEY_STORAGE_KEY, apiKey.trim());
      } else {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [apiKey]);

  const fetchWeather = useCallback(async (targetCity, keyToUse) => {
    const trimmedCity = targetCity.trim();
    const trimmedKey = keyToUse.trim();

    if (!trimmedCity) {
      setErrorMessage('Please enter a city name to search.');
      setWeatherData(null);
      return;
    }

    if (!trimmedKey) {
      setErrorMessage(
        'Please enter your OpenWeatherMap API key above to fetch live weather data.'
      );
      setWeatherData(null);
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const endpoint = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        trimmedCity
      )}&appid=${encodeURIComponent(trimmedKey)}&units=metric`;

      const response = await fetch(endpoint);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid OpenWeatherMap API key. Please check your key.');
        }
        if (response.status === 404) {
          throw new Error(`City "${trimmedCity}" not found. Try another city name.`);
        }
        throw new Error(data.message || 'Unable to fetch weather details.');
      }

      setWeatherData(data);
    } catch (err) {
      setWeatherData(null);
      setErrorMessage(err.message || 'Network error while fetching weather data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(activeCity, apiKey);
  }, [activeCity, apiKey, fetchWeather]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!cityInput.trim()) {
      setErrorMessage('Please enter a city name.');
      return;
    }
    setActiveCity(cityInput.trim());
  };

  return (
    <div className="weather-shell">
      <header className="weather-header">
        <h1>Weather Dashboard</h1>
        <p>Assignment 4 — OpenWeatherMap API Integration with Search, Spinner &amp; Error Handling</p>
      </header>

      <section className="controls-panel">
        <form className="search-form" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="city-input"
            placeholder="Search by city (e.g., Kolkata, Howrah, Delhi, London)..."
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
          />
          <button type="submit" className="btn-search" disabled={loading}>
            {loading ? 'Searching...' : 'Search City'}
          </button>
        </form>

        <div className="api-key-row">
          <label htmlFor="owm-api-key">OpenWeatherMap API Key:</label>
          <input
            id="owm-api-key"
            type="password"
            placeholder="Paste your OpenWeatherMap API key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>
      </section>

      {loading && (
        <div className="spinner-box" role="status" aria-live="polite">
          <div className="spinner" />
          <p>Fetching weather data for {activeCity}...</p>
        </div>
      )}

      {!loading && errorMessage && (
        <div className="error-box" role="alert">
          <strong>Error:</strong> {errorMessage}
        </div>
      )}

      {!loading && !errorMessage && weatherData && (
        <WeatherCard weather={weatherData} />
      )}
    </div>
  );
}

export default App;