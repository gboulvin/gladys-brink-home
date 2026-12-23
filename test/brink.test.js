import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PARAMS, createClient } from '../src/brink.js';
import { normalizeConfig, hasCredentials } from '../src/config.js';
import { buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import {
  getSnapshots,
  onSetValue,
  refresh,
  resetState,
  setFetch,
  setLevel,
  setMode,
  testConnection,
} from '../src/devices/ventilation.js';
import { createFakeBrink } from './fake-brink.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'secret' });
let portal;
let gladys;

beforeEach(() => {
  resetState();
  portal = createFakeBrink();
  setFetch(portal.fetch);
  gladys = createFakeGladys();
});

test('config: defaults, minimum interval, credentials', () => {
  assert.equal(normalizeConfig().poll_frequency, 120);
  assert.equal(normalizeConfig({ poll_frequency: '10' }).poll_frequency, 60);
  assert.equal(hasCredentials(normalizeConfig()), false);
  assert.equal(hasCredentials(config), true);
});

test('discovery: one device per unit, keyed on the serial, only reported sensors', async () => {
  const [device] = await buildDiscoveredDevices(gladys, config);
  assert.equal(device.external_id, gladys.externalIds('ventilation', 'SN-001').device);
  const keys = device.features.map((f) => f.external_id.split(':').at(-1));
  assert.deepEqual(keys, [
    'level',
    'mode',
    'fresh_air_temperature',
    'supply_temperature',
    'humidity',
    'filter_days',
  ]);
  for (const f of device.features) {
    for (const field of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[field], undefined, `${f.external_id} lacks ${field}`);
    }
  }
});

test('refresh publishes states and a healthy connection status, without a first event', async () => {
  await refresh(gladys, config);
  assert.ok(gladys.fake.states.some((s) => s.state === 4.5));
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read replays nothing');
});

test('triggers fire once per transition', async () => {
  await refresh(gladys, config);
  portal.values[PARAMS.FILTER_DIRTY] = 1;
  portal.values[PARAMS.ALERT_COUNT] = 2;
  portal.gatewayOnline = false;
  await refresh(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['filter_dirty', 'alert_raised', 'gateway_offline'],
  );
  assert.equal(gladys.fake.sceneEvents[1].data.alert_count, 2);
  await refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 3, 'unchanged state fires nothing');
});

test('a wrong password reports a distinct status and the secret is never logged', async () => {
  const bad = normalizeConfig({ username: 'me@example.com', password: 'wrong' });
  await assert.rejects(refresh(gladys, bad));
  assert.match(gladys.fake.connectionStatus.message.en, /username or password/);
  assert.equal(JSON.stringify(gladys.fake.requests).includes('wrong'), false);
});

test('missing credentials are reported without any network call', async () => {
  await refresh(gladys, normalizeConfig());
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.equal(portal.calls.length, 0);
});

test('setLevel switches to manual first, then writes the level', async () => {
  await refresh(gladys, config);
  const [device] = await buildDiscoveredDevices(gladys, config);
  await setLevel(gladys, config, device.external_id, 3);
  assert.deepEqual(portal.writes, [
    [PARAMS.OPERATING_MODE, 1],
    [PARAMS.VENTILATION_LEVEL, 3],
  ]);
  await assert.rejects(setLevel(gladys, config, device.external_id, 9), /0 to 3/);
});

test('setMode and onSetValue write the mode', async () => {
  const [device] = await buildDiscoveredDevices(gladys, config);
  await setMode(gladys, config, device.external_id, 'party');
  assert.deepEqual(portal.writes.at(-1), [PARAMS.OPERATING_MODE, 3]);
  await assert.rejects(setMode(gladys, config, device.external_id, 'bogus'), /Unknown/);
  const feature = device.features.find((f) => f.external_id.endsWith(':level'));
  await onSetValue(gladys, { device, feature, value: 2, config });
  assert.deepEqual(portal.writes.at(-1), [PARAMS.VENTILATION_LEVEL, 2]);
  const sensor = device.features.find((f) => f.external_id.endsWith(':humidity'));
  await assert.rejects(onSetValue(gladys, { device, feature: sensor, value: 1, config }));
});

test('the poller reads once per user interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const poll = createPoller();
  assert.equal(await poll(gladys, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, config), false);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, config), true);
});

test('testConnection answers in the four languages', async () => {
  const ok = await testConnection(gladys, config);
  assert.match(ok.fr, /1 unité/);
  const bad = await testConnection(gladys, normalizeConfig({ username: 'a', password: 'b' }));
  assert.ok(bad.de && bad.es);
  assert.equal(getSnapshots().size, 0);
});

test('every Brink Home request carries a deadline', async () => {
  const signals = [];
  const client = createClient({
    fetchImpl: (url, init = {}) => {
      signals.push(init.signal);
      return portal.fetch(url, init);
    },
    username: 'me@example.com',
    password: 'secret',
  });
  await client.getValues('42');
  await client.setValue('42', PARAMS.VENTILATION_LEVEL, 2);
  assert.equal(signals.length, 4); // authorize, token, read, write
  for (const signal of signals) {
    assert.ok(signal instanceof AbortSignal);
  }
});
