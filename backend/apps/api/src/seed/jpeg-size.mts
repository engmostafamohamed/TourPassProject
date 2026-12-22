/**
 * How wide and how tall a JPEG is, read from the file itself.
 *
 * `media_assets.width` and `.height` exist so a page can reserve the space before the image
 * arrives; a wrong number there is a visible jump, so they are measured and not written down by
 * hand. A table of fifteen dimensions typed from a screenshot is right until somebody replaces
 * one photograph.
 *
 * No library: this is the whole of it. A JPEG is `FFD8` and then a run of segments, each
 * `FF <marker> <length:2> <payload>`; one of the fourteen "start of frame" markers carries the
 * size as precision, height, width. Everything else is skipped by its own length.
 */

/** SOF0…SOF15, minus the four that are not frames: C4 is Huffman, C8 reserved, CC arithmetic. */
const START_OF_FRAME = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

export interface Size {
  width: number;
  height: number;
}

export function jpegSize(bytes: Uint8Array): Size {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Not a JPEG: it does not start FFD8.');

  // Segments begin after the two-byte signature.
  let at = 2;
  while (at + 9 < bytes.length) {
    // A marker may be preceded by any number of FF padding bytes.
    if (bytes[at] !== 0xff) {
      at += 1;
      continue;
    }

    const marker = bytes[at + 1] ?? 0;
    const length = ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0);

    if (START_OF_FRAME.has(marker)) {
      // precision at +4, then height, then width — in that order, which is the easy one to
      // write the wrong way round.
      return {
        height: ((bytes[at + 5] ?? 0) << 8) | (bytes[at + 6] ?? 0),
        width: ((bytes[at + 7] ?? 0) << 8) | (bytes[at + 8] ?? 0),
      };
    }

    // `length` counts itself, so the next marker is two bytes of FFxx plus that.
    at += 2 + length;
  }

  throw new Error('This JPEG has no start-of-frame segment, so its size cannot be read.');
}
