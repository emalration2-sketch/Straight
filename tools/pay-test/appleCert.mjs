// Test-only Apple certificate chain and signed JWS (node:crypto cannot issue certificates, so the DER is built by hand).
import { createHash, createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';

const tlv = (tag, body) => {
  const n = body.length;
  const len = n < 0x80 ? Buffer.from([n]) : n < 0x100 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 0xff]);
  return Buffer.concat([Buffer.from([tag]), len, body]);
};
const seq = (...xs) => tlv(0x30, Buffer.concat(xs));
const hex = (s) => Buffer.from(s, 'hex');   // 06 len … 통째
const OID_ECDSA_SHA256 = hex('06082a8648ce3d040302');
const OID_CN = hex('0603550403');
const OID_BASIC = hex('0603551d13');
export const LEAF_OID = '060a2a864886f76364060b01';
export const INTER_OID = '060a2a864886f76364060201';
const name = (cn) => seq(tlv(0x31, seq(OID_CN, tlv(0x0c, Buffer.from(cn)))));
const utc = (ms) => tlv(0x17, Buffer.from(`${new Date(ms).toISOString().slice(2, 19).replace(/[-T:]/g, '')}Z`));

export function makeCert(cn, issuer, o) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const exts = [seq(OID_BASIC, tlv(0x01, Buffer.from([0xff])), tlv(0x04, seq(...(o.ca ? [tlv(0x01, Buffer.from([0xff]))] : []))))];
  if (o.extOid) exts.push(seq(hex(o.extOid), tlv(0x04, Buffer.from([0x05, 0x00]))));
  const tbs = seq(
    tlv(0xa0, tlv(0x02, Buffer.from([2]))), tlv(0x02, Buffer.from([1])), seq(OID_ECDSA_SHA256), name(issuer?.cn ?? cn),
    seq(utc(o.from), utc(o.to)), name(cn), publicKey.export({ type: 'spki', format: 'der' }), tlv(0xa3, seq(...exts)),
  );
  const sig = sign('sha256', tbs, issuer?.key ?? privateKey);
  return { der: seq(tbs, seq(OID_ECDSA_SHA256), tlv(0x03, Buffer.concat([Buffer.from([0]), sig]))), key: privateKey, cn };
}

/** now 앞뒤 1년짜리 [잎, 중간, 뿌리]. rootSha256 = 서버에 고정할 지문 */
export function makeChain(now) {
  const span = { from: now - 86_400_000 * 365, to: now + 86_400_000 * 365 };
  const root = makeCert('Test Root G3', null, { ca: true, ...span });
  const inter = makeCert('Test WWDR', root, { ca: true, extOid: INTER_OID, ...span });
  const leaf = makeCert('Test Signing', inter, { ca: false, extOid: LEAF_OID, ...span });
  return { certs: [leaf, inter, root], rootSha256: createHash('sha256').update(root.der).digest('hex').toUpperCase() };
}

const b64u = (b) => Buffer.from(b).toString('base64url');
export function makeJws(certs, payload, o = {}) {
  const head = b64u(JSON.stringify({ alg: o.alg ?? 'ES256', x5c: certs.map((c) => c.der.toString('base64')) }));
  const body = b64u(JSON.stringify(payload));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: o.key ?? certs[0].key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}

/** 다른 프로세스로 넘기기(시험 열쇠라 비밀이 아니다) */
export const packChain = (c) => c.certs.map((x) => ({ der: x.der.toString('base64'), key: x.key.export({ type: 'pkcs8', format: 'pem' }), cn: x.cn }));
export const unpackChain = (list) => list.map((x) => ({ der: Buffer.from(x.der, 'base64'), key: createPrivateKey(x.key), cn: x.cn }));
