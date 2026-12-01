import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PARAMS } from '../src/brink.js';
import { normalizeConfig } from '../src/config.js';
import { refresh, resetState, setFetch } from '../src/devices/ventilation.js';
import { VENTILATION_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createFakeBrink } from './fake-brink.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'secret' });
const widget = WIDGETS[VENTILATION_STATUS_WIDGET];
let portal;
let gladys;

beforeEach(() => {
  resetState();
  portal = createFakeBrink();
  setFetch(portal.fetch);
  gladys = createFakeGladys();
});

test('before any read the widget explains itself, in valid content', async () => {
  const content = await widget.get(gladys, { config });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the status content is valid and flags a dirty filter', async () => {
  await refresh(gladys, config);
  portal.values[PARAMS.FILTER_DIRTY] = 1;
  await refresh(gladys, config);
  const content = await widget.get(gladys, { config });
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(status.items.some((i) => i.color === 'warning'));
});

test('level buttons act on the unit and answer a short toast', async () => {
  await refresh(gladys, config);
  const buttons = (await widget.get(gladys, { config })).components.filter(
    (c) => c.type === 'button',
  );
  assert.equal(buttons.length, 4);
  const { action } = buttons[3];
  const toast = await widget.action(gladys, {
    actionKey: action.key,
    params: action.params,
    config,
  });
  assert.ok(toast.en.length <= 200);
  assert.deepEqual(portal.writes.at(-1), [PARAMS.VENTILATION_LEVEL, 3]);
});

test('an unknown widget action fails', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
