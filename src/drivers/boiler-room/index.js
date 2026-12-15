const { get, set } = require("../../actions");
const service = require("../../controllers/service");
const {
  ACTION_SCRIPT_RUN,
  DHW,
  HEATING,
  TEMPERATURE,
} = require("../../constants");
const {
  TIMEOUT,
  BOILER_MODE,
  BOILER_RECIRCULATION,
  BOILER_SENSOR_IN,
  BOILER_SENSOR_OUT,
  BOILER_SENSOR_IN_1,
  BOILER_SENSOR_OUT_1,
  BOILER_SENSOR_IN_2,
  BOILER_SENSOR_OUT_2,
  BOILER_COOLANT_MIN_TEMP,
  BOILER_COOLANT_MAX_TEMP,
  BOILER_DEFAULT_SWITCH_DAYS,
  BOILER_CASCADE_DAYS,
  BOILER_DIFF_TEMP_START_BOOST,
  BOILER_DIFF_TEMP_STOP_BOOST,
  BOILER_CASCADE_ENABLED,
  BOILER_DEFAULT,
  BOILER_DEFAULT_SET_AT,
  BOILER_TURN_ON_1,
  BOILER_TURN_OFF_1,
  BOILER_TURN_ON_2,
  BOILER_TURN_OFF_2,
  DHW_SENSOR_RECIRCULATION,
  DHW_DIFF_START_RECIRCULATION,
  DHW_DIFF_STOP_RECIRCULATION,
  DHW_ON_START_HEAT_RECIRCULATION,
  DHW_ON_STOP_HEAT_RECIRCULATION,
  DIFF_START_DEFAULT,
  DIFF_STOP_DEFAULT,
  DIFF_MIN_GAP,
  DHW_COOLANT_TEMP,
  DHW_SENSOR_DOMESTIC,
  DHW_HYSTERESIS_DOMESTIC,
  DHW_ON_START_HEAT_DOMESTIC,
  DHW_ON_STOP_HEAT_DOMESTIC,
  DHW_ON_START_HEAT_DOMESTIC_1,
  DHW_ON_STOP_HEAT_DOMESTIC_1,
  DHW_ON_START_HEAT_DOMESTIC_2,
  DHW_ON_STOP_HEAT_DOMESTIC_2,
  HEATING_ON_START_HEAT,
  HEATING_THERMOSTAT,
  HEATING_HYSTERESIS,
  SETPOINT,
  MIN,
  MAX,
  COOLANT_MIN,
  COOLANT_MAX,
  CURVE_SENSOR_OUTDOOR,
  CURVE_OUTDOOR_TEMP_1,
  CURVE_COOLANT_TEMP_1,
  CURVE_OUTDOOR_TEMP_2,
  CURVE_COOLANT_TEMP_2,
  HEATING_ON_STOP_HEAT,
  HEATING_ON_START_HEAT_1,
  HEATING_ON_STOP_HEAT_1,
  HEATING_ON_START_HEAT_2,
  HEATING_ON_STOP_HEAT_2,
  HYSTERESIS_DEFAULT,
  HEATING_HYSTERESIS_DEFAULT,
  CURVE_FIXED,
  CURVE_SETPOINT_MIN,
  CURVE_SETPOINT_MAX,
} = require("./constants");

const instance = new Map();

const isNumber = (v) => typeof v === "number" && !Number.isNaN(v);

const line = (outdoor, coolant) => {
  if (!isNumber(outdoor) || !isNumber(coolant) || outdoor === CURVE_FIXED) {
    return null;
  }
  const k = (coolant - CURVE_FIXED) / (outdoor - CURVE_FIXED);
  return (x) => CURVE_FIXED + k * (x - CURVE_FIXED);
};

const coolantAt = (
  { outdoorTemp1, coolantTemp1, outdoorTemp2, coolantTemp2 },
  outdoor,
  setpoint,
) => {
  const low = line(outdoorTemp1, coolantTemp1);
  const high = line(outdoorTemp2, coolantTemp2);
  if (!low || !high || !isNumber(outdoor) || !isNumber(setpoint)) return null;
  const w =
    (setpoint - CURVE_SETPOINT_MIN) / (CURVE_SETPOINT_MAX - CURVE_SETPOINT_MIN);
  return (1 - w) * low(outdoor) + w * high(outdoor);
};

const runScript = (script) => {
  if (script) {
    service.run({ type: ACTION_SCRIPT_RUN, id: script });
  }
};

