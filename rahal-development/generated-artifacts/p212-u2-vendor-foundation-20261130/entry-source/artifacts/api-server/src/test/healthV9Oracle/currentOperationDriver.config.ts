import native from "../../../../../docs/health-v9-native-qualification/native.vitest.config";
export default {
  ...native,
  test: { ...native.test,
    include: [new URL("./currentOperationDriver.test.ts", import.meta.url).pathname],
    testTimeout: 150000, hookTimeout: 150000,
  },
};
