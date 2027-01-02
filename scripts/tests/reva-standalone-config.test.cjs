const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const app = () => require('../../app.config')().expo;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('standalone build has Reva identity, independent updater, no OTA or Firebase', () => {
  const config = app();
  assert.equal(config.name, 'Reva by Rakesh');
  assert.equal(config.android.package, 'com.rakesh.reva');
  assert.equal(config.android.versionCode, 239);
  assert.equal(config.version, '5.8.7');
  assert.deepEqual(config.updates, {enabled: false});
  assert.equal(config.extra.hasFirebase, false);
  assert.equal(config.plugins.includes('./plugins/with-android-auto.js'), true);
  assert.equal(config.android.blockedPermissions.includes('android.permission.REQUEST_INSTALL_PACKAGES'), false);
  assert.equal(config.android.blockedPermissions.includes('com.google.android.gms.permission.AD_ID'), true);
  for (const name of ['app', 'analytics', 'crashlytics']) {
    assert.deepEqual(require('../../react-native.config').dependencies[`@react-native-firebase/${name}`].platforms, {
      android: null, ios: null,
    });
  }
});

test('distributed build points to its exact public source commit', () => {
  const previous = process.env.GITHUB_SHA;
  try {
    process.env.GITHUB_SHA = 'a'.repeat(40);
    assert.equal(app().extra.correspondingSourceUrl, 'https://github.com/Rakeshsah-dev/Reva/tree/' + 'a'.repeat(40));
  } finally {
    if (previous === undefined) delete process.env.GITHUB_SHA;
    else process.env.GITHUB_SHA = previous;
  }
  assert.match(read('src/screens/settings/About.tsx'), /Based on Vega, developed by Vega Org and its contributors\./);
  assert.match(read('src/screens/settings/About.tsx'), /correspondingSourceUrl/);
});

test('app routes only through verified Reva updater; car session is audio-only', () => {
  const startup = read('src/App.tsx');
  assert.match(startup, /useRevaStartupUpdate\(/);
  assert.doesNotMatch(startup, /checkAndEnforceMandatoryUpdate\(|checkStartupNotice\(|checkForOtaUpdate\(|checkLegacyPackageMigration\(/);
  const about = read('src/screens/settings/About.tsx');
  assert.match(about, /checkRevaUpdate\(\{manual: true\}\)/);
  const plugin = read('plugins/with-custom-native-modules.js');
  assert.match(plugin, /RevaUpdatePackage\(\)/);
  assert.match(plugin, /reva_update_paths\.xml/);
  assert.match(plugin, /android:exported': 'false'/);
  const auto = read('plugins/with-android-auto.js');
  assert.doesNotMatch(auto, /['"]android:distractionOptimized['"]\s*:\s*['"]true['"]/);
  assert.match(read('native-src/android/com/vega/VegaCarMediaService.kt'), /setTrackTypeDisabled\(C\.TRACK_TYPE_VIDEO, true\)/);
});
