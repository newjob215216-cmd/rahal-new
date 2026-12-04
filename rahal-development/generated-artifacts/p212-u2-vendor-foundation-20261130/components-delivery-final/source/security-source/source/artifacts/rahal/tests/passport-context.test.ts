import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  acceptsPassportIdentity,
  sanitizeShareTokens,
  validateShareExpiration,
  injectShareToken,
  getSectionsForProfileTemplate,
  isShareCreationAllowed,
  createPatchRequest,
  applyPassportIdentityGuard,
  passportAvailable,
} from '../lib/passportPhase10.ts';
import { passportPublicUrl } from '../lib/passportShare.ts';

test('passport context pure functions', async (t) => {
  await t.test('legacy stale flags are never authorization', () => {
    assert.equal(passportAvailable({ preview: {} as any, shares: [], cachedAt: '', stale: false }), false);
  });
  await t.test('canonical short links never fall back to bearer credentials', () => {
    const oldToken = `RAHAL-PASSPORT-${'a'.repeat(43)}`;
    assert.equal(passportPublicUrl({ token: oldToken }), null);
    const url = passportPublicUrl({ canonicalUrl: 'https://public.example/api/passport/s/RPS-abcdefghijklmnop' });
    assert.equal(url, 'https://public.example/api/passport/s/RPS-abcdefghijklmnop');
    assert.equal(passportPublicUrl({ canonicalUrl: `https://public.example/api/passport/${oldToken}/page` }), null);
  });
  await t.test('server-issued web Passport URL binds motorcycle identity to the share without private credentials', () => {
    const publicShareId = 'RPS-abcdefghijklmnop';
    const permanentPublicId = 'RAHAL-MOTO-abcdefghijklmnop';
    const canonicalUrl = `https://public.example/passport/${permanentPublicId}?share=${publicShareId}`;
    const share = { publicShareId, permanentPublicId, canonicalUrl, token: 'private-credential' };
    assert.equal(passportPublicUrl(share), canonicalUrl);
    assert.equal(new URL(passportPublicUrl(share)!).pathname, `/passport/${permanentPublicId}`);
    assert.equal(passportPublicUrl(share)?.includes('private-credential'), false);
    assert.equal(passportPublicUrl({ ...share, publicShareId: 'RPS-different12345678' }), null);
    assert.equal(passportPublicUrl({ ...share, permanentPublicId: 'RAHAL-MOTO-anotheridentity' }), null);
    assert.equal(passportPublicUrl({ ...share, canonicalUrl: `${canonicalUrl}&token=secret` }), null);
    assert.equal(passportPublicUrl({ ...share, canonicalUrl: `https://public.example/passport/${permanentPublicId}?share=${publicShareId}#private` }), null);
    assert.equal(passportPublicUrl({ ...share, canonicalUrl: `https://user:pass@public.example/passport/${permanentPublicId}?share=${publicShareId}` }), null);
    assert.equal(passportPublicUrl({ ...share, canonicalUrl: `https://public.example/api/passport/${share.token}/page` }), null);
  });
  await t.test('public share deep link renders in-app without automatic browser bounce', () => {
    const route = readFileSync('app/passport/share/[publicShareId].tsx', 'utf8');
    assert.match(route, /getPublicMotorcyclePassportByPublicShareId\(publicShareId\)/);
    assert.doesNotMatch(route, /useEffect\(\(\) => \{[\s\S]{0,500}Linking\.openURL/);
    assert.match(route, /onPress=\{\(\) => void Linking\.openURL\(url\)\}/);
  });
  await t.test('acceptsPassportIdentity enforces account scoping', () => {
    assert.equal(acceptsPassportIdentity({ userId: 'u1', generation: 1 }, { userId: 'u1', generation: 1 }), true);
    assert.equal(acceptsPassportIdentity({ userId: 'u1', generation: 1 }, { userId: 'u2', generation: 1 }), false);
    assert.equal(acceptsPassportIdentity({ userId: 'u1', generation: 1 }, { userId: 'u1', generation: 2 }), false);
    assert.equal(acceptsPassportIdentity({ userId: null, generation: 0 }, { userId: null, generation: 0 }), true);
  });

  await t.test('sanitizeShareTokens strips tokens from metadata', () => {
    const shares: any[] = [
      {
        shareId: 's1',
        profile: 'PASSPORT_BASIC',
        status: 'ACTIVE',
        token: 'secret1',
        tokenAvailable: true
      },
      {
        shareId: 's2',
        profile: 'PASSPORT_FULL',
        status: 'REVOKED',
        token: 'secret2',
        tokenAvailable: true
      }
    ];

    const sanitized = sanitizeShareTokens(shares);

    assert.equal(sanitized.length, 2);
    assert.equal((sanitized[0] as any).token, undefined);
    assert.equal((sanitized[1] as any).token, undefined);
    assert.equal(sanitized[0].shareId, 's1');
  });

  await t.test('validateShareExpiration restricts bounds', () => {
    assert.equal(validateShareExpiration(undefined), undefined);
    assert.equal(validateShareExpiration(0), 1);
    assert.equal(validateShareExpiration(-5), 1);
    assert.equal(validateShareExpiration(400), 365);
    assert.equal(validateShareExpiration(30.5), 30);
    assert.equal(validateShareExpiration(30), 30);
  });

  await t.test('injectShareToken sets token on correct share', () => {
    const shares: any[] = [
      {
        shareId: 's1',
        profile: 'PASSPORT_BASIC',
        status: 'ACTIVE',
        tokenAvailable: false
      }
    ];

    // inject on s1
    const result1 = injectShareToken(shares, 's1', 'secret', true);
    assert.equal((result1[0] as any).token, 'secret');
    assert.equal(result1[0].tokenAvailable, true);

    // inject on non-existent share
    const result2 = injectShareToken(shares, 's2', 'secret', true);
    assert.equal((result2[0] as any).token, undefined);
  });

  await t.test('getSectionsForProfileTemplate handles default templates', () => {
    const basic = getSectionsForProfileTemplate('PASSPORT_BASIC');
    assert.equal(basic.maintenance, false);
    assert.equal(basic.parts, false);
    assert.equal(basic.health, false);
    
    const full = getSectionsForProfileTemplate('PASSPORT_FULL');
    assert.equal(full.maintenance, true);
    assert.equal(full.parts, true);
    assert.equal(full.health, true);
  });
  
  await t.test('isShareCreationAllowed blocks PRIVATE profiles', () => {
    assert.equal(isShareCreationAllowed('PASSPORT_BASIC'), true);
    assert.equal(isShareCreationAllowed('PASSPORT_FULL'), true);
    assert.equal(isShareCreationAllowed('PRIVATE'), false);
  });
  
  await t.test('createPatchRequest sets accurate explicit fields', () => {
    const req = createPatchRequest('PASSPORT_BASIC', {
      maintenance: false,
      parts: true,
      expenses: false,
      documents: true,
      damageIncidents: false,
      health: false,
      ownershipHistory: false,
      photos: false,
    });
    
    assert.equal(req.profile, 'PASSPORT_BASIC');
    assert.equal(req.sections?.maintenance, false);
    assert.equal(req.sections?.parts, true);
    assert.equal(req.sections?.documents, true);
    assert.equal(req.sections?.photos, false);
  });

  await t.test('deferred async identity-switch race proving issued old token is discarded', async () => {
    let currentIdentity = { userId: 'u1', generation: 1 };
    let cache: any[] = [{ shareId: 's1', tokenAvailable: false }];
    
    const simulateCreateShare = async (callerIdentity: { userId: string | null, generation: number }) => {
      // simulate network delay
      await new Promise(r => setTimeout(r, 10));
      const issuedRaw = { shareId: 's1', token: 'secret-token', tokenAvailable: true };
      
      // identity check BEFORE injection/return (mimicking PassportContext exactly)
      const issued = applyPassportIdentityGuard(issuedRaw, currentIdentity, callerIdentity);
      if (!issued.tokenAvailable) return issued;
      
      cache = injectShareToken(cache, issued.shareId, issued.token, issued.tokenAvailable);
      return issued;
    };
    
    const pendingCreate = simulateCreateShare({ userId: 'u1', generation: 1 });
    
    // Switch identity synchronously before the create resolves
    currentIdentity = { userId: 'u2', generation: 2 };
    
    const result = await pendingCreate;
    
    // The result should have the token stripped, and cache should NOT have it
    assert.equal(result.token, undefined);
    assert.equal(result.tokenAvailable, false);
    assert.equal(cache[0].token, undefined);
  });
});
