const base = {
  preset: 'jest-expo',
  // Reanimated 4 runs its JS implementation under Jest through this resolver.
  resolver: 'react-native-reanimated/jest/resolver',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@modules/(.*)$': '<rootDir>/modules/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};

module.exports = {
  ...base,
  // Time-zone tests need one jest run per zone: see `npm run test:tz`.
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/', '\\.tz\\.test\\.tsx?$'],
};
