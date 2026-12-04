export default {
  test: {
    environment: "node",
    include: [new URL("./tls-fixture.test.ts", import.meta.url).pathname],
    maxWorkers: 1, minWorkers: 1, fileParallelism: false,
    testTimeout: 7000, hookTimeout: 7000,
  },
};
