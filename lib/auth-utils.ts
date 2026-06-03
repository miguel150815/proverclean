// Lightweight password hashing using the Web Crypto API (no bcrypt dependency)
// Uses PBKDF2 — secure enough for production

const ITERATIONS = 100_000;
const HASH_ALGORITHM = 'SHA-256';
const KEY_LENGTH = 32; // bytes

function bufferToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt as unknown as BufferSource, hash: HASH_ALGORITHM, iterations: ITERATIONS },
      keyMaterial,
      KEY_LENGTH * 8
    );
  return `${bufferToHex(salt.buffer)}:${bufferToHex(bits)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    // Support two formats:
    // 1) hexSalt:hexHash  (current app format)
    // 2) pbkdf2:sha256:100000$salt$hash  (legacy/schema.sql example)
    let salt: Uint8Array;
    let hashHex: string;
    let iterations = ITERATIONS;
    let hashAlgo: AlgorithmIdentifier = HASH_ALGORITHM;

    if (stored.startsWith('pbkdf2:')) {
      const parts = stored.split('$');
      // pbkdf2:sha256:100000$salt$hash
      const header = parts[0] ?? '';
      const saltStr = parts[1] ?? '';
      hashHex = parts[2] ?? '';
      const headerBits = header.split(':'); // ["pbkdf2","sha256","100000"]
      const hdrAlgo = (headerBits[1] ?? 'sha256').toUpperCase();
      const hdrIter = parseInt(headerBits[2] ?? '', 10);
      if (!saltStr || !hashHex) return false;
      salt = new TextEncoder().encode(saltStr);
      if (!Number.isNaN(hdrIter) && hdrIter > 0) iterations = hdrIter;
      hashAlgo = hdrAlgo === 'SHA256' ? 'SHA-256' : 'SHA-256';
    } else {
      const [saltHex, hh] = stored.split(':');
      if (!saltHex || !hh) return false;
      salt = hexToBuffer(saltHex);
      hashHex = hh;
    }

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt as unknown as BufferSource, hash: hashAlgo, iterations },
      keyMaterial,
      KEY_LENGTH * 8
    );
    return bufferToHex(bits) === hashHex;
  } catch {
    return false;
  }
}
