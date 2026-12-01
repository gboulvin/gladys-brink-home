// -----------------------------------------------------------------------------
// Device type: BRINK VENTILATION UNIT. One Gladys device per unit of the
// account, polled through the Brink Home cloud.
//
// The module keeps the last snapshot of every unit: it detects the transitions
// that fire the scene triggers (never on the first read, so a restart does not
// replay old alerts), and feeds the dashboard widget.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { BrinkAuthError, LEVELS, MODES, MODE_KEYS, PARAMS, createClient } from '../brink.js';
import { hasCredentials } from '../config.js';

const logger = createLogger({ name: 'ventilation' });

export const DEVICE_TYPE = 'ventilation';

export const TRIGGERS = {
  FILTER_DIRTY: 'filter_dirty',
  ALERT_RAISED: 'alert_raised',
  GATEWAY_OFFLINE: 'gateway_offline',
};

// Writable features first, then the optional sensors (published only when the
// unit reports the parameter).
const CONTROLS = {
  level: 'level',
  mode: 'mode',
};
const SENSORS = [
  [
    'fresh_air_temperature',
    PARAMS.FRESH_AIR_TEMP,
    'TEMPERATURE_SENSOR',
    'DECIMAL',
    'CELSIUS',
    -40,
    60,
  ],
  ['supply_temperature', PARAMS.SUPPLY_TEMP, 'TEMPERATURE_SENSOR', 'DECIMAL', 'CELSIUS', -40, 60],
  ['exhaust_temperature', PARAMS.EXHAUST_TEMP, 'TEMPERATURE_SENSOR', 'DECIMAL', 'CELSIUS', -40, 60],
  ['humidity', PARAMS.HUMIDITY, 'HUMIDITY_SENSOR', 'DECIMAL', 'PERCENT', 0, 100],
  ['co2', PARAMS.CO2, 'CO2_SENSOR', 'INTEGER', 'PPM', 0, 5000],
  ['supply_flow', PARAMS.SUPPLY_FLOW, 'SPEED_SENSOR', 'DECIMAL', 'CUBIC_METER_PER_HOUR', 0, 1000],
  ['exhaust_flow', PARAMS.EXHAUST_FLOW, 'SPEED_SENSOR', 'DECIMAL', 'CUBIC_METER_PER_HOUR', 0, 1000],
  ['filter_days', PARAMS.FILTER_DAYS, 'COUNTER_SENSOR', 'INTEGER', 'DAYS', 0, 1000],
];

// Runtime state, replaced by tests through resetState().
let client = null;
let clientKey = '';
const units = new Map(); // external_id -> { systemId, serial, name }
const snapshots = new Map(); // external_id -> last snapshot

export function resetState() {
  client = null;
  clientKey = '';
  units.clear();
  snapshots.clear();
}

/** Tests inject a fake network here. */
let fetchImpl = fetch;
export function setFetch(impl) {
  fetchImpl = impl;
  client = null;
}

function getClient(config) {
  if (!hasCredentials(config)) {
    throw new Error('Brink Home credentials are not configured');
  }
  const key = `${config.username}\n${config.password}`;
  if (!client || key !== clientKey) {
    client = createClient({ fetchImpl, username: config.username, password: config.password });
    clientKey = key;
  }
  return client;
}

