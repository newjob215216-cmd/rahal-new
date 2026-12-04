import { HarnessBlocked } from "./replayPresentationReset";

export class ReplayExecutionGate {
  failure?: { scenario: string; name: string; message: string; stack?: string; cause?: any };
  get blocked() { return Boolean(this.failure); }
  constructor(readonly isContractFailure: (error: any) => boolean = error => error?.name === "AssertionError") {}
  async run<T>(scenario: string, execute: () => Promise<T>): Promise<T> {
    if (this.blocked) throw new HarnessBlocked("dependent semantic execution aborted before scenario setup");
    try { return await execute(); }
    catch (error: any) {
      if (!(error instanceof HarnessBlocked) && this.isContractFailure(error)) throw error;
      this.failure = { scenario, name: error.name, message: error.message, stack: error.stack,
        cause: error.cause ? { name: error.cause.name, message: error.cause.message, stack: error.cause.stack } : undefined };
      throw error instanceof HarnessBlocked ? error : new HarnessBlocked(`platform/setup fixture failed in ${scenario}: ${error.message}`, error);
    }
  }
}