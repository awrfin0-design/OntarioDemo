// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  // build scripts run in Node; bake-textures also runs code inside the browser page where THREE is global
  { files: ['scripts/**/*.js'], languageOptions: { globals: { ...globals.node, THREE: 'readonly' } } },
  { ignores: ['dist/*', 'src/three/*.generated.*', 'src/audio/*.generated.*'] },
]);
