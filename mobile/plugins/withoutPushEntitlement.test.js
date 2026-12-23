const { withEntitlementsPlist } = require('expo/config-plugins');
const withoutPushEntitlement = require('./withoutPushEntitlement');

test('removes the push entitlement a later plugin adds', async () => {
  let config = { name: 'x', slug: 'x', ios: { bundleIdentifier: 'x.y' } };
  config = withoutPushEntitlement(config);
  config = withEntitlementsPlist(config, (c) => {
    c.modResults['aps-environment'] = 'development';
    c.modResults.other = true;
    return c;
  });
  let result;
  const { entitlements } = config.mods.ios;
  config.mods.ios = { entitlements: async (c) => (result = await entitlements({ ...c, modResults: {}, modRequest: { ...c.modRequest, nextMod: async (x) => x } })) };
  await config.mods.ios.entitlements({ ...config, modRequest: {} });
  expect(result.modResults).toEqual({ other: true });
});
