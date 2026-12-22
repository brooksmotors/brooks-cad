// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { cleanBarcode, greyOf, readBarcode } from "./barcode.mjs";

// EAN-13 drawn by the standard's own patterns (L, G, R and the parity of the first digit).
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((p) => [...p].map((c) => (c === "1" ? "0" : "1")).join(""));
const G = R.map((p) => [...p].reverse().join(""));
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
function draw(/** @type {string} */ code) {
  const d = [...code].map(Number);
  const bits = "0".repeat(12) + "101" + d.slice(1, 7).map((n, i) => (PARITY[d[0]][i] === "L" ? L : G)[n]).join("") + "01010" + d.slice(7).map((n) => R[n]).join("") + "101" + "0".repeat(12);
  const w = bits.length * 3, h = 90, gray = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) gray[y * w + x] = bits[Math.floor(x / 3)] === "1" ? 0 : 255;
  return { gray, w, h };
}

test("reads a barcode, also sideways, and nothing from a blank photo", () => {
  const { gray, w, h } = draw("4006381333931");
  assert.equal(readBarcode(gray, w, h), "4006381333931");
  const side = new Uint8ClampedArray(gray.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) side[x * h + y] = gray[y * w + x];
  assert.equal(readBarcode(side, h, w), "4006381333931");
  assert.equal(readBarcode(new Uint8ClampedArray(w * h).fill(255), w, h), "");
});

test("a wrong check digit or nonsense stays empty", () => {
  assert.equal(cleanBarcode("4006381333932"), "");
  assert.equal(cleanBarcode("036000291452"), "0036000291452");
  assert.equal(cleanBarcode("x"), "");
});

test("BGRA becomes grey", () => {
  assert.deepEqual([...greyOf(new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255]), 2, 1)], [255, 0]);
});
