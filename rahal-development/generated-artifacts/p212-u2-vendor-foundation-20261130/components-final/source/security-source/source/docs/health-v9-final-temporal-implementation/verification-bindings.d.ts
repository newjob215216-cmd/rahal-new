// The real app imports pino-http and thereby augments Express.Request.
// Include that existing declaration in the focused, non-executing compiler.
import type {} from "./b/artifacts/api-server/node_modules/pino-http";