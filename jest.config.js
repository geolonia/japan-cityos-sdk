module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  testMatch: [
    '**/tests/**/*.test.ts',
  ],
  moduleNameMapper: {
    // ES モジュール専用のパッケージは Jest が exports から解決できないので、ファイルを直接指す
    '^@geolonia/maps-core$': '<rootDir>/node_modules/@geolonia/maps-core/dist/npm/index.js',
    '\\.css$': '<rootDir>/tests/__mocks__/styleMock.js',
  },
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json',
    },
  },
};
