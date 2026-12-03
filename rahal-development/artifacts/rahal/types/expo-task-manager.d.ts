declare module 'expo-task-manager' {
  export type TaskManagerTaskBody<T> = {
    data?: T;
    error?: Error | null;
    executionInfo?: { taskName: string; appState?: string };
  };
  export function defineTask<T>(
    taskName: string,
    taskExecutor: (body: TaskManagerTaskBody<T>) => Promise<void> | void,
  ): void;
}