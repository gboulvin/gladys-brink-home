import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PARAMS } from '../src/brink.js';
import { normalizeConfig } from '../src/config.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetState, setFetch } from '../src/devices/ventilation.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createFakeBrink } from './fake-brink.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'secret' });
let portal;
let gladys;
let deviceId;

beforeEach(async () => {
  resetState();
  portal = createFakeBrink();
  setFetch(portal.fetch);
  gladys = createFakeGladys();
  [{ external_id: deviceId }] = await buildDiscoveredDevices(gladys, config);
});

test('set_ventilation_level writes the level and returns it', async () => {
  const out = await SCENE_ACTIONS.set_ventilation_level(gladys, {
    fields: { device: deviceId, level: '2' },
    config,
  });
  assert.deepEqual(out, { level: 2 });
  assert.deepEqual(portal.writes.at(-1), [PARAMS.VENTILATION_LEVEL, 2]);
});

test('set_operating_mode writes the mode and returns it', async () => {
  const out = await SCENE_ACTIONS.set_operating_mode(gladys, {
    fields: { device: deviceId, mode: 'night' },
    config,
  });
  assert.deepEqual(out, { mode: 'night' });
  assert.deepEqual(portal.writes.at(-1), [PARAMS.OPERATING_MODE, 4]);
});

test('refresh_data reads the account and returns the unit count', async () => {
  assert.deepEqual(await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config }), { units: 1 });
});

test('a scene action on an unknown unit fails', async () => {
  await assert.rejects(
    SCENE_ACTIONS.set_ventilation_level(gladys, { fields: { device: 'nope', level: '1' }, config }),
  );
});
