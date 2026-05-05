module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'], // Vai procurar qualquer ficheiro que termine em .test.ts
  clearMocks: true,
};