function buildDevice(gladys, system, values) {
  const platformId = system.serial ?? system.id; // the serial, never the label
  const ids = gladys.externalIds(DEVICE_TYPE, platformId);
  const features = [
    {
      name: 'Ventilation level',
      external_id: ids.feature(CONTROLS.level),
      category: DEVICE_FEATURE_CATEGORIES.FAN,
      type: DEVICE_FEATURE_TYPES.FAN.SPEED,
      min: LEVELS[0],
      max: LEVELS.at(-1),
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      name: 'Operating mode',
      external_id: ids.feature(CONTROLS.mode),
      category: DEVICE_FEATURE_CATEGORIES.FAN,
      type: DEVICE_FEATURE_TYPES.FAN.MODE,
      min: 0,
      max: MODE_KEYS.length - 1,
      read_only: false,
      has_feedback: true,
      keep_history: false,
    },
  ];
  for (const [key, param, category, type, unit, min, max] of SENSORS) {
    if (!values.has(param)) {
      continue;
    }
    features.push({
      name: key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()),
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES[category],
      type: DEVICE_FEATURE_TYPES.SENSOR[type],
      unit: DEVICE_FEATURE_UNITS[unit],
      min,
      max,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
  }
  units.set(ids.device, { systemId: system.id, serial: system.serial, name: system.name });
  return {
    name: system.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

/** Discovery: one device per unit of the account. */
export async function discover(gladys, config) {
  const api = getClient(config);
  const systems = await api.getSystems();
  const devices = [];
  for (const system of systems) {
    devices.push(buildDevice(gladys, system, await api.getValues(system.id)));
  }
  return devices;
}

async function unitOf(gladys, config, externalId) {
  if (!units.has(externalId)) {
    await discover(gladys, config);
  }
  const unit = units.get(externalId);
  if (!unit) {
    throw new Error(`Unknown Brink unit ${externalId}`);
  }
  return unit;
}

function snapshotOf(system, values) {
  return {
    name: system.name,
    gatewayOnline: system.gatewayOnline,
    level: values.get(PARAMS.VENTILATION_LEVEL) ?? null,
    mode: MODE_KEYS[values.get(PARAMS.OPERATING_MODE)] ?? null,
    filterDirty: (values.get(PARAMS.FILTER_DIRTY) ?? 0) > 0,
    filterDays: values.get(PARAMS.FILTER_DAYS) ?? null,
    alertCount: values.get(PARAMS.ALERT_COUNT) ?? 0,
  };
}

/** Fire one event per transition, compared to the previous read. */
async function fireTransitions(gladys, previous, next) {
  if (!previous) {
    return;
  }
  const base = { device: next.externalId, name: next.name };
  if (next.filterDirty && !previous.filterDirty) {
    await gladys.publishSceneEvent(TRIGGERS.FILTER_DIRTY, {
      ...base,
      filter_days: next.filterDays,
    });
  }
  if (next.alertCount > previous.alertCount) {
    await gladys.publishSceneEvent(TRIGGERS.ALERT_RAISED, {
      ...base,
      alert_count: next.alertCount,
    });
  }
  if (!next.gatewayOnline && previous.gatewayOnline) {
    await gladys.publishSceneEvent(TRIGGERS.GATEWAY_OFFLINE, base);
  }
}

async function reportStatus(gladys, ok, message) {
  await gladys.setConnectionStatus(ok, message).catch(() => {});
}

const AUTH_MESSAGE = {
  en: 'Brink Home refused the username or password.',
  fr: "Brink Home a refusé l'identifiant ou le mot de passe.",
  de: 'Brink Home hat den Benutzernamen oder das Passwort abgelehnt.',
  es: 'Brink Home rechazó el usuario o la contraseña.',
};
const OFFLINE_MESSAGE = {
  en: 'Brink Home cannot be reached, retrying.',
  fr: 'Brink Home est injoignable, nouvelle tentative.',
  de: 'Brink Home ist nicht erreichbar, neuer Versuch.',
  es: 'No se puede acceder a Brink Home, reintentando.',
};
const NO_CREDENTIALS_MESSAGE = {
  en: 'Enter your Brink Home username and password.',
  fr: 'Saisissez votre identifiant et mot de passe Brink Home.',
  de: 'Geben Sie Ihren Brink-Home-Benutzernamen und das Passwort ein.',
  es: 'Introduzca su usuario y contraseña de Brink Home.',
};

/** Read every unit, publish the states and the triggers. */
export async function refresh(gladys, config) {
  if (!hasCredentials(config)) {
    await reportStatus(gladys, false, NO_CREDENTIALS_MESSAGE);
    return [];
  }
  try {
    const api = getClient(config);
    const systems = await api.getSystems();
    const read = [];
    for (const system of systems) {
      const values = await api.getValues(system.id);
      const ids = gladys.externalIds(DEVICE_TYPE, system.serial ?? system.id);
      units.set(ids.device, { systemId: system.id, serial: system.serial, name: system.name });
      const states = [];
      const push = (key, state) =>
        state !== undefined && states.push({ device_feature_external_id: ids.feature(key), state });
      push(CONTROLS.level, values.get(PARAMS.VENTILATION_LEVEL));
      const mode = values.get(PARAMS.OPERATING_MODE);
      push(CONTROLS.mode, MODE_KEYS[mode] === undefined ? undefined : mode);
      for (const [key, param] of SENSORS) {
        push(key, values.get(param));
      }
      if (states.length > 0) {
        await gladys.publishStates(states);
      }
      const next = { ...snapshotOf(system, values), externalId: ids.device };
      const previous = snapshots.get(ids.device);
      snapshots.set(ids.device, next);
      await fireTransitions(gladys, previous, next);
      read.push(ids.device);
    }
    await reportStatus(gladys, true);
    return read;
  } catch (err) {
    logger.error('Brink Home read failed', err.message);
    await reportStatus(
      gladys,
      false,
      err instanceof BrinkAuthError ? AUTH_MESSAGE : OFFLINE_MESSAGE,
    );
    throw err;
  }
}

// --- Commands ------------------------------------------------------------------

/** Set the operating mode by key ('auto', 'manual'...). */
export async function setMode(gladys, config, externalId, modeKey) {
  if (!(modeKey in MODES)) {
    throw new Error(`Unknown operating mode "${modeKey}"`);
  }
  const unit = await unitOf(gladys, config, externalId);
  await getClient(config).setValue(unit.systemId, PARAMS.OPERATING_MODE, MODES[modeKey]);
  await gladys.publishStates([
    {
      device_feature_external_id: gladys
        .externalIds(DEVICE_TYPE, unit.serial ?? unit.systemId)
        .feature(CONTROLS.mode),
      state: MODES[modeKey],
    },
  ]);
}

/** Set the ventilation level (0 to 3): the unit must be in manual mode first. */
export async function setLevel(gladys, config, externalId, level) {
  const value = Number(level);
  if (!LEVELS.includes(value)) {
    throw new Error(`Ventilation level must be 0 to 3, got "${level}"`);
  }
  const unit = await unitOf(gladys, config, externalId);
  const api = getClient(config);
  const ids = gladys.externalIds(DEVICE_TYPE, unit.serial ?? unit.systemId);
  await api.setValue(unit.systemId, PARAMS.OPERATING_MODE, MODES.manual);
  await api.setValue(unit.systemId, PARAMS.VENTILATION_LEVEL, value);
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(CONTROLS.mode), state: MODES.manual },
    { device_feature_external_id: ids.feature(CONTROLS.level), state: value },
  ]);
}

