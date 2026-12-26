import { useEffect, useRef, useState, type FormEvent } from "react";
import { weatherValues } from "@/lib/saturn";
import type { Forecast, Place, Plan } from "@/lib/planner";
import { Icon, weatherIcon } from "./ui";
const weatherNames = {
  Sun: "Clear",
  CloudSun: "Partly cloudy",
  Cloud: "Overcast",
  CloudFog: "Fog",
  CloudRain: "Rain",
  Snowflake: "Snow",
  CloudLightning: "Thunderstorms",
};
const location = () =>
  new Promise<Place>((resolve, reject) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          ({ coords }) =>
            resolve({
              name: "Current area",
              latitude: +coords.latitude.toFixed(2),
              longitude: +coords.longitude.toFixed(2),
            }),
          reject,
          { timeout: 9000 },
        )
      : reject(Error("location")),
  );

export function Weather({
  db,
  update,
}: {
  db: Plan;
  update: (weather: Forecast | null, place: Place | null) => void;
}) {
  const w = db.weather;
  const [places, setPlaces] = useState<Place[]>([]),
    [notice, setNotice] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  async function lookup(query: string | Place | null) {
    request.current?.abort();
    const ctrl = new AbortController();
    request.current = ctrl;
    setPlaces([]);
    setNotice("Looking up weather…");
    const timeout = setTimeout(() => ctrl.abort(), 13000);
    try {
      const get = async (url: string) => {
        const r = await fetch(url, { signal: ctrl.signal });
        if (!r.ok) throw Error("service");
        return r.json();
      };
      if (typeof query === "string") {
        const json = await get(
          "https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(query) +
            "&count=5&language=en&format=json",
        );
        if (ctrl.signal.aborted) return;
        const results = ((json as { results?: Place[] }).results ?? []).filter(
          (p) =>
            p &&
            typeof p.name === "string" &&
            Number.isFinite(p.latitude) &&
            Number.isFinite(p.longitude),
        );
        setPlaces(results);
        setNotice(results.length ? "" : "No results. Try another city.");
        return;
      }
      const { name, latitude, longitude } = query || (await location());
      if (
        ctrl.signal.aborted ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      )
        return;
      const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current:
          "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily:
          "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        forecast_days: "1",
        timezone: "auto",
        temperature_unit: "fahrenheit",
        wind_speed_unit: "mph",
      });
      const r = weatherValues(
        await get("https://api.open-meteo.com/v1/forecast?" + params),
      );
      if (ctrl.signal.aborted) return;
      update(
        {
          location: name,
          at: Date.now(),
          temp: r.temperature,
          feels: r.apparent,
          rain: r.precipitation,
          wind: r.wind,
          code: r.code,
          high: r.high,
          low: r.low,
        },
        { name, latitude, longitude },
      );
      setNotice("");
    } catch {
      if (request.current === ctrl)
        setNotice(
          query === null
            ? "Location unavailable. Try searching a city."
            : "Weather unavailable. Please try again.",
        );
    } finally {
      clearTimeout(timeout);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const city = String(new FormData(e.currentTarget).get("city")).trim();
    if (city.length < 2) {
      setNotice("Enter at least two letters.");
      return;
    }
    void lookup(city);
  }
  function forget() {
    request.current?.abort();
    request.current = null;
    setNotice("");
    setPlaces([]);
    update(null, null);
  }
  return (
    <>
      {w && (
        <section className="reading">
          <div>
            <Icon name={weatherIcon(w.code)} size={36} /> <b>{w.temp}°F</b>{" "}
            {w.location}
          </div>
          <p>
            {weatherNames[weatherIcon(w.code)]} · Feels like {w.feels}°F
          </p>
          <p>
            High {w.high}° · Low {w.low}° · Wind {w.wind} mph
          </p>
          <p>Rain chance {w.rain === null ? "unavailable" : w.rain + "%"}</p>
          <small>
            Updated{" "}
            {new Date(w.at).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </small>
          <div className="actions">
            <button
              data-do="forget"
              type="button"
              className="link"
              onClick={forget}
            >
              Remove city
            </button>
            <button
              type="button"
              data-do="refresh"
              className="link"
              onClick={() => db.place && lookup(db.place)}
            >
              <Icon name="RefreshCw" size={16} />
              Refresh
            </button>
          </div>
        </section>
      )}
      <form id="lookup" onSubmit={submit}>
        <label htmlFor="city">
          Search a city
          <div className="inline">
            <input
              id="city"
              name="city"
              required
              minLength={2}
              maxLength={80}
              placeholder="City name"
            />
            <button className="primary" aria-label="Search city">
              <Icon name="Search" />
            </button>
          </div>
        </label>
      </form>
      <button
        type="button"
        data-do="locate"
        className="link locate"
        onClick={() => lookup(null)}
      >
        <Icon name="LocateFixed" size={17} />
        Use my location
      </button>
      <div id="results" aria-live="polite">
        {notice}
        {!!places.length && (
          <div className="optionList">
            {places.map((p, i) => (
              <button
                key={i}
                type="button"
                data-do={"place:" + i}
                onClick={() => lookup(p)}
              >
                {[p.name, p.admin1, p.country].filter(Boolean).join(", ")}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="credit">
        City names or coordinates go to{" "}
        <a
          href="https://open-meteo.com/"
          rel="noopener noreferrer"
          target="_blank"
        >
          Open-Meteo
        </a>{" "}
        only when you request weather.
      </p>
    </>
  );
}
