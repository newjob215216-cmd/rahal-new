import { beforeEach, describe, expect, it, vi } from "vitest";
import { Readable } from "node:stream";

const state = vi.hoisted(() => ({
  objects: new Map<string, {generation:string; bytes:string}>(),
  sequence: 0, failCopy: false, replaceBeforeDelete: false,
}));
vi.mock("@google-cloud/storage", () => {
  function file(name:string, options?:{generation?:string|number}) {
    const current = () => {
      const row = state.objects.get(name);
      if(!row || (options?.generation && String(options.generation)!==row.generation)) throw new Error("generation unavailable");
      return row;
    };
    return {
      name,
      exists:async()=>[state.objects.has(name)],
      getMetadata:async()=>{const r=current();return [{generation:r.generation,size:r.bytes.length,contentType:"image/png"}];},
      createReadStream:()=>Readable.from([Buffer.from(current().bytes)]),
      copy:async(target:{name:string}, opts:{preconditionOpts:{ifGenerationMatch:number}})=>{
        if(state.failCopy) throw new Error("copy unavailable");
        expect(opts.preconditionOpts.ifGenerationMatch).toBe(0);
        if(state.objects.has(target.name)) throw new Error("destination exists");
        const row=current();
        state.objects.set(target.name,{bytes:row.bytes,generation:String(++state.sequence)});
      },
      delete:async(opts:{ifGenerationMatch:string})=>{
        if(state.replaceBeforeDelete) {
          state.replaceBeforeDelete=false;
          state.objects.set(name,{bytes:"new",generation:String(++state.sequence)});
        }
        if(!state.objects.has(name))return;
        if(current().generation!==String(opts.ifGenerationMatch))throw new Error("generation mismatch");
        state.objects.delete(name);
      },
    };
  }
  return {Storage:class {bucket(){return {file};}}};
});
import { ReplitObjectStorageAdapter } from "../lib/storage/replitAdapter";
import { ObjectStorageService } from "../lib/objectStorage";

describe("Replit adapter generation semantics against a deterministic provider double",()=>{
  beforeEach(()=>{
    vi.stubEnv("PRIVATE_OBJECT_DIR","/test-bucket/private");
    state.objects.clear(); state.sequence=1;state.failCopy=false;state.replaceBeforeDelete=false;
    state.objects.set("private/uploads/source",{bytes:"original",generation:"1"});
  });
  it("publishes a generation-pinned server-only copy immune to stale signed PUT overwrites",async()=>{
    const adapter=new ReplitObjectStorageAdapter();
    const sealed=await adapter.seal("/objects/uploads/source","1");
    expect(sealed.objectPath).not.toBe("/objects/uploads/source");
    state.objects.set("private/uploads/source",{bytes:"overwritten",generation:String(++state.sequence)});
    const response=await new ObjectStorageService(adapter).stream(await adapter.file(sealed.objectPath));
    expect(await response.text()).toBe("original");
  });
  it("rejects stale source generations and provider failure rather than falsely publishing",async()=>{
    const adapter=new ReplitObjectStorageAdapter();
    await expect(adapter.seal("/objects/uploads/source","0")).rejects.toThrow("generation unavailable");
    state.failCopy=true;
    await expect(adapter.seal("/objects/uploads/source","1")).rejects.toThrow("copy unavailable");
    expect(state.objects.size).toBe(1);
  });
  it("refuses a delete-generation race and makes repeated deletion idempotent",async()=>{
    const adapter=new ReplitObjectStorageAdapter();
    state.replaceBeforeDelete=true;
    await expect(adapter.delete("/objects/uploads/source")).rejects.toThrow("generation mismatch");
    expect(state.objects.get("private/uploads/source")?.bytes).toBe("new");
    await adapter.delete("/objects/uploads/source");
    await adapter.delete("/objects/uploads/source");
    expect(state.objects.size).toBe(0);
  });
  it("pins reads, rejecting replacement instead of returning unrelated bytes",async()=>{
    const adapter=new ReplitObjectStorageAdapter();
    const handle=await adapter.file("/objects/uploads/source");
    state.objects.set("private/uploads/source",{bytes:"new",generation:"2"});
    await expect(handle.getMetadata()).rejects.toThrow("generation unavailable");
    await expect(new ObjectStorageService(adapter).file("/objects/uploads/source","1")).rejects.toThrow("generation mismatch");
  });
});