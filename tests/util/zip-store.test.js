/**
 * @file Checks ZIP layout, CRC-32, preservation of UTF-8 and deterministic output.
 * @jest-environment node
 */

import { writeStoredZip } from '../../src/util/zip-store.js';

test('writes a stored ZIP with matching local and central file records', () => {
  const file = 'Brand/Échantillon.json';
  const contents = { [file]: '123456789' };
  const name = new TextEncoder().encode(file);
  const data = writeStoredZip(contents);
  const reader = new DataView(data.buffer);
  const directory = 30 + name.length + 9;
  const end = directory + 46 + name.length;
  expect(reader.getUint32(0, true)).toBe(0x04034b50);
  expect(reader.getUint32(directory, true)).toBe(0x02014b50);
  expect(reader.getUint32(end, true)).toBe(0x06054b50);
  // CRC-32/ISO-HDLC known check vector.
  expect(reader.getUint32(14, true)).toBe(0xcbf43926);
  expect(reader.getUint32(directory + 16, true)).toBe(0xcbf43926);
  expect(reader.getUint16(6, true)).toBe(0x0800);
  expect(reader.getUint16(8, true)).toBe(0);
  expect(reader.getUint16(directory + 8, true)).toBe(0x0800);
  expect(reader.getUint16(directory + 10, true)).toBe(0);
  expect(reader.getUint32(18, true)).toBe(9);
  expect(reader.getUint32(22, true)).toBe(9);
  expect(reader.getUint32(directory + 20, true)).toBe(9);
  expect(reader.getUint32(directory + 24, true)).toBe(9);
  expect(reader.getUint32(directory + 42, true)).toBe(0);
  expect(reader.getUint16(end + 10, true)).toBe(1);
  expect(reader.getUint32(end + 12, true)).toBe(46 + name.length);
  expect(reader.getUint32(end + 16, true)).toBe(directory);
  expect(data.slice(30, 30 + name.length)).toEqual(name);
  expect(data.slice(directory + 46, end)).toEqual(name);
  expect(
    new TextDecoder().decode(data.slice(30 + name.length, directory)),
  ).toBe('123456789');
  expect(data).toEqual(writeStoredZip(contents));
});
