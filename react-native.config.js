const {
  PLAYSTORE_EXCLUDED_ANDROID_PACKAGES,
  resolveAutolinkIsPlayStore,
} = require('./plugins/distributionChannel');

const isAndroidPlayStore = resolveAutolinkIsPlayStore(__dirname);

const dependencies = {
  '@himanshu8443/react-native-apk-installer': {
    platforms: {
      ios: null,
      ...(isAndroidPlayStore ? {android: null} : {}),
    },
  },
  'react-native-fullscreen-chz': {platforms: {ios: null}},
};

// Keep upstream Firebase packages available for safe JS compatibility only.
// Neither Reva Android nor iOS builds link their native SDKs.
for (const name of ['app', 'analytics', 'crashlytics']) {
  dependencies[`@react-native-firebase/${name}`] = {
    platforms: {android: null, ios: null},
  };
}

if (isAndroidPlayStore) {
  for (const pkg of PLAYSTORE_EXCLUDED_ANDROID_PACKAGES) {
    dependencies[pkg] = {
      platforms: {
        ...(dependencies[pkg]?.platforms || {}),
        android: null,
      },
    };
  }
}

module.exports = {dependencies};
