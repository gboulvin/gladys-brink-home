// -----------------------------------------------------------------------------
// Dashboard widget `ventilation_status`: gateway, level, mode, filter, alerts,
// and buttons to pick a level. Declarative content, rendered by the core (see
// the SDK README). Buttons carry their `params` here; the handler never reads
// user input.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { LEVELS } from './brink.js';
import { getSnapshots, setLevel } from './devices/ventilation.js';

const logger = createLogger({ name: 'widgets' });

export const VENTILATION_STATUS_WIDGET = 'ventilation_status';

const MODE_LABELS = {
  auto: { en: 'Automatic', fr: 'Automatique', de: 'Automatisch', es: 'Automático' },
  manual: { en: 'Manual', fr: 'Manuel', de: 'Manuell', es: 'Manual' },
  holiday: { en: 'Holiday', fr: 'Vacances', de: 'Urlaub', es: 'Vacaciones' },
  party: { en: 'Party', fr: 'Fête', de: 'Party', es: 'Fiesta' },
  night: { en: 'Night', fr: 'Nuit', de: 'Nacht', es: 'Noche' },
};
// Action keys must be unique in a content: one per level button.
const LEVEL_ACTION_PREFIX = 'set_level_';
const UNKNOWN = { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' };

const statusItems = (snap) => [
  {
    label: { en: 'Gateway', fr: 'Passerelle', de: 'Gateway', es: 'Pasarela' },
    icon: 'wifi',
    value: snap.gatewayOnline
      ? { en: 'Online', fr: 'En ligne', de: 'Online', es: 'En línea' }
      : { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
    color: snap.gatewayOnline ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
  },
  {
    label: { en: 'Level', fr: 'Niveau', de: 'Stufe', es: 'Nivel' },
    icon: 'wind',
    value: snap.level === null ? UNKNOWN : String(snap.level),
    color: WIDGET_COLORS.PRIMARY,
  },
  {
    label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
    icon: 'settings',
    value: MODE_LABELS[snap.mode] ?? UNKNOWN,
    color: WIDGET_COLORS.NEUTRAL,
  },
  {
    label: { en: 'Filter', fr: 'Filtre', de: 'Filter', es: 'Filtro' },
    icon: 'filter',
    value: snap.filterDirty
      ? { en: 'To replace', fr: 'À changer', de: 'Wechseln', es: 'Cambiar' }
      : { en: 'OK', fr: 'OK', de: 'OK', es: 'OK' },
    color: snap.filterDirty ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
  },
  {
    label: { en: 'Alerts', fr: 'Alertes', de: 'Warnungen', es: 'Alertas' },
    icon: 'alert-triangle',
    value: String(snap.alertCount),
    color: snap.alertCount > 0 ? WIDGET_COLORS.DANGER : WIDGET_COLORS.SUCCESS,
  },
];

export const WIDGETS = {
  [VENTILATION_STATUS_WIDGET]: {
    async get() {
      logger.debug(`onWidgetGet <- ${VENTILATION_STATUS_WIDGET}`);
      const [externalId, snap] = [...getSnapshots()][0] ?? [];
      if (!snap) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'No data yet: check the Brink Home configuration.',
                fr: 'Pas encore de données : vérifiez la configuration Brink Home.',
                de: 'Noch keine Daten: Brink-Home-Konfiguration prüfen.',
                es: 'Aún no hay datos: revise la configuración de Brink Home.',
              },
            },
          ],
        };
      }
      return {
        ttl_seconds: 120,
        components: [
          { type: 'status', items: statusItems(snap) },
          ...LEVELS.map((level) => ({
            type: 'button',
            label: {
              en: `Level ${level}`,
              fr: `Niveau ${level}`,
              de: `Stufe ${level}`,
              es: `Nivel ${level}`,
            },
            icon: 'wind',
            style: level === snap.level ? 'primary' : 'secondary',
            action: { key: `${LEVEL_ACTION_PREFIX}${level}`, params: { device: externalId } },
          })),
        ],
      };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${VENTILATION_STATUS_WIDGET}.${actionKey}`);
      const level = Number(actionKey.replace(LEVEL_ACTION_PREFIX, ''));
      if (actionKey.startsWith(LEVEL_ACTION_PREFIX) && LEVELS.includes(level)) {
        await setLevel(gladys, config, params.device, level);
        return {
          en: `Level ${level} set.`,
          fr: `Niveau ${level} appliqué.`,
          de: `Stufe ${level} eingestellt.`,
          es: `Nivel ${level} aplicado.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
