const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

function getKey() {
  const hex = process.env.MESSAGE_ENCRYPTION_KEY;
  if (!hex || hex.length !== 64)
    throw new Error('MESSAGE_ENCRYPTION_KEY must be a 64-character hex string');
  return Buffer.from(hex, 'hex');
}

function encrypt(plaintext) {
  const key = getKey();
  const iv  = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Layout: 12 bytes IV | 16 bytes auth tag | ciphertext
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decrypt(b64) {
  try {
    const key = getKey();
    const buf = Buffer.from(b64, 'base64');
    const iv        = buf.subarray(0, 12);
    const tag       = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  } catch {
    // Fallback: return as-is for any plaintext messages written before encryption was enabled
    return b64;
  }
}

module.exports = { encrypt, decrypt };
