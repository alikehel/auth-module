// Runs before each test file. Every Vitest worker gets its own database, so test files can run in parallel.
const server = process.env.MONGODB_TEST_SERVER ?? "mongodb://127.0.0.1:27017";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = `${server}/auth-module-test-${process.env.VITEST_POOL_ID ?? "1"}`;
