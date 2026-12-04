import { insist } from './model.ts';
import { BoundedV2PhysicalObservation } from './boundedObservation.node.ts';
import { a24Envelope,type A24Stage } from './inspectionEnvelopeA24.node.ts';
export const A24_HEADER_BYTES=192;
export type A24FrameIdentity=Readonly<{stage:A24Stage;workerPid:number;nonce:string}>;
export function a24Header(identity:A24FrameIdentity,length:bigint,digest:string){
  const e=a24Envelope(identity.stage);insist(length>=32n&&length<=e.maximumPayload,'A24_FRAME_LENGTH');
  insist(/^[a-f0-9]{64}$/.test(digest)&&/^[a-f0-9]{64}$/.test(identity.nonce)
    &&Number.isSafeInteger(identity.workerPid)&&identity.workerPid>0,'A24_FRAME_IDENTITY');
  const h=Buffer.alloc(A24_HEADER_BYTES);h.write('RAH24F1\0');h.writeUInt32BE(1,8);
  h.writeBigUInt64BE(0n,16);h.writeUInt32BE(1,24);h.writeUInt32BE(86,28);
  h.writeBigUInt64BE(BigInt(e.rows),32);h.writeBigUInt64BE(BigInt(e.cells),40);
  h.writeBigUInt64BE(length,48);h.writeBigUInt64BE(e.maximumPayload,56);
  h.set(Buffer.from(digest,'hex'),64);h.writeBigUInt64BE(BigInt(identity.workerPid),96);
  h.set(Buffer.from(identity.nonce,'hex'),104);return h;
}
export function a24ValidateHeader(h:Uint8Array,identity:A24FrameIdentity){
  insist(h.length===A24_HEADER_BYTES,'A24_HEADER_SIZE');
  const e=a24Envelope(identity.stage),v=new DataView(h.buffer,h.byteOffset,h.byteLength);
  const magic=[82,65,72,50,52,70,49,0];
  insist(magic.every((b,n)=>h[n]===b)&&v.getUint32(8)===1&&v.getUint32(12)===0
    &&v.getBigUint64(16)===0n&&v.getUint32(24)===1&&v.getUint32(28)===86
    &&v.getBigUint64(32)===BigInt(e.rows)&&v.getBigUint64(40)===BigInt(e.cells)
    &&v.getBigUint64(56)===e.maximumPayload
    &&v.getBigUint64(96)===BigInt(identity.workerPid)
    &&h.subarray(104,136).every((b,n)=>b===parseInt(identity.nonce.slice(n*2,n*2+2),16))
    &&h.subarray(136).every(b=>b===0),'A24_HEADER_FIELDS');
  const length=v.getBigUint64(48);
  insist(length>=32n&&length<=e.maximumPayload,'A24_FRAME_LENGTH');
  let digest='';for(let n=64;n<96;n++)digest+=h[n].toString(16).padStart(2,'0');
  return Object.freeze({length:Number(length),maximum:Number(e.maximumPayload),digest});
}
/** One frame, one private payload, explicit EOF. No child-supplied closed flags. */
export class A24FrameReceiver {
  #header=Buffer.alloc(A24_HEADER_BYTES);#used=0;#ended=false;
  #sink:ReturnType<typeof BoundedV2PhysicalObservation.receiver>|undefined;
  #identity:A24FrameIdentity;
  constructor(identity:A24FrameIdentity){this.#identity=Object.freeze({...identity});}
  push(chunk:Uint8Array){
    insist(!this.#ended&&chunk.length<=65536,'A24_CHANNEL_CHUNK');
    let at=0;
    if(this.#used<A24_HEADER_BYTES){
      const n=Math.min(A24_HEADER_BYTES-this.#used,chunk.length);
      this.#header.set(chunk.subarray(0,n),this.#used);this.#used+=n;at=n;
      if(this.#used===A24_HEADER_BYTES){
        const v=a24ValidateHeader(this.#header,this.#identity);
        this.#sink=BoundedV2PhysicalObservation.receiver(v.length,v.digest,v.maximum);
      }
    }
    if(at<chunk.length){insist(this.#sink,'A24_MISSING_HEADER');this.#sink.write(chunk.subarray(at));}
  }
  eof(){
    insist(!this.#ended&&this.#used===A24_HEADER_BYTES&&this.#sink,'A24_FRAME_TRUNCATED');
    this.#ended=true;return this.#sink.end();
  }
}
Object.freeze(A24FrameReceiver.prototype);
