// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. Handlers are
// registered BEFORE connect(); the logic lives in src/.
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { onSetValue, refresh, testConnection } from './src/devices/ventilation.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

async function publishDevices() {
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the Brink units');
  await publishDevices();
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // Throwing acks the command as failed.
  await onSetValue(gladys, { device, feature, value, config });
});

// One cloud read refreshes the whole account: the poller paces it by the
// user's `poll_frequency`, whichever unit Gladys polls.
const poll = createPoller();
gladys.onPoll(async () => {
  await poll(gladys, config);
});

gladys.onAction('test_connection', () => testConnection(gladys, config));

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, config }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await refresh(gladys, config).catch((err) => logger.error('Refresh failed', err.message));
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    if (config.username && config.password) {
      await publishDevices().catch((err) => logger.error('Publishing failed', err.message));
    }
    await refresh(gladys, config).catch((err) => logger.error('First read failed', err.message));
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Brink Home integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
