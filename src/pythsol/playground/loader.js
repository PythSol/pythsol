// Byte layout for the upgradeable BPF loader. bincode: enum tag is u32,
// Vec<u8> under serde_bytes is a u64 length plus the bytes, usize is u64.

export const LOADER_PROGRAM_ID = "BPFLoaderUpgradeab1e11111111111111111111111";
export const BUFFER_METADATA_SIZE = 37;
export const PROGRAM_ACCOUNT_SIZE = 36;
export const PROGRAMDATA_METADATA_SIZE = 45;
export const WRITE_CHUNK = 900;

function u32(value) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
}

function u64(value) {
  const bytes = new Uint8Array(8);
  const view = new DataView(bytes.buffer);
  const wide = BigInt(value);
  view.setUint32(0, Number(wide & 0xffffffffn), true);
  view.setUint32(4, Number(wide >> 32n), true);
  return bytes;
}

function concat(parts) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function initializeBufferData() {
  return u32(0);
}

export function writeData(offset, bytes) {
  return concat([u32(1), u32(offset), u64(bytes.length), bytes]);
}

export function deployData(maxLength) {
  return concat([u32(2), u64(maxLength)]);
}

export function closeData() {
  return u32(5);
}
