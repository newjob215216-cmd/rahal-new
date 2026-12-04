export default {
  test: {
    environment: "node",
    include: [new URL("./healthEvaluationDto.test.ts", import.meta.url).pathname,
      new URL("./healthPhaseExecutor.test.ts", import.meta.url).pathname,
      new URL("./healthTemporalActions.test.ts",import.meta.url).pathname,
      new URL("../../../rahal/tests/health-temporal-cache.test.ts",import.meta.url).pathname],
  },
};