import test from "node:test";
import assert from "node:assert/strict";
import { decide } from "./policy.mjs";

test("reads run, writes and unsafe shell ask; a harmless shell runs (safe-shell.test.mjs)", () => {
  assert.equal(decide("Read").decision, "allow");
  assert.equal(decide("Edit").decision, "ask");
  assert.equal(decide("Bash", { command: "ls" }).decision, "allow");
  assert.equal(decide("Bash", { command: "mv a b" }).decision, "ask");
});
test("print start is always denied", () => {
  assert.equal(decide("mcp__bambu-printer__start_print_job").decision, "deny");
  assert.equal(decide("mcp__bambu-printer__print_3mf").decision, "deny");
});
test("slicing and status are not print starts", () => {
  assert.equal(decide("mcp__bambu-printer__get_printer_status").decision, "allow");
  assert.equal(decide("mcp__bambu-printer__slice_stl", { stl_path: "/Users/x/Downloads/a.stl" }, "/Users/x").decision, "ask");
});
test("dangerous shell is denied", () => {
  assert.equal(decide("Bash", { command: "gh pr merge 5" }).decision, "deny");
  assert.equal(decide("Bash", { command: "rm -rf ~/projecten" }).decision, "deny");
});
test("real bambu tool names: every print route denied, inspect is not", () => {
  for (const n of ["print_collar_charm", "resume_print", "print_3mf_bambu_network", "x2d_native_control", "bambu_network_call"])
    assert.equal(decide(`mcp__bambu__${n}`).decision, "deny", n);
  assert.notEqual(decide("mcp__bambu__inspect_print_file").decision, "deny");
});

test("copies in ~/projecten and slicing a copy run without asking; originals and other places still ask", () => {
  const home = "/Users/b";
  assert.equal(decide("Write", { file_path: "/Users/b/projecten/x/a.py" }, home).decision, "allow");
  assert.equal(decide("Edit", { file_path: "/Users/b/Downloads/orig.stl" }, home).decision, "ask");
  assert.equal(decide("Write", { file_path: "/Users/b/projecten/../Downloads/a" }, home).decision, "ask");
  assert.equal(decide("ToolSearch", { query: "x" }, home).decision, "allow");
  assert.equal(decide("mcp__bambu__slice_stl", { stl_path: "/Users/b/projecten/x/a.stl", output: "/Users/b/projecten/x/o.3mf" }, home).decision, "allow");
  assert.equal(decide("mcp__bambu__scale_stl", { stl_path: "/Users/b/Downloads/a.stl" }, home).decision, "ask");
  assert.equal(decide("mcp__bambu__fusion_mcp_call", { code: "x" }, home).decision, "ask");
  assert.equal(decide("mcp__bambu__start_print", {}, home).decision, "deny");
});
