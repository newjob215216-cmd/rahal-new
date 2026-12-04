/** Deterministic, exclusive-output review export. No SQL execution/installation. */
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { canonicalReview, generateGuardOwnerReview, renderGuardOwnerReview, validateGuardOwnerReview } from './guard-owner-review.ts';

const root = realpathSync(process.cwd()), out = resolve(process.argv[2] ?? '');
const rel = relative(root, out);
if (!rel.startsWith('generated-artifacts/') || rel.includes('..') || existsSync(out)) throw Error('REVIEW_NEW_IGNORED_OUTPUT_REQUIRED');
// Reject symlink parents rather than trusting a textual path prefix.
let parent = root;
for (const part of rel.split('/').slice(0, -1)) {
  parent = join(parent, part);
  if (existsSync(parent) && realpathSync(parent) !== parent) throw Error('REVIEW_SYMLINK_PARENT');
}
const packet = generateGuardOwnerReview(root);
const validation = validateGuardOwnerReview(packet, root);
if (!validation.integrityValid) throw Error('REVIEW_GENERATION_INTEGRITY_FAILED');
mkdirSync(out, { recursive: true, mode: 0o700 });
writeFileSync(join(out, 'owner-review.json'), canonicalReview(packet) + '\n', { flag: 'wx' });
writeFileSync(join(out, 'owner-review.md'), renderGuardOwnerReview(packet), { flag: 'wx' });
writeFileSync(join(out, 'validation.json'), JSON.stringify(validation, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ records: packet.records.length, historicalEditions: packet.historicalEditions.length,
  counts: packet.physicalContext.counts, integrity: validation.integrityValid,
  decisionStatus: validation.status, operationallyAccepted: false }));
