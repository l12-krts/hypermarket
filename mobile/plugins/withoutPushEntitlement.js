// A free Apple ID cannot sign the push entitlement, and the app only uses local notifications.
// Keep this first in `plugins`: Expo runs the last plugin's change first, so the first one has the final word.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
