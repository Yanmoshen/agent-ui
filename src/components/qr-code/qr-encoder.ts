/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Versions 1–20, Byte mode with UTF-8).
 * Zero external dependencies, zero network calls.
 */

export type QRErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRMatrixResult {
  /** QR version number (1–20). */
  version: number;
  /** Matrix width & height in modules (`version * 4 + 17`), excluding quiet zone. */
  size: number;
  /** Error correction level used. */
  level: QRErrorCorrectionLevel;
  /** Mask pattern selected (0–7) via ISO penalty scoring. */
  mask: number;
  /** Row-major boolean matrix (`modules[row][col] === true` means dark module). */
  modules: boolean[][];
}

// EC level format indicator bits per ISO/IEC 18004 Table 12
const EC_FORMAT_BITS: Record<QRErrorCorrectionLevel, number> = {
  L: 1, // 01
  M: 0, // 00
  Q: 3, // 11
  H: 2, // 10
};

// [ecCodewordsPerBlock, numBlocks] indexed by version (1..20) for each EC level
const EC_TABLE: Record<QRErrorCorrectionLevel, ReadonlyArray<readonly [number, number]>> = {
  L: [
    [0, 0],
    [7, 1],
    [10, 1],
    [15, 1],
    [20, 1],
    [26, 1],
    [18, 2],
    [20, 2],
    [24, 2],
    [30, 2],
    [18, 4],
    [20, 4],
    [24, 4],
    [26, 4],
    [30, 4],
    [22, 6],
    [24, 6],
    [28, 6],
    [30, 6],
    [28, 7],
    [28, 8],
  ],
  M: [
    [0, 0],
    [10, 1],
    [16, 1],
    [26, 1],
    [18, 2],
    [24, 2],
    [16, 4],
    [18, 4],
    [22, 4],
    [22, 5],
    [26, 5],
    [30, 5],
    [22, 8],
    [22, 9],
    [24, 9],
    [24, 10],
    [28, 10],
    [28, 11],
    [26, 13],
    [26, 14],
    [26, 16],
  ],
  Q: [
    [0, 0],
    [13, 1],
    [22, 1],
    [18, 2],
    [26, 2],
    [18, 4],
    [24, 4],
    [18, 6],
    [22, 6],
    [20, 8],
    [24, 8],
    [28, 8],
    [26, 10],
    [24, 12],
    [20, 16],
    [30, 12],
    [24, 17],
    [28, 16],
    [28, 18],
    [26, 21],
    [30, 20],
  ],
  H: [
    [0, 0],
    [17, 1],
    [28, 1],
    [22, 2],
    [16, 4],
    [22, 4],
    [28, 4],
    [26, 5],
    [26, 6],
    [24, 8],
    [28, 8],
    [24, 11],
    [28, 11],
    [22, 16],
    [24, 16],
    [24, 18],
    [30, 16],
    [28, 19],
    [28, 21],
    [26, 25],
    [28, 25],
  ],
};

const MAX_VERSION = 20;

/** Alignment pattern center coordinates for version `v`. */
function getAlignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = version * 4 + 10; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

/** Total raw codewords (data + EC) that fit in version `v`. */
function getTotalCodewords(version: number): number {
  let rawBits = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    rawBits -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) rawBits -= 36;
  }
  return Math.floor(rawBits / 8);
}

/** Data codeword capacity for a version & EC level. */
function getDataCodewords(version: number, level: QRErrorCorrectionLevel): number {
  const [ecPerBlock, numBlocks] = EC_TABLE[level][version]!;
  return getTotalCodewords(version) - ecPerBlock * numBlocks;
}

/** Encode string to UTF-8 bytes without external libraries. */
export function encodeUtf8Bytes(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let cp = text.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(++i);
      cp = 0x10000 + ((cp - 0xd800) << 10) + (next - 0xdc00);
    }
    if (cp < 0x80) {
      bytes.push(cp);
    } else if (cp < 0x800) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

/* ---------- Reed-Solomon over GF(256) with primitive poly 0x11d ---------- */
function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  const poly = new Uint8Array(degree);
  poly[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      poly[j] = gfMultiply(poly[j]!, root);
      if (j + 1 < degree) poly[j] = poly[j]! ^ poly[j + 1]!;
    }
    root = gfMultiply(root, 0x02);
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, generator: Uint8Array): Uint8Array {
  const degree = generator.length;
  const rem = new Uint8Array(degree);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[degree - 1] = 0;
    for (let j = 0; j < degree; j++) {
      rem[j] = rem[j]! ^ gfMultiply(generator[j]!, factor);
    }
  }
  return rem;
}

/* ---------- Bit stream builder ---------- */
function appendBits(val: number, bitLen: number, out: number[]) {
  for (let i = bitLen - 1; i >= 0; i--) {
    out.push((val >>> i) & 1);
  }
}

