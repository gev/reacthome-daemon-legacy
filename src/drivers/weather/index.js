const fetch = require("node-fetch");
const { CronJob } = require("cron");
const { get, set } = require("../../actions");
const { ACTION_SCRIPT_RUN } = require("../../constants");
const { run } = require("../../controllers/service");
const mac = require("../../mac");
const { KEY, TIMEOUT, REQUEST_TIMEOUT } = require("./constants");

const instances = new Map();

const isActive = (id, entry) => instances.get(id) === entry;

const firstDefined = (...values) =>
  values.find((value) => value !== undefined);

const getProjectLocation = () => {
  const { project } = get(mac()) || {};
  if (!project) return {};
  return (get(project) || {}).location || {};
};

const getConfig = (id) => {
  const dev = get(id) || {};
  const { location = {} } = dev;
  const projectLocation = getProjectLocation();
  const interval = Number(dev.interval);
  return {
    key: dev.key === undefined ? KEY : dev.key,
    lat: firstDefined(location.lat, dev.lat, projectLocation.lat),
    lng: firstDefined(location.lng, dev.lng, projectLocation.lng),
    units: dev.units || "metric",
    lang: dev.lang || "ru",
    interval: Number.isFinite(interval) && interval > 0 ? interval : TIMEOUT,
  };
};

const stop = (id) => {
  const entry = instances.get(id);
  if (!entry) return;
  instances.delete(id);
  clearTimeout(entry.timer);
  if (entry.sunrise) entry.sunrise.stop();
  if (entry.sunset) entry.sunset.stop();
};

const schedule = (id, entry, name, timestamp, callback) => {
  if (entry[name]) {
    entry[name].stop();
    entry[name] = null;
  }
  if (timestamp <= Date.now()) return;

  const job = new CronJob(new Date(timestamp), () => {
    if (!isActive(id, entry)) return;
    entry[name] = null;
    const script = (get(id) || {})[callback];
    if (script) run({ type: ACTION_SCRIPT_RUN, id: script });
  });
  entry[name] = job;
  job.start();
};

const normalize = (data) => {
  if (!data || !data.sys) {
    throw new Error("OpenWeather response does not contain sys");
  }
  const sunrise = Number(data.sys.sunrise) * 1000;
  const sunset = Number(data.sys.sunset) * 1000;
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) {
    throw new Error("OpenWeather response contains invalid sunrise or sunset");
  }

  const payload = {
    weather: {
      ...data,
      sys: { ...data.sys, sunrise, sunset },
    },
    sunrise,
    sunset,
    online: true,
    error: null,
  };
  const main = data.main || {};
  const wind = data.wind || {};
  if (Number.isFinite(main.temp)) payload.temperature = main.temp;
  if (Number.isFinite(main.humidity)) payload.humidity = main.humidity;
  if (Number.isFinite(main.pressure)) payload.pressure = main.pressure;
  if (Number.isFinite(wind.speed)) payload.wind_speed = wind.speed;
  return payload;
};

const update = async (id, entry) => {
  const { key, lat, lng, units, lang } = getConfig(id);
  if (!key) throw new Error("OpenWeather API key is not configured");

  const latitude = Number(lat);
  const longitude = Number(lng);
  if (
    lat === undefined ||
    lat === null ||
    lat === "" ||
    lng === undefined ||
    lng === null ||
    lng === "" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Weather driver location is not configured correctly");
  }

  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("appid", key);
  url.searchParams.set("units", units);
  url.searchParams.set("lang", lang);
  url.searchParams.set("lat", latitude);
  url.searchParams.set("lon", longitude);

  const response = await fetch(url, { timeout: REQUEST_TIMEOUT });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      (data && data.message) || `OpenWeather returned HTTP ${response.status}`,
    );
  }
  if (!isActive(id, entry)) return;

  const payload = normalize(data);
  set(id, payload);
  schedule(id, entry, "sunrise", payload.sunrise, "onSunrise");
  schedule(id, entry, "sunset", payload.sunset, "onSunset");
};

const loop = async (id, entry) => {
  try {
    await update(id, entry);
  } catch (error) {
    if (!isActive(id, entry)) return;
    const { key } = getConfig(id);
    let message = error instanceof Error ? error.message : String(error);
    if (key) message = message.split(key).join("[hidden]");
    set(id, { online: false, error: message });
    console.error(`[weather:${id}] ${message}`);
  } finally {
    if (isActive(id, entry)) {
      entry.timer = setTimeout(() => loop(id, entry), getConfig(id).interval);
    }
  }
};

module.exports.run = () => {};

module.exports.handle = () => {};

module.exports.clear = () => {
  for (const id of Array.from(instances.keys())) {
    stop(id);
  }
};

module.exports.add = (id) => {
  stop(id);
  const entry = { timer: null, sunrise: null, sunset: null };
  instances.set(id, entry);
  loop(id, entry);
};
