import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { printReal, sheets } from "./paper.mjs";

// stand-ins first on the PATH: a test never reaches a real printer
const bin = await mkdtemp(join(tmpdir(), "lp-")), own = process.env.PATH ?? "";
const fake = async (/** @type {string} */ name, /** @type {string} */ body) => { await writeFile(join(bin, name), `#!/bin/sh\n${body}\n`); await chmod(join(bin, name), 0o755); };
process.env.PATH = bin + delimiter + own;

test("a drawing goes out at its real size, one side, one sheet when asked", async () => {
  await fake("lpstat", "echo 'system default destination: HP_OfficeJet'"); await fake("lp", `echo "$*" > "${bin}/args"`);
  const args = async () => (await readFile(join(bin, "args"), "utf8")).trim();
  assert.deepEqual(await printReal("/x/a b.pdf", null), { ok: true, printer: "HP OfficeJet" });
  assert.equal(await args(), "-d HP_OfficeJet -n 1 -o media=A4 -o print-scaling=none -o sides=one-sided /x/a b.pdf");
  await printReal("/x/a.pdf", 2); assert.match(await args(), /-n 1 -P 2 -o media=A4/);
  await printReal("/x/a.pdf", "2; rm"); assert.doesNotMatch(await args(), /-P/);
});
test("no default printer, a label printer or a refusal: said, nothing sent", async () => {
  await fake("lp", `echo sent > "${bin}/sent"; exit 1`);
  await fake("lpstat", "echo 'no system default destination'"); assert.match((await printReal("/x/a.pdf", null)).error ?? "", /geen standaardprinter/);
  await fake("lpstat", "echo 'system default destination: Zebra_ZD421'"); assert.match((await printReal("/x/a.pdf", null)).error ?? "", /labelprinter/);
  await assert.rejects(readFile(join(bin, "sent")));
  await fake("lpstat", "echo 'system default destination: HP'"); assert.match((await printReal("/x/a.pdf", null)).error ?? "", /nam de print niet aan/);
});
test("the sheets are counted, not known is null", async () => {
  await writeFile(join(bin, "a.pdf"), "<</Type /Pages /Count 2>> <</Type /Page\n/Parent 1>> <</Type/Page/Parent 1>>");
  assert.equal(await sheets(join(bin, "a.pdf")), 2); assert.equal(await sheets(join(bin, "weg.pdf")), null);
});