function buildDataCodewords(
  bytes: Uint8Array,
  version: number,
  level: QRErrorCorrectionLevel,
): Uint8Array {
  const dataCapacity = getDataCodewords(version, level);
  const bits: number[] = [];

  // Byte mode indicator (0100)
  appendBits(0b0100, 4, bits);
  // Character count indicator (8 bits for V1-9, 16 bits for V10+)
  const ccBits = version < 10 ? 8 : 16;
  appendBits(bytes.length, ccBits, bits);

  for (let i = 0; i < bytes.length; i++) {
    appendBits(bytes[i]!, 8, bits);
  }

  // Terminator (up to 4 zero bits)
  const capBits = dataCapacity * 8;
  const terminator = Math.min(4, capBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Pad alternating 0xEC / 0x11 codewords
  const codewords = new Uint8Array(dataCapacity);
  const filledBytes = bits.length / 8;
  for (let i = 0; i < filledBytes; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j]!;
    }
    codewords[i] = b;
  }
  for (let i = filledBytes, toggle = 0; i < dataCapacity; i++, toggle ^= 1) {
    codewords[i] = toggle === 0 ? 0xec : 0x11;
  }
  return codewords;
}

function interleaveCodewords(
  data: Uint8Array,
  version: number,
  level: QRErrorCorrectionLevel,
): Uint8Array {
  const [ecPerBlock, numBlocks] = EC_TABLE[level][version]!;
  const totalCodewords = getTotalCodewords(version);
  const totalData = data.length;
  const shortBlockDataLen = Math.floor(totalData / numBlocks);
  const numLongBlocks = totalData % numBlocks;
  const numShortBlocks = numBlocks - numLongBlocks;

  const gen = rsGeneratorPoly(ecPerBlock);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const len = shortBlockDataLen + (b >= numShortBlocks ? 1 : 0);
    const block = data.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeRemainder(block, gen));
  }

  const out = new Uint8Array(totalCodewords);
  let k = 0;
  const maxDataLen = shortBlockDataLen + (numLongBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < dataBlocks[b]!.length) {
        out[k++] = dataBlocks[b]![i]!;
      }
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) {
      out[k++] = ecBlocks[b]![i]!;
    }
  }
  return out;
}

/* ---------- Matrix placement & masking ---------- */
function createGrid(size: number): boolean[][] {
  return Array.from({ length: size }, () => Array<boolean>(size).fill(false));
}

function setFunctionModule(
  modules: boolean[][],
  isFunction: boolean[][],
  row: number,
  col: number,
  dark: boolean,
) {
  modules[row]![col] = dark;
  isFunction[row]![col] = true;
}

function drawFinderPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  centerRow: number,
  centerCol: number,
) {
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const r = centerRow + dy;
      const c = centerCol + dx;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      const dark = dist !== 2 && dist !== 4;
      setFunctionModule(modules, isFunction, r, c, dark);
    }
  }
}

function drawAlignmentPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerRow: number,
  centerCol: number,
) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      setFunctionModule(modules, isFunction, centerRow + dy, centerCol + dx, dist !== 1);
    }
  }
}

function drawFormatBits(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  level: QRErrorCorrectionLevel,
  mask: number,
) {
  const data = (EC_FORMAT_BITS[level] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  const bits = ((data << 10) | rem) ^ 0x5412;

  // First copy around top-left finder
  for (let i = 0; i <= 5; i++) {
    setFunctionModule(modules, isFunction, i, 8, ((bits >>> i) & 1) !== 0);
  }
  setFunctionModule(modules, isFunction, 7, 8, ((bits >>> 6) & 1) !== 0);
  setFunctionModule(modules, isFunction, 8, 8, ((bits >>> 7) & 1) !== 0);
  setFunctionModule(modules, isFunction, 8, 7, ((bits >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i++) {
    setFunctionModule(modules, isFunction, 8, 14 - i, ((bits >>> i) & 1) !== 0);
  }

  // Second copy around bottom-left and top-right finders
  for (let i = 0; i < 8; i++) {
    setFunctionModule(modules, isFunction, 8, size - 1 - i, ((bits >>> i) & 1) !== 0);
  }
  for (let i = 8; i < 15; i++) {
    setFunctionModule(modules, isFunction, size - 15 + i, 8, ((bits >>> i) & 1) !== 0);
  }
  // Always-dark module
  setFunctionModule(modules, isFunction, size - 8, 8, true);
}

function drawVersionBits(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  version: number,
) {
  if (version < 7) return;
  let rem = version;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  const bits = (version << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const dark = ((bits >>> i) & 1) !== 0;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    setFunctionModule(modules, isFunction, a, b, dark);
    setFunctionModule(modules, isFunction, b, a, dark);
  }
}

function drawFunctionPatterns(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  version: number,
  level: QRErrorCorrectionLevel,
) {
  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFunctionModule(modules, isFunction, 6, i, i % 2 === 0);
    setFunctionModule(modules, isFunction, i, 6, i % 2 === 0);
  }

  // Three finder patterns + separators
  drawFinderPattern(modules, isFunction, size, 3, 3);
  drawFinderPattern(modules, isFunction, size, 3, size - 4);
  drawFinderPattern(modules, isFunction, size, size - 4, 3);

  // Alignment patterns
  const alignPos = getAlignmentPositions(version);
  const n = alignPos.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) {
        continue;
      }
      drawAlignmentPattern(modules, isFunction, alignPos[i]!, alignPos[j]!);
    }
  }

  // Reserve format & version info slots
  drawFormatBits(modules, isFunction, size, level, 0);
  drawVersionBits(modules, isFunction, size, version);
}

