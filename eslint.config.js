const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  { ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*', 'coverage/*'] },
  {
    // core/ is the reusable template: it must never depend on product/ or app/.
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(@/(product|app)(/|$)|(\\.{1,2}/)+([^/]+/)*(product|app)(/|$))',
              message: 'core/ is the reusable template and must not import product/ or app/.',
            },
          ],
        },
      ],
    },
  },
]);
