// Dedicated IPC-only experimental issuer. No network, DB access, env keys or files.
import crypto from "node:crypto";
import { canonical, fixed } from "./grant-codec.mjs";
let key;
process.on("message", message => {
  try {
    if (message.type === "init") {
      if (key) throw new Error();
      key = Buffer.from(message.key, "base64");
      if (key.length !== 32) throw new Error();
      process.send({id:message.id,ok:true});
    } else if (message.type === "sign") {
      if (!key || Object.entries(fixed).some(([k,v]) => message.grant?.[k] !== v)
        || !/^[0-9]+$/.test(message.grant.transaction)
        || !/^[0-9]+$/.test(message.grant.backend)
        || !/^[a-f0-9]{64}$/.test(message.grant.nonce)) throw new Error();
      const tag = crypto.createHmac("sha256",key).update(canonical(message.grant)).digest("base64");
      process.send({id:message.id,ok:true,tag});
    } else if (message.type === "close") {
      key?.fill(0);
      key = undefined;
      process.send({id:message.id,ok:true}, () => process.disconnect());
    } else throw new Error();
  } catch {
    process.send({id:message.id,ok:false,error:"Experimental issuer policy rejected request"});
  }
});
process.on("disconnect", () => { key?.fill(0); process.exit(0); });
