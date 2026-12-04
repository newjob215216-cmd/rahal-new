export default {
  test: {
    environment: "node",
    include: [new URL("./implementation.test.ts", import.meta.url).pathname],
    maxWorkers: 1, minWorkers: 1, fileParallelism: false,
    testTimeout: 5000,
  },
};
