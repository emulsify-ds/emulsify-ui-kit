/**
 * @file Streams gzipped JSON captures one story variation at a time.
 */

import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';
import { createGunzip, gzip, gunzip } from 'node:zlib';

const compress = promisify(gzip);
const decompress = promisify(gunzip);
const header = '{"version":1,"cases":[';
const footer = ']}';

export function encodeCase(entry) {
  return compress(`${JSON.stringify(entry)}\n`);
}

export async function decodeCase(archive) {
  return JSON.parse(await decompress(archive));
}

export async function saveCapture(file, cases) {
  const [start, comma, end] = await Promise.all([
    compress(`${header}\n`),
    compress(','),
    compress(`${footer}\n`),
  ]);
  // Concatenated gzip members decompress to a single JSON document.
  const parts = cases.flatMap(({ archive }, index) =>
    index === 0 ? [archive] : [comma, archive],
  );
  await writeFile(file, Buffer.concat([start, ...parts, end]));
}

export async function* readCapture(file) {
  const source = createReadStream(file);
  const input = source.pipe(createGunzip());
  source.on('error', (error) => input.destroy(error));
  const lines = createInterface({ input, crlfDelay: Infinity });
  let opened = false;
  let closed = false;
  let count = 0;
  try {
    for await (const line of lines) {
      if (!opened && line === header) {
        opened = true;
      } else if (count && !closed && line === footer) {
        closed = true;
      } else if (opened && !closed && line.startsWith(count ? ',{' : '{')) {
        const entry = JSON.parse(count ? line.slice(1) : line);
        count += 1;
        yield entry;
      } else {
        throw new Error('Expected a version 1 style parity capture.');
      }
    }
    if (!closed)
      throw new Error('Style parity capture ended before its last case.');
  } finally {
    lines.close();
    input.destroy();
    source.destroy();
  }
}
