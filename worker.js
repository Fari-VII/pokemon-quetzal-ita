'use strict';
// L'unica richiesta di rete è il GET del BPS. I dati della ROM restano in memoria.
const PATCH = 'patch/Quetzal-ITA-7B20-da-Emerald-USA.bps';
const base = {size: 16777216, crc: 0x1f1c08fb, sha: 'a9dec84dfe7f62ab2220bafaef7479da0929d066ece16a6885f6226db19085af'};
const patch = {size: 15331477, sha: 'c308820b84f41c0fe5c397df7067572809366a27116c963d5f27d42962cee653'};
const result = {size: 33554432, crc: 0x05112fd8, sha: 'd1d5c4c10d3b355d18dd7e5a8fc1672155a6273e5ab3102eb08137222b12c6cc'};
const table = Uint32Array.from({length: 256}, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ ((i & 1) ? 0xedb88320 : 0);
  return i >>> 0;
});
function crc32(bytes) {
  let n = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) n = table[(n ^ bytes[i]) & 255] ^ (n >>> 8);
  return (~n) >>> 0;
}
async function sha256(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, v => v.toString(16).padStart(2, '0')).join('');
}
function report(stage, percent) { self.postMessage({stage, percent}); }
function requireValid(value) { if (!value) throw new Error('patch'); }

// Decoder BPS1. Le copie dal risultato possono sovrapporsi (per esempio con dati ripetuti).
function apply(source, bps) {
  const view = new DataView(bps.buffer, bps.byteOffset, bps.byteLength);
  const end = bps.length - 12;
  requireValid(view.getUint32(0) === 0x42505331);
  requireValid(view.getUint32(end, true) === base.crc && view.getUint32(end + 4, true) === result.crc);
  requireValid(view.getUint32(end + 8, true) === crc32(bps.subarray(0, -4)));
  let cursor = 4;
  function number() {
    let n = 0, unit = 1;
    for (let i = 0; i < 5; i++) {
      requireValid(cursor < end);
      const b = bps[cursor++];
      n += (b & 127) * unit;
      if (b >= 128) return n;
      unit *= 128;
      n += unit;
    }
    throw new Error('patch');
  }
  function offset() {
    const n = number();
    return Math.floor(n / 2) * (n % 2 ? -1 : 1);
  }
  requireValid(number() === source.length && number() === result.size);
  const metadataLength = number();
  cursor += metadataLength;
  requireValid(cursor <= end);
  const out = new Uint8Array(result.size);
  let written = 0, from = 0, prior = 0, next = 1048576;
  while (cursor < end) {
    const instruction = number(), length = Math.floor(instruction / 4) + 1;
    requireValid(written + length <= out.length);
    switch (instruction % 4) {
      case 0:
        requireValid(written + length <= source.length);
        out.set(source.subarray(written, written + length), written);
        break;
      case 1:
        requireValid(cursor + length <= end);
        out.set(bps.subarray(cursor, cursor + length), written);
        cursor += length;
        break;
      case 2:
        from += offset();
        requireValid(from >= 0 && from + length <= source.length);
        out.set(source.subarray(from, from + length), written);
        from += length;
        break;
      case 3:
        prior += offset();
        requireValid(prior >= 0 && prior < written);
        for (let i = 0; i < length; i++) out[written + i] = out[prior++];
    }
    written += length;
    if (written >= next) {
      report('apply', 65 + Math.floor(28 * written / out.length));
      next = written + 1048576;
    }
  }
  requireValid(cursor === end && written === out.length);
  return out;
}

async function downloadPatch() {
  report('fetch', 12);
  const response = await fetch(PATCH, {credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
  if (!response.ok) throw new Error('network');
  if (!response.body) return new Uint8Array(await response.arrayBuffer());
  const reader = response.body.getReader();
  const bytes = new Uint8Array(patch.size);
  let received = 0, prev = 12;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    requireValid(received + value.length <= patch.size);
    bytes.set(value, received);
    received += value.length;
    const percent = 12 + Math.floor(received / patch.size * 48);
    if (percent > prev) report('fetch', percent);
    prev = percent;
  }
  requireValid(received === patch.size);
  return bytes;
}

self.onmessage = async ({data: file}) => {
  let problem = 'read';
  try {
    if (!self.crypto?.subtle) throw new Error('https');
    if (file.size !== base.size) throw new Error('size');
    report('read', 3);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const checksum = crc32(bytes);
    if (checksum === 0xa0aec80a) throw new Error('italian');
    if (checksum !== base.crc || await sha256(bytes) !== base.sha) throw new Error('source');
    problem = 'network';
    const bps = await downloadPatch();
    problem = 'patch';
    report('verify', 61);
    requireValid(bps.length === patch.size && await sha256(bps) === patch.sha);
    report('apply', 65);
    const translated = apply(bytes, bps);
    problem = 'output';
    report('check', 95);
    if (crc32(translated) !== result.crc || await sha256(translated) !== result.sha) throw new Error('output');
    self.postMessage({stage: 'ready', data: translated.buffer}, [translated.buffer]);
  } catch (error) {
    const allowed = ['https','size','source','italian','network','patch','output'];
    self.postMessage({stage: 'error', problem: allowed.includes(error.message) ? error.message : problem});
  }
};
