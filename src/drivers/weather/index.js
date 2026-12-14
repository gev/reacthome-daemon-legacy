const fetch = require("node-fetch");
const { CronJob } = require("cron");
const { get, set } = require("../../actions");
const { ACTION_SCRIPT_RUN, WEATHER, CLEAR, CLOUDS, DRIZZLE, RAIN, SNOW, THUNDERSTORM } = require("../../constants");
// const { run } = require("../../controllers/service");
const mac = require("../../mac");
const { KEY, TIMEOUT, REQUEST_TIMEOUT } = require("./constants");

const instance = new Map();

const getCondition = (weatherId) => {
  if (weatherId >= 200 && weatherId < 300) return THUNDERSTORM;
  if (weatherId >= 300 && weatherId < 400) return DRIZZLE;
  if (weatherId >= 500 && weatherId < 600) return RAIN;
  if (weatherId >= 600 && weatherId < 700) return SNOW;
  if (weatherId === 800) return CLEAR;
  if (weatherId > 800 && weatherId < 900) return CLOUDS;
};

const getWeatherFromProject = () => {
  const { project } = get(mac()) || {};
  if (!project) return {};
  return (get(project) || {})[WEATHER] || {};
}


const loop = (id) => async () => {
  const dev = get(id);
  if (!dev) {
    instance.delete(id);
    return;
  }
  try {
    const weather = getWeatherFromProject();
    const weather_id = weather.weather[0].id;
    set(id, {weather_id, temperature: weather.main.temp, condition: getCondition(weather_id)});
  } catch (e) {
    console.error(e);
  }
  instance.set(id, setTimeout(loop(id), TIMEOUT));
};

module.exports.run = () => { };

module.exports.handle = () => { };


module.exports.clear = () => {
  for (const i of instance.values()) {
    clearTimeout(i);
  }
  instance.clear();
}

module.exports.add = (id) => {
  if (instance.has(id)) {
    clearTimeout(instance.get(id))
  }
  instance.set(id, setTimeout(loop(id), TIMEOUT));
};
