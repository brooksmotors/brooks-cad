// @ts-check
// The barcode on a spool's box or label, read on the Mac itself (no service). Only a code whose check digit is right
// counts; anything else stays empty (never guessed). Same rules as the Brooks app's lib/barcode.ts.
import zxing from "@zxing/library";

const { BarcodeFormat, BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatOneDReader, RGBLuminanceSource } = zxing;
const HINTS = new Map(/** @type {[number, any][]} */ ([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A, BarcodeFormat.EAN_8, BarcodeFormat.CODE_128]],
  [DecodeHintType.TRY_HARDER, true],
]));

/** One spelling per code: a UPC-A is the EAN-13 with a 0 in front; a wrong check digit is no code. @param {string} raw */
export function cleanBarcode(raw) {
  const t = String(raw ?? "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^\d+$/.test(t)) return /^[A-Z0-9]{6,20}$/.test(t) ? t : "";
  const code = t.length === 12 ? `0${t}` : t;
  if (![8, 13, 14].includes(code.length)) return "";
  const digits = code.split("").map(Number), check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check ? code : "";
}

/** @param {Uint8ClampedArray} gray @param {number} w @param {number} h */
function turned(gray, w, h) {
  const out = new Uint8ClampedArray(gray.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x * h + (h - 1 - y)] = gray[y * w + x];
  return out;
}

/** The code in a grey picture, also when the phone was held sideways; "" when there is none. @param {Uint8ClampedArray} gray @param {number} width @param {number} height */
export function readBarcode(gray, width, height) {
  const reader = new MultiFormatOneDReader(HINTS);
  for (const [pix, w, h] of /** @type {const} */ ([[gray, width, height], [turned(gray, width, height), height, width]])) {
    try {
      const r = reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pix, w, h))), HINTS);
      const code = cleanBarcode(r.getText());
      if (code) return code;
    } catch { /* nothing found this way round */ }
  }
  return "";
}

/** Electron's bitmap (BGRA) as grey. @param {Buffer | Uint8Array} bgra @param {number} width @param {number} height */
export function greyOf(bgra, width, height) {
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0; i < out.length; i++) out[i] = (bgra[i * 4] + 6 * bgra[i * 4 + 1] + 3 * bgra[i * 4 + 2]) / 10;
  return out;
}
