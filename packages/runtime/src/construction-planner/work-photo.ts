// Accept browser-encoded JPEG scans only. Reject EXIF, XMP, comment blocks and oversized frames.
export function isWorkPhoto(encoded: string) {
  if (!encoded.startsWith('/9j/') || encoded.length > 25 * 1024 * 1024) return false;
  let bytes: string;
  try {
    bytes = atob(encoded);
  } catch {
    return false;
  }
  return validFrame(bytes);
}
function validFrame(bytes: string) {
  const word = (i: number) => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  if (word(bytes.length - 2) !== 0xffd9) return false;
  let frame = false;
  for (let i = 2; i < bytes.length - 2; ) {
    if (bytes.charCodeAt(i) !== 255) return false;
    const marker = bytes.charCodeAt(i + 1),
      size = word(i + 2);
    if (!validBlock(marker, size, bytes.length - i - 2)) return false;
    if (marker === 0xda) return frame && !/\xff[\xe1\xed\xfe]/.test(bytes.slice(i + 2));
    if (marker === 0xc0 || marker === 0xc2) {
      const height = word(i + 5),
        width = word(i + 7);
      if (!validDimensions(width, height)) return false;
      frame = true;
    }

    i += 2 + size;
  }
  return false;
}

function validDimensions(w: number, h: number) {
  return w > 0 && h > 0 && Math.max(w, h) <= 1600;
}
function validBlock(marker: number, size: number, left: number) {
  return size >= 2 && size <= left && ![0xe1, 0xed, 0xfe].includes(marker);
}
