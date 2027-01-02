const fs = require('fs');
const path = require('path');
const {version: appVersion} = require('./package.json');
const {
  PLAYSTORE_BLOCKED_PERMISSIONS,
  UNIVERSAL_BLOCKED_PERMISSIONS,
  resolveDistributionChannel,
} = require('./plugins/distributionChannel');

const androidGoogleServicesFile = './google-services.json';
const iosGoogleServicesFile = './GoogleService-Info.plist';
const hasAndroidGoogleServices = fs.existsSync(
  path.resolve(__dirname, androidGoogleServicesFile),
);
const hasIosGooglePlist = fs.existsSync(
  path.resolve(__dirname, iosGoogleServicesFile),
);
const tmdbApiKey =
  process.env.TMDB_API_KEY || process.env.EXPO_PUBLIC_TMDB_API_KEY || '';
const traktClientId =
  process.env.TRAKT_CLIENT_ID || process.env.EXPO_PUBLIC_TRAKT_CLIENT_ID || '';
const proxyApiUrl =
  process.env.PROXY_API_URL ||
  process.env.EXPO_PUBLIC_PROXY_API_URL ||
  process.env.META_PROXY_URL ||
  '';

module.exports = () => {
  const {isPlayStore: IS_PLAYSTORE, channel: DISTRIBUTION_CHANNEL} =
    resolveDistributionChannel();
  const IS_TV = process.env.EXPO_TV === '1' || process.env.APP_VARIANT === 'tv';
  const HAS_FIREBASE = false; // Reva does not enable upstream Firebase.
  const PACKAGE_NAME = 'com.rakesh.reva';
  const APP_SCHEME = 'reva';
  const plugins = [
    './plugins/with-custom-native-modules.js',
    './plugins/with-android-auto.js',
    './plugins/with-distribution-channel.js',
    './plugins/with-ios-port.js',
      [
        'expo-camera',
        {
          cameraPermission: 'Allow Reva to scan receiver QR codes.',
          recordAudioAndroid: false,
        },
      ],
    './plugins/android-native-config.js',
    './plugins/with-display-density.js',
    './plugins/with-saf-copy-module.js',
    './plugins/with-uri-permission-module.js',
    './plugins/with-proguard-rules.js',
    './plugins/with-jvm-args.js',
    './plugins/with-android-notification-icons.js',
    './plugins/with-notifee-service.js',
    './plugins/with-android-release-gradle.js',
    './plugins/with-native-scroll-performance.js',
    './plugins/with-android-signing.js',
    './plugins/with-android-okhttp.js',
    ...(HAS_FIREBASE ? ['@react-native-firebase/app'] : []),
    ...(HAS_FIREBASE ? ['@react-native-firebase/crashlytics'] : []),
    [
      'react-native-video',
      {
        enableNotificationControls: true,
        enableBackgroundAudio: true,
        enableAndroidPictureInPicture: true,
        androidExtensions: {
          useExoplayerRtsp: false,
          useExoplayerSmoothStreaming: true,
          useExoplayerHls: true,
          useExoplayerDash: true,
        },
      },
    ],
    [
      'react-native-google-cast',
      {
        // Avoid unreviewed SDK upgrades requiring a newer compileSdk/AGP/Kotlin.
        androidPlayServicesCastFrameworkVersion: '22.3.1',
        expandedController: true,
      },
    ],
    'react-native-edge-to-edge',
    // Manifest mods execute in reverse order: configure TV before moving its
    // launcher intent onto the color aliases.
    './plugins/with-dynamic-launcher-splash.js',
    [
      'react-native-bootsplash',
      {
        assetsDir: 'assets/bootsplash',
        android: {
          parentTheme: 'EdgeToEdge',
        },
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // libtorrent4j's native library is built for API 28 and calls libc
          // functions (getentropy, aligned_alloc) missing before Android 9.
          minSdkVersion: 28,
          usePrecompiledHeaders: true,
          // ByeDPI and WARP run bundled binaries from nativeLibraryDir, so the
          // .so files must be extracted on install.
          useLegacyPackaging: true,
          extraMavenRepos: [
            '../../node_modules/@notifee/react-native/android/libs',
          ],
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          splits: {
            abi: {
              enable: true,
              reset: false,
              include: ['armeabi-v7a', 'arm64-v8a'],
              universalApk: true,
            },
          },
          buildVariants: {
            release: {
              splits: {
                abi: {
                  enable: true,
                  reset: false,
                  include: ['armeabi-v7a', 'arm64-v8a'],
                },
              },
            },
            debug: {minifyEnabled: false, debuggable: true},
          },
        },
        ios: {deploymentTarget: '26.0', ...(HAS_FIREBASE && hasIosGooglePlist ? {useFrameworks: 'static'} : {})},
      },
    ],

    'expo-font',
    'expo-status-bar',
    ...(IS_TV
      ? [
          [
            '@react-native-tvos/config-tv',
            {
              isTV: true,
              androidTVBanner: './assets/tv-banner.png',
            },
          ],
        ]
      : []),
  ];
  return {
    expo: {
      name: 'Reva by Rakesh',
      scheme: [APP_SCHEME, 'vega-cast'],
      displayName: 'Reva by Rakesh',
      jsEngine: 'hermes',
      newArchEnabled: true,
      autolinking: {exclude: ['expo-splash-screen']},
      plugins,
      slug: 'reva',
      icon: './assets/reva/icon.png',
      version: appVersion,
      updates: {enabled: false},
      userInterfaceStyle: 'automatic',
      experiments: {
        reactCompiler: true,
      },
      android: {
        ...(HAS_FIREBASE && hasAndroidGoogleServices
          ? {googleServicesFile: androidGoogleServicesFile}
          : {}),
        package: PACKAGE_NAME,
        versionCode: 239,
        permissions: [
          'FOREGROUND_SERVICE',
          'FOREGROUND_SERVICE_DATA_SYNC',
          'FOREGROUND_SERVICE_MEDIA_PLAYBACK',
          'ACCESS_NETWORK_STATE',
          'ACCESS_WIFI_STATE',
          'CHANGE_WIFI_MULTICAST_STATE',
          'INTERNET',
          'WAKE_LOCK',
          'POST_NOTIFICATIONS',
          ...(!IS_PLAYSTORE
            ? ['WRITE_SETTINGS', 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS']
            : ['com.android.vending.BILLING']),
        ],
        blockedPermissions: [
          ...UNIVERSAL_BLOCKED_PERMISSIONS,
          'android.permission.SYSTEM_ALERT_WINDOW',
          'android.permission.ACCESS_ADSERVICES_AD_ID',
          'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
          'com.google.android.gms.permission.AD_ID',
          ...(IS_PLAYSTORE ? PLAYSTORE_BLOCKED_PERMISSIONS : []),
        ],
        queries: [
          {action: 'VIEW', data: {scheme: 'http'}},
          {action: 'VIEW', data: {scheme: 'https'}},
          {action: 'VIEW', data: {scheme: 'vlc'}},
        ],
        allowBackup: true,
        adaptiveIcon: {
          foregroundImage: './assets/reva/adaptive-icon.png',
          backgroundColor: '#000000',
        },
        launchMode: 'singleTask',
        supportsPictureInPicture: true,
      },
      ios: {
        bundleIdentifier: 'com.rakesh.reva',
        buildNumber: process.env.IOS_BUILD_NUMBER || '1',
        supportsTablet: true,
        icon: './assets/ios/icon.png',
        ...(HAS_FIREBASE && hasIosGooglePlist
          ? {googleServicesFile: iosGoogleServicesFile}
          : {}),
      },
      platforms: ['ios', 'android'],
      extra: {
        vegaCastServiceUrl:
          process.env.VEGA_CAST_SERVICE_URL ||
          'https://cast.vega-app.in/vega-cast/v1',
        // Optional STUN/TURN servers. Use short-lived TURN credentials in builds;
        // never commit a permanent relay secret. Empty means same-LAN ICE only.
        vegaCastIceServers: JSON.parse(
          process.env.VEGA_CAST_ICE_SERVERS || '[]',
        ),
        eas: {
          projectId:
            process.env.EAS_PROJECT_ID ||
            '40d98354-d3c8-4616-ab2e-70d9c297091f',
        },
        hasFirebase: HAS_FIREBASE,
        isPlayStore: IS_PLAYSTORE,
        distributionChannel: DISTRIBUTION_CHANNEL,
        startupNoticeBuild: DISTRIBUTION_CHANNEL,
        isTV: IS_TV,
        tmdbApiKey,
        malClientId: process.env.MAL_CLIENT_ID,
        anilistClientId: process.env.ANILIST_CLIENT_ID,
        traktClientId,
        proxyApiUrl,
        buildCommitSha: process.env.GITHUB_SHA || '',
        correspondingSourceUrl: 'https://github.com/Rakeshsah-dev/Reva/tree/' + (/^[a-f0-9]{40}$/i.test(process.env.GITHUB_SHA || '') ? process.env.GITHUB_SHA : 'reva-upstream-587'),
      },
    },
  };
};
