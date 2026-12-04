import { insist } from './model.ts';
/** A22 compilation provenance, NOT qualification or permission to load/run.
 * Binary digests bind this build; a different build must be separately pinned,
 * never accepted by computing its own digest and trusting that as its oracle. */
export const A22_NATIVE_PINS=Object.freeze({
  executable:'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0',
  support:'ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139',
  supportPath:'/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1',
  extension:'dbf650d94d4d1f2a08513ef6ab249b16b9011b621243d7089b0c33ae9d4bfb71',
  launcher:'307d5cf2b60223741ecd05479c4d3fac18f842c915890b8f3373186d660da45f',
  lease:'17ad5e432c60ff3043962748401cc783c5d9d1f7f8e707e1d44cef277abf8a0d',
  extensionSource:'408f9eb00227d8d753623315dd156f8709af7bb87bb9ca3dd111768aefa65297',
  formatHeader:'e307a981d90dd6e660899a9be6236a1fa66b5121c343416834b81dbef1419668',
  launcherSource:'c3fc79a8772fd152236d3c996f5f734ceb2057ade004c6ec47998a9b44b5b96a',
  sqliteExtensionHeader:'48963abfefb41ac329ef9d706acb5eadba952a99a748285c9ded6b5e0942721b',
  sqliteHeader:'cd20a2877bc82b94e36c1093b727dd87cfa3c1d581aac6e240925535cbd90166',
  sourceArchive:'263f639ecfa7a17b49438d76cdbf9aff73179e3c7cb789da69b900718427fa2e',
  compileOptions:'152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139',
  sqliteSourceId:'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3',
  abi:'RAHAL22/V1',
  flags:'-std=c11 -O2 -Wall -Wextra -Werror; extension additionally -fPIC -shared; NO -lsqlite3',
});
export type A22Artifact='executable'|'support'|'extension'|'launcher'|'lease';
export function assertA22ArtifactDigest(kind:A22Artifact,actual:string):void {
  insist(actual===A22_NATIVE_PINS[kind],'A22_ARTIFACT_DIGEST');
}
export function assertA22EmbeddedIdentity(actual:{version:unknown;sourceId:unknown;compileOptions:unknown}):void {
  insist(actual.version==='3.54.0'&&actual.sourceId===A22_NATIVE_PINS.sqliteSourceId
    &&actual.compileOptions===A22_NATIVE_PINS.compileOptions,'A22_EMBEDDED_IDENTITY');
}
