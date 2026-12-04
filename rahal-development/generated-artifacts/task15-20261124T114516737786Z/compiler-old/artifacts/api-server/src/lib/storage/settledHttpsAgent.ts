import https from "node:https";

/** Dedicated one-operation SDK agent. SDK abort rejection alone is not close. */
export function settledHttpsAgent() {
  const agent = new https.Agent({ keepAlive: false });
  const closed: Promise<void>[] = [];
  const connect = agent.createConnection.bind(agent);
  let stopped = false;
  agent.createConnection = (...args) => {
    if (stopped) throw new Error("Scanner transport closed");
    const socket = connect(...args);
    if (!socket) throw new Error("Scanner transport socket unavailable");
    closed.push(new Promise<void>(resolve => socket.once("close", () => resolve())));
    return socket;
  };
  return {
    agent,
    async close() {
      stopped = true;
      agent.destroy();
      await Promise.all(closed);
    },
  };
}
