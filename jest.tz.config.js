const base = require('./jest.config');

module.exports = {
  ...base,
  testMatch: ['<rootDir>/src/**/*.tz.test.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
};
