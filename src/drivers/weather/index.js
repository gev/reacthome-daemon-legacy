const fetch = require("node-fetch");
const { CronJob } = require("cron");
const { get, set } = require("../../actions");
const { ACTION_SCRIPT_RUN, WEATHER } = require("../../constants");
// const { run } = require("../../controllers/service");
const mac = require("../../mac");
const { KEY, TIMEOUT, REQUEST_TIMEOUT } = require("./constants");
const { get, set } = require("../../../actions");

const instance = new Map();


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
    console.log (weather.weather[0].id, weather.main.temp);

    // set(id, )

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