function drawCodewords(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  codewords: Uint8Array,
) {
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j;
        const upward = ((right + 1) & 2) === 0;
        const row = upward ? size - 1 - vert : vert;
        if (!isFunction[row]![col] && bitIndex < totalBits) {
          const dark = ((codewords[bitIndex >>> 3]! >>> (7 - (bitIndex & 7))) & 1) !== 0;
          modules[row]![col] = dark;
          bitIndex++;
        }
      }
    }
  }
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function applyMask(modules: boolean[][], isFunction: boolean[][], size: number, mask: number) {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunction[r]![c] && maskBit(mask, r, c)) {
        modules[r]![c] = !modules[r]![c];
      }
    }
  }
}

function computePenalty(modules: boolean[][], size: number): number {
  let penalty = 0;

  // N1: 5+ consecutive same-color modules in rows & columns
  for (let r = 0; r < size; r++) {
    let runColor = modules[r]![0]!;
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r]![c] === runColor) {
        runLen++;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runColor = modules[r]![c]!;
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runColor = modules[0]![c]!;
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r]![c] === runColor) {
        runLen++;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runColor = modules[r]![c]!;
        runLen = 1;
      }
    }
  }

  // N2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r]![c]!;
      if (v === modules[r]![c + 1] && v === modules[r + 1]![c] && v === modules[r + 1]![c + 1]) {
        penalty += 3;
      }
    }
  }

  // N3: finder-like 1:1:3:1:1 with 4 light modules on either side
  const checkLineN3 = (get: (i: number) => boolean) => {
    for (let i = 0; i <= size - 11; i++) {
      const m0 = get(i),
        m1 = get(i + 1),
        m2 = get(i + 2),
        m3 = get(i + 3),
        m4 = get(i + 4),
        m5 = get(i + 5),
        m6 = get(i + 6),
        m7 = get(i + 7),
        m8 = get(i + 8),
        m9 = get(i + 9),
        m10 = get(i + 10);
      if (
        (m0 && !m1 && m2 && m3 && m4 && !m5 && m6 && !m7 && !m8 && !m9 && !m10) ||
        (!m0 && !m1 && !m2 && !m3 && m4 && !m5 && m6 && m7 && m8 && !m9 && m10)
      ) {
        penalty += 40;
      }
    }
  };
  for (let r = 0; r < size; r++) checkLineN3((c) => modules[r]![c]!);
  for (let c = 0; c < size; c++) checkLineN3((r) => modules[r]![c]!);

  // N4: dark/light balance
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r]![c]) dark++;
    }
  }
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  penalty += Math.max(0, k) * 10;

  return penalty;
}

/**
 * Generate a scannable ISO/IEC 18004 QR code matrix for arbitrary UTF-8 strings (including Chinese).
 */
export function encodeQRCode(value: string, level: QRErrorCorrectionLevel = 'M'): QRMatrixResult {
  const bytes = encodeUtf8Bytes(value);

  // Pick smallest version that fits Byte mode header + bytes
  let version = -1;
  for (let v = 1; v <= MAX_VERSION; v++) {
    const headerBytes = v < 10 ? 2 : 3; // 4 mode bits + (8 or 16) len bits = 12 or 20 bits
    const capacity = getDataCodewords(v, level);
    const totalBitsNeeded = 4 + (v < 10 ? 8 : 16) + bytes.length * 8;
    if (totalBitsNeeded <= capacity * 8 && bytes.length + headerBytes <= capacity + 1) {
      version = v;
      break;
    }
  }

  // If payload exceeds max version capacity, truncate UTF-8 bytes cleanly to fit MAX_VERSION
  let effectiveBytes = bytes;
  if (version === -1) {
    version = MAX_VERSION;
    const maxDataBytes = getDataCodewords(version, level) - 3;
    effectiveBytes = bytes.slice(0, Math.max(0, maxDataBytes));
  }

  const size = version * 4 + 17;
  const dataCodewords = buildDataCodewords(effectiveBytes, version, level);
  const allCodewords = interleaveCodewords(dataCodewords, version, level);

  const modules = createGrid(size);
  const isFunction = createGrid(size);
  drawFunctionPatterns(modules, isFunction, size, version, level);
  drawCodewords(modules, isFunction, size, allCodewords);

  // Evaluate all 8 mask patterns and select the minimum penalty mask
  let bestMask = 0;
  let bestPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    applyMask(modules, isFunction, size, m);
    drawFormatBits(modules, isFunction, size, level, m);
    const p = computePenalty(modules, size);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestMask = m;
    }
    applyMask(modules, isFunction, size, m); // revert
  }

  applyMask(modules, isFunction, size, bestMask);
  drawFormatBits(modules, isFunction, size, level, bestMask);

  return {
    version,
    size,
    level,
    mask: bestMask,
    modules,
  };
}
