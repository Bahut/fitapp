// Menyesuaikan app.json project Expo supaya bisa dibuild jadi APK.
// Pemakaian: node patch-app-json.js <path-ke-app.json> [--garmin]
const fs = require('fs');

const file = process.argv[2];
const garmin = process.argv.includes('--garmin');
if (!file || !fs.existsSync(file)) {
  console.error('app.json tidak ditemukan:', file);
  process.exit(1);
}

const j = JSON.parse(fs.readFileSync(file, 'utf8'));
const e = j.expo || (j.expo = {});

e.name = 'FitApp';
e.slug = e.slug || 'fitapp';
e.userInterfaceStyle = 'dark';
e.android = { ...(e.android || {}), package: 'com.fitapp.personal' };

const plugins = Array.isArray(e.plugins) ? e.plugins : [];
const has = (name) => plugins.some((p) => (Array.isArray(p) ? p[0] : p) === name);
const add = (name, opts) => {
  if (!has(name)) plugins.push(opts ? [name, opts] : name);
};

add('expo-location', { locationWhenInUsePermission: 'FitApp memakai lokasi untuk merekam rute lari, sepeda, dan jalan.' });
add('expo-image-picker', {
  cameraPermission: 'FitApp memakai kamera untuk memotret makanan.',
  photosPermission: 'FitApp memakai foto untuk menganalisis makanan.',
});
if (garmin) {
  add('react-native-health-connect');
  add('expo-build-properties', { android: { minSdkVersion: 26 } });
}
e.plugins = plugins;

fs.writeFileSync(file, JSON.stringify(j, null, 2) + '\n');
console.log('app.json diperbarui' + (garmin ? ' (dengan Health Connect/Garmin)' : ''));
