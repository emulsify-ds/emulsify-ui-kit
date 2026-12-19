/**
 * @file Writes small UTF-8 ZIP archives using the store method.
 */

const localHeaderSize = 30;
const directoryHeaderSize = 46;
const endRecordSize = 22;
const utf8Flag = 0x0800;
const zipVersion = 20;
const dosDate = 0x0021; // January 1, 1980, the first ZIP date.

/**
 * Calculate the CRC-32 stored for a ZIP entry.
 *
 * @param {Uint8Array} bytes - Uncompressed file data.
 * @returns {number} Unsigned IEEE CRC-32.
 */
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Write text files to an uncompressed ZIP using the PKWARE APPNOTE record layout.
 *
 * @param {object} files - Archive-relative paths mapped to text contents.
 * @returns {Uint8Array} ZIP data suitable for a browser download or a file.
 */
export function writeStoredZip(files) {
  const encoder = new TextEncoder();
  let directoryOffset = 0;
  let directorySize = 0;
  const records = [];
  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(path);
    const content = encoder.encode(text);
    records.push({
      name,
      content,
      crc: crc32(content),
      offset: directoryOffset,
    });
    directoryOffset += localHeaderSize + name.length + content.length;
    directorySize += directoryHeaderSize + name.length;
  }

  const bytes = new Uint8Array(directoryOffset + directorySize + endRecordSize);
  const view = new DataView(bytes.buffer);
  let directory = directoryOffset;
  for (const { name, content, crc, offset } of records) {
    // The UTF-8 flag and date are explicit. The zero method means stored.
    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, zipVersion, true);
    view.setUint16(offset + 6, utf8Flag, true);
    view.setUint16(offset + 12, dosDate, true);
    view.setUint32(offset + 14, crc, true);
    view.setUint32(offset + 18, content.length, true);
    view.setUint32(offset + 22, content.length, true);
    view.setUint16(offset + 26, name.length, true);
    bytes.set(name, offset + localHeaderSize);
    bytes.set(content, offset + localHeaderSize + name.length);

    view.setUint32(directory, 0x02014b50, true);
    view.setUint16(directory + 4, zipVersion, true);
    view.setUint16(directory + 6, zipVersion, true);
    view.setUint16(directory + 8, utf8Flag, true);
    view.setUint16(directory + 14, dosDate, true);
    view.setUint32(directory + 16, crc, true);
    view.setUint32(directory + 20, content.length, true);
    view.setUint32(directory + 24, content.length, true);
    view.setUint16(directory + 28, name.length, true);
    view.setUint32(directory + 42, offset, true);
    bytes.set(name, directory + directoryHeaderSize);
    directory += directoryHeaderSize + name.length;
  }
  view.setUint32(directory, 0x06054b50, true);
  view.setUint16(directory + 8, records.length, true);
  view.setUint16(directory + 10, records.length, true);
  view.setUint32(directory + 12, directorySize, true);
  view.setUint32(directory + 16, directoryOffset, true);
  return bytes;
}
