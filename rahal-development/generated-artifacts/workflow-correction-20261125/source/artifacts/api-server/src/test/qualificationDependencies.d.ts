import "pg";

// node-postgres exposes this field as null until BackendKeyData arrives.
// It is read only by the existing qualification observers; no runtime patch.
declare module "pg" {
  interface ClientBase {
    processID: number | null;
  }
}