/** Gladys writes a control feature. */
export async function onSetValue(gladys, { device, feature, value, config }) {
  const key = feature.external_id.split(':').at(-1);
  if (key === CONTROLS.level) {
    return setLevel(gladys, config, device.external_id, value);
  }
  if (key === CONTROLS.mode) {
    return setMode(gladys, config, device.external_id, MODE_KEYS[Number(value)]);
  }
  throw new Error(`Feature ${feature.external_id} is read-only`);
}

export const getSnapshots = () => new Map(snapshots);
export const firstUnitId = () => units.keys().next().value;

/** Manifest action: check the credentials and count the units. */
export async function testConnection(gladys, config) {
  if (!hasCredentials(config)) {
    return NO_CREDENTIALS_MESSAGE;
  }
  try {
    const systems = await getClient(config).getSystems();
    return {
      en: `Brink Home OK: ${systems.length} unit(s) found.`,
      fr: `Brink Home OK : ${systems.length} unité(s) trouvée(s).`,
      de: `Brink Home OK: ${systems.length} Gerät(e) gefunden.`,
      es: `Brink Home OK: ${systems.length} unidad(es) encontrada(s).`,
    };
  } catch (err) {
    return err instanceof BrinkAuthError ? AUTH_MESSAGE : OFFLINE_MESSAGE;
  }
}
