// A fake Brink Home portal for the tests: a `fetch` replacement, no network.
import { PARAMS } from '../src/brink.js';

export function createFakeBrink(overrides = {}) {
  const portal = {
    password: 'secret',
    gatewayOnline: true,
    values: {
      [PARAMS.VENTILATION_LEVEL]: 1,
      [PARAMS.OPERATING_MODE]: 0,
      [PARAMS.FRESH_AIR_TEMP]: 4.5,
      [PARAMS.SUPPLY_TEMP]: 19,
      [PARAMS.HUMIDITY]: 45,
      [PARAMS.FILTER_DAYS]: 30,
      [PARAMS.FILTER_DIRTY]: 0,
      [PARAMS.ALERT_COUNT]: 0,
    },
    writes: [],
    calls: [],
    ...overrides,
  };
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  portal.fetch = async (url, init = {}) => {
    const { pathname } = new URL(url);
    portal.calls.push(`${init.method ?? 'GET'} ${pathname}`);
    if (pathname === '/connect/authorize') {
      const ok = init.body.get('password') === portal.password;
      return ok
        ? new Response(null, { status: 302, headers: { location: '/signin-callback?code=abc' } })
        : new Response(null, { status: 401 });
    }
    if (pathname === '/connect/token') {
      return json({ access_token: 'tok' });
    }
    if (init.headers?.authorization !== 'Bearer tok') {
      return new Response(null, { status: 401 });
    }
    if (pathname.endsWith('/systems')) {
      return json([
        { id: 42, serialNumber: 'SN-001', name: 'Flair 325', isOnline: portal.gatewayOnline },
      ]);
    }
    if (pathname.endsWith('/uidescription')) {
      return json({
        values: Object.entries(portal.values).map(([parameterId, value]) => ({
          parameterId,
          value,
        })),
      });
    }
    if (pathname.endsWith('/parameter-values')) {
      for (const { parameterId, value } of JSON.parse(init.body).values) {
        portal.writes.push([parameterId, value]);
        portal.values[parameterId] = value;
      }
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  };
  return portal;
}
