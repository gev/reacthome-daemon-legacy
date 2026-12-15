module.exports.TIMEOUT = 30000;

module.exports.COOLANT_MIN = 30;
module.exports.COOLANT_MAX = 80;

// Heating curve: line through the fixed point (20, 20) and a second point,
// two lines for setpoints 10 and 40 °C, linear interpolation in between.
module.exports.CURVE_FIXED = 20;
module.exports.CURVE_SETPOINT_MIN = 10;
module.exports.CURVE_SETPOINT_MAX = 40;

// Fields in studio, all stored in the main card <id>.
// Boiler
module.exports.BOILER_SENSOR_IN = "boilerSensorIn"; // legacy
module.exports.BOILER_SENSOR_OUT = "boilerSensorOut"; // legacy
module.exports.BOILER_SENSOR_IN_1 = "boilerSensorIn1";
module.exports.BOILER_SENSOR_OUT_1 = "boilerSensorOut1";
module.exports.BOILER_SENSOR_IN_2 = "boilerSensorIn2";
module.exports.BOILER_SENSOR_OUT_2 = "boilerSensorOut2";
module.exports.BOILER_COOLANT_MIN_TEMP = "boilerCoolantMinTemp";
module.exports.BOILER_COOLANT_MAX_TEMP = "boilerCoolantMaxTemp";
module.exports.BOILER_DEFAULT_SWITCH_DAYS = "boilerDefaultSwitchDays";
module.exports.BOILER_CASCADE_DAYS = "boilerCascadeDays"; // legacy
module.exports.BOILER_DIFF_TEMP_START_BOOST = "boilerDiffTempStartBoost";
module.exports.BOILER_DIFF_TEMP_STOP_BOOST = "boilerDiffTempStopBoost";
module.exports.BOILER_CASCADE_ENABLED = "boilerCascadeEnabled";
module.exports.BOILER_DEFAULT = "boilerDefault";
module.exports.BOILER_DEFAULT_SET_AT = "boilerDefaultSetAt";
module.exports.BOILER_TURN_ON_1 = "boilerTurnOn1";
module.exports.BOILER_TURN_OFF_1 = "boilerTurnOff1";
module.exports.BOILER_TURN_ON_2 = "boilerTurnOn2";
module.exports.BOILER_TURN_OFF_2 = "boilerTurnOff2";
module.exports.BOILER_MODE = "boilerMode"; // written by server
module.exports.BOILER_RECIRCULATION = "boilerRecirculation"; // written by server

// DHW
module.exports.DHW_COOLANT_TEMP = "dhwCoolantTemp";
module.exports.DHW_SENSOR_DOMESTIC = "dhwSensorDomestic";
module.exports.DHW_HYSTERESIS_DOMESTIC = "dhwHysteresisDomestic";
module.exports.DHW_ON_START_HEAT_DOMESTIC = "dhwOnStartHeatDomestic"; // legacy
module.exports.DHW_ON_STOP_HEAT_DOMESTIC = "dhwOnStopHeatDomestic"; // legacy
module.exports.DHW_ON_START_HEAT_DOMESTIC_1 = "dhwOnStartHeatDomestic1";
module.exports.DHW_ON_STOP_HEAT_DOMESTIC_1 = "dhwOnStopHeatDomestic1";
module.exports.DHW_ON_START_HEAT_DOMESTIC_2 = "dhwOnStartHeatDomestic2";
module.exports.DHW_ON_STOP_HEAT_DOMESTIC_2 = "dhwOnStopHeatDomestic2";
module.exports.DHW_SENSOR_RECIRCULATION = "dhwSensorRecirculation";
module.exports.DHW_DIFF_START_RECIRCULATION = "dhwDiffStartRecirculation";
module.exports.DHW_DIFF_STOP_RECIRCULATION = "dhwDiffStopRecirculation";
module.exports.DHW_ON_START_HEAT_RECIRCULATION = "dhwOnStartHeatRecirculation";
module.exports.DHW_ON_STOP_HEAT_RECIRCULATION = "dhwOnStopHeatRecirculation";

// Heating
module.exports.HEATING_THERMOSTAT = "heatingThermostat";
module.exports.HEATING_HYSTERESIS = "heatingHysteresis";
module.exports.SETPOINT = "setpoint"; // written by server
module.exports.MIN = "min"; // written by server
module.exports.MAX = "max"; // written by server
module.exports.HEATING_ON_START_HEAT = "heatingOnStartHeat"; // legacy
module.exports.HEATING_ON_STOP_HEAT = "heatingOnStopHeat"; // legacy
module.exports.HEATING_ON_START_HEAT_1 = "heatingOnStartHeat1";
module.exports.HEATING_ON_STOP_HEAT_1 = "heatingOnStopHeat1";
module.exports.HEATING_ON_START_HEAT_2 = "heatingOnStartHeat2";
module.exports.HEATING_ON_STOP_HEAT_2 = "heatingOnStopHeat2";

// Curve
module.exports.CURVE_SENSOR_OUTDOOR = "curveSensorOutdoor";
module.exports.CURVE_OUTDOOR_TEMP_1 = "curveOutdoorTemp1";
module.exports.CURVE_COOLANT_TEMP_1 = "curveCoolantTemp1";
module.exports.CURVE_OUTDOOR_TEMP_2 = "curveOutdoorTemp2";
module.exports.CURVE_COOLANT_TEMP_2 = "curveCoolantTemp2";

module.exports.HYSTERESIS_DEFAULT = 3;
module.exports.HEATING_HYSTERESIS_DEFAULT = 5;
module.exports.DIFF_START_DEFAULT = 10;
module.exports.DIFF_STOP_DEFAULT = 5;
module.exports.DIFF_MIN_GAP = 2; // diffStart must be greater than diffStop at least by this value
