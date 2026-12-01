// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the same `key`; index.js
// registers each with `gladys.onSceneAction`. `fields` arrive resolved by the
// core. Throwing fails this action only. Never fire a scene event as a
// consequence of an action: a scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refresh, setLevel, setMode } from './devices/ventilation.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_ventilation_level(gladys, { fields, config }) {
    logger.info(`Scene action set_ventilation_level <- ${fields.device} = ${fields.level}`);
    await setLevel(gladys, config, fields.device, fields.level);
    return { level: Number(fields.level) };
  },

  async set_operating_mode(gladys, { fields, config }) {
    logger.info(`Scene action set_operating_mode <- ${fields.device} = ${fields.mode}`);
    await setMode(gladys, config, fields.device, fields.mode);
    return { mode: fields.mode };
  },

  async refresh_data(gladys, { config }) {
    logger.info('Scene action refresh_data');
    const read = await refresh(gladys, config);
    return { units: read.length };
  },
};