const getTemperature = (sensorId) => (get(sensorId) || {})[TEMPERATURE];

const getBoilerDiff = (dev, boilerNumber) => {
  const sensorIn =
    boilerNumber === 0
      ? dev[BOILER_SENSOR_IN_1] || dev[BOILER_SENSOR_IN]
      : dev[BOILER_SENSOR_IN_2];
  const sensorOut =
    boilerNumber === 0
      ? dev[BOILER_SENSOR_OUT_1] || dev[BOILER_SENSOR_OUT]
      : dev[BOILER_SENSOR_OUT_2];
  const tempIn = getTemperature(sensorIn);
  const tempOut = getTemperature(sensorOut);
  if (!isNumber(tempIn) || !isNumber(tempOut)) return null;
  return tempOut - tempIn;
};

const loop = (id) => {
  let prevStageIndex;
  let prevBoosterOn = false;
  let prevBoilerDefault;
  let prevSwitchDays;
  let prevCascadeEnabled;
  let boilerDefaultSetAt;
  const fn = async () => {
    const dev = get(id);
    if (!dev) {
      instance.delete(id);
      return;
    }
    try {
      const prevMode = dev[BOILER_MODE];
      const target = dev[DHW_COOLANT_TEMP];
      const temp = (get(dev[DHW_SENSOR_DOMESTIC]) || {})[TEMPERATURE];
      const hysteresis = isNumber(dev[DHW_HYSTERESIS_DOMESTIC])
        ? dev[DHW_HYSTERESIS_DOMESTIC]
        : HYSTERESIS_DEFAULT;

      // default mode is heating; switch to DHW when domestic water is colder
      // than target - hysteresis, and stay in DHW until it reaches target + hysteresis
      let mode = HEATING;
      if (isNumber(target) && isNumber(temp)) {
        if (
          temp < target - hysteresis ||
          (prevMode === DHW && temp < target + hysteresis)
        ) {
          mode = DHW;
        }
      }

      set(id, { [BOILER_MODE]: mode });

      if (mode === HEATING) {
        // max setpoint of the thermostats, coolant temperature from the heating curve
        const setpoints = (dev[HEATING_THERMOSTAT] || [])
          .map((t) => (get(t) || {}).setpoint)
          .filter(isNumber);
        const outdoor = (get(dev[CURVE_SENSOR_OUTDOOR]) || {})[TEMPERATURE];
        const coolantMin = isNumber(dev[BOILER_COOLANT_MIN_TEMP])
          ? dev[BOILER_COOLANT_MIN_TEMP]
          : COOLANT_MIN;
        const coolantMax = isNumber(dev[BOILER_COOLANT_MAX_TEMP])
          ? dev[BOILER_COOLANT_MAX_TEMP]
          : COOLANT_MAX;
        const calculated =
          setpoints.length > 0
            ? coolantAt(
                {
                  outdoorTemp1: dev[CURVE_OUTDOOR_TEMP_1],
                  coolantTemp1: dev[CURVE_COOLANT_TEMP_1],
                  outdoorTemp2: dev[CURVE_OUTDOOR_TEMP_2],
                  coolantTemp2: dev[CURVE_COOLANT_TEMP_2],
                },
                outdoor,
                Math.max(...setpoints),
              )
            : null;
        if (calculated !== null) {
          const limit = (value) =>
            Math.min(Math.max(value, coolantMin), coolantMax);
          const heatingHysteresis = isNumber(dev[HEATING_HYSTERESIS])
            ? dev[HEATING_HYSTERESIS]
            : HEATING_HYSTERESIS_DEFAULT;
          const coolant = limit(calculated);
          set(id, {
            [SETPOINT]: coolant,
            // min / max around the setpoint, limited by the boiler before writing
            [MIN]: limit(coolant - heatingHysteresis),
            [MAX]: limit(coolant + heatingHysteresis),
          });
        }
      }

      // boiler cascade: one active boiler, optional boost by inlet/outlet diff
      const cascadeEnabled = dev[BOILER_CASCADE_ENABLED] === true;
      const currentBoilerDefault = isNumber(dev[BOILER_DEFAULT])
        ? dev[BOILER_DEFAULT]
        : 0;
      if (prevBoilerDefault === undefined) {
        prevBoilerDefault = currentBoilerDefault;
        boilerDefaultSetAt = dev[BOILER_DEFAULT_SET_AT] || Date.now();
      }

      const switchDays = isNumber(dev[BOILER_DEFAULT_SWITCH_DAYS])
        ? dev[BOILER_DEFAULT_SWITCH_DAYS]
        : isNumber(dev[BOILER_CASCADE_DAYS])
          ? dev[BOILER_CASCADE_DAYS]
          : null;

      if (
        prevCascadeEnabled === undefined ||
        cascadeEnabled !== prevCascadeEnabled ||
        switchDays !== prevSwitchDays
      ) {
        boilerDefaultSetAt = Date.now();
        set(id, { [BOILER_DEFAULT_SET_AT]: boilerDefaultSetAt });
        prevCascadeEnabled = cascadeEnabled;
        prevSwitchDays = switchDays;
      }

      let activeBoiler;
      if (cascadeEnabled && isNumber(switchDays)) {
        if (currentBoilerDefault !== prevBoilerDefault) {
          // manual default change in studio
          activeBoiler = currentBoilerDefault;
        } else {
          activeBoiler =
            (currentBoilerDefault +
              Math.floor(
                (Date.now() - boilerDefaultSetAt) /
                  (switchDays * 24 * 60 * 60 * 1000),
              )) %
            2;
        }
      } else {
        activeBoiler = currentBoilerDefault;
      }

      if (cascadeEnabled && activeBoiler !== currentBoilerDefault) {
        // automatic cascade switch: sync default and reset timer
        boilerDefaultSetAt = Date.now();
        set(id, {
          [BOILER_DEFAULT]: activeBoiler,
          [BOILER_DEFAULT_SET_AT]: boilerDefaultSetAt,
        });
        prevBoilerDefault = activeBoiler;
      } else if (currentBoilerDefault !== prevBoilerDefault) {
        // manual default change: reset timer from new default
        boilerDefaultSetAt = Date.now();
        set(id, { [BOILER_DEFAULT_SET_AT]: boilerDefaultSetAt });
        prevBoilerDefault = currentBoilerDefault;
      }

      const activeDiff = getBoilerDiff(dev, activeBoiler);
      const startBoost = isNumber(dev[BOILER_DIFF_TEMP_START_BOOST])
        ? dev[BOILER_DIFF_TEMP_START_BOOST]
        : null;
      const stopBoost = isNumber(dev[BOILER_DIFF_TEMP_STOP_BOOST])
        ? dev[BOILER_DIFF_TEMP_STOP_BOOST]
        : null;

      let boosterOn = prevBoosterOn;
      if (
        cascadeEnabled &&
        isNumber(activeDiff) &&
        isNumber(startBoost) &&
        isNumber(stopBoost)
      ) {
        if (activeDiff > startBoost) {
          boosterOn = true;
        } else if (activeDiff < stopBoost) {
          boosterOn = false;
        }
      } else {
        boosterOn = false;
      }

      const boiler1Running = activeBoiler === 0 || boosterOn;
      const boiler2Running = activeBoiler === 1 || boosterOn;

      if (boiler1Running) {
        runScript(dev[BOILER_TURN_ON_1]);
      } else {
        runScript(dev[BOILER_TURN_OFF_1]);
      }

      if (boiler2Running) {
        runScript(dev[BOILER_TURN_ON_2]);
      } else {
        runScript(dev[BOILER_TURN_OFF_2]);
      }

      set(id, {
        boilerActiveBoiler: activeBoiler,
        boilerBoosterOn: boosterOn,
        boiler1Running,
        boiler2Running,
      });

      // modes compete: on a mode change stop the other mode first,
      // then start script of the current mode runs on every loop iteration
      const changed = mode !== prevMode;
      const stageIndex = activeBoiler;
      const stageChanged =
        prevStageIndex !== undefined && stageIndex !== prevStageIndex;
      const boosterChanged =
        prevBoosterOn !== undefined && boosterOn !== prevBoosterOn;

      const dhwStart0 =
        dev[DHW_ON_START_HEAT_DOMESTIC_1] || dev[DHW_ON_START_HEAT_DOMESTIC];
      const dhwStop0 =
        dev[DHW_ON_STOP_HEAT_DOMESTIC_1] || dev[DHW_ON_STOP_HEAT_DOMESTIC];
      const dhwStart1 = dev[DHW_ON_START_HEAT_DOMESTIC_2];
      const dhwStop1 = dev[DHW_ON_STOP_HEAT_DOMESTIC_2];
      const heatingStart0 =
        dev[HEATING_ON_START_HEAT_1] || dev[HEATING_ON_START_HEAT];
      const heatingStop0 =
        dev[HEATING_ON_STOP_HEAT_1] || dev[HEATING_ON_STOP_HEAT];
      const heatingStart1 = dev[HEATING_ON_START_HEAT_2];
      const heatingStop1 = dev[HEATING_ON_STOP_HEAT_2];

      const dhwStart = stageIndex === 0 ? dhwStart0 : dhwStart1;
      const dhwStop = stageIndex === 0 ? dhwStop0 : dhwStop1;
      const heatingStart = stageIndex === 0 ? heatingStart0 : heatingStart1;
      const heatingStop = stageIndex === 0 ? heatingStop0 : heatingStop1;

      const otherDhwStart = stageIndex === 0 ? dhwStart1 : dhwStart0;
      const otherDhwStop = stageIndex === 0 ? dhwStop1 : dhwStop0;
      const otherHeatingStart =
        stageIndex === 0 ? heatingStart1 : heatingStart0;
      const otherHeatingStop = stageIndex === 0 ? heatingStop1 : heatingStop0;

      const prevDhwStop = prevStageIndex === 0 ? dhwStop0 : dhwStop1;
      const prevHeatingStop =
        prevStageIndex === 0 ? heatingStop0 : heatingStop1;

      if (mode === DHW) {
        if (changed) {
          runScript(prevHeatingStop);
        } else if (stageChanged) {
          runScript(prevDhwStop);
        }
        runScript(dhwStart);
        if (boosterOn) {
          runScript(otherDhwStart);
        } else if (boosterChanged) {
          runScript(otherDhwStop);
        }
      } else {
        if (changed) {
          runScript(prevDhwStop);
        } else if (stageChanged) {
          runScript(prevHeatingStop);
        }
        runScript(heatingStart);
        if (boosterOn) {
          runScript(otherHeatingStart);
        } else if (boosterChanged) {
          runScript(otherHeatingStop);
        }
      }

      // recirculation is independent of the mode: start when recirculation sensor
      // is colder than domestic by more than diffStart, stop when the difference is less than diffStop
      const prevRecirculation = dev[BOILER_RECIRCULATION];
      const tempRecirculation = (get(dev[DHW_SENSOR_RECIRCULATION]) || {})[
        TEMPERATURE
      ];
      if (isNumber(temp) && isNumber(tempRecirculation)) {
        const diff = temp - tempRecirculation;
        const diffStop = isNumber(dev[DHW_DIFF_STOP_RECIRCULATION])
          ? dev[DHW_DIFF_STOP_RECIRCULATION]
          : DIFF_STOP_DEFAULT;
        let diffStart = isNumber(dev[DHW_DIFF_START_RECIRCULATION])
          ? dev[DHW_DIFF_START_RECIRCULATION]
          : DIFF_START_DEFAULT;
        // start must be above stop by at least DIFF_MIN_GAP, otherwise derive it from stop
        if (diffStart - diffStop < DIFF_MIN_GAP) {
          diffStart = diffStop + DIFF_MIN_GAP;
          // write the corrected value back so studio shows the real threshold
          set(id, { [DHW_DIFF_START_RECIRCULATION]: diffStart });
        }
        let recirculation = prevRecirculation;
        if (diff > diffStart) {
          recirculation = true;
        } else if (diff < diffStop) {
          recirculation = false;
        }
        set(id, { [BOILER_RECIRCULATION]: recirculation });
        // recirculation scripts run on every loop iteration for the current state
        runScript(
          recirculation && mode !== DHW
            ? dev[DHW_ON_START_HEAT_RECIRCULATION]
            : dev[DHW_ON_STOP_HEAT_RECIRCULATION],
        );
      }

      prevStageIndex = stageIndex;
      prevBoosterOn = boosterOn;
    } catch (e) {
      console.error(e);
    }
    instance.set(id, setTimeout(fn, TIMEOUT));
  };
  return fn;
};

module.exports.run = (action) => {
  const { id, type } = action;
};

module.exports.handle = (action) => {
  const { id, data } = action;
};

module.exports.clear = () => {
  for (const timer of instance.values()) {
    clearTimeout(timer);
  }
  instance.clear();
};

module.exports.add = (id) => {
  if (instance.has(id)) {
    clearTimeout(instance.get(id));
  }
  instance.set(id, setTimeout(loop(id), 30000));
};
