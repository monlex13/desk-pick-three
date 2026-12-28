"use strict";
var fs = require("fs"), path = require("path"), assert = require("assert");
var T = require("../validate.js");
var fake = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures/fake-entry.json"), "utf8"));
assert.deepStrictEqual(T.validateEntry(fake), []);
var bad = JSON.parse(JSON.stringify(fake)); bad.url = "http://x"; bad.extra = 1; bad.stars.date = "2026-02-30";
assert.strictEqual(T.validateEntry(bad).length, 3);
assert.strictEqual(T.match([fake], { os: "linux", strictLocal: true, mode: "voice" }).length, 1);
assert.strictEqual(T.match([fake], { os: "windows", strictLocal: false, mode: "text" }).length, 0);
var cloud = JSON.parse(JSON.stringify(fake)); cloud.id = "c"; cloud.local = false;
assert.strictEqual(T.match([cloud], { os: "linux", strictLocal: true, mode: "text" }).length, 0);
var many = [1, 2, 3, 4].map(function (i) { var x = JSON.parse(JSON.stringify(fake)); x.id = "p" + i; x.stars.count = i; return x; });
assert.deepStrictEqual(T.match(many, { os: "linux", strictLocal: false, mode: "text" }).map(function (p) { return p.id; }), ["p4", "p3", "p2"]);
var shown = fs.readFileSync(path.join(__dirname, "../data/index.json"), "utf8");
assert.ok(shown.indexOf("fake") < 0, "fake entry must not be in data");
var I = require("../i18n.js");
var langs = Object.keys(I.t);
assert.strictEqual(langs.length, 21);
var keys = Object.keys(I.t.en);
langs.forEach(function (l) {
  assert.deepStrictEqual(Object.keys(I.t[l]), keys, l);
  assert.ok(I.names[l], l);
  keys.forEach(function (k) { assert.ok(I.t[l][k].length > 0, l + "." + k); });
});
assert.deepStrictEqual(I.rtl, ["ar", "he", "fa"]);
console.log("ok");

const ids = JSON.parse(shown);
assert.equal(new Set(ids).size, ids.length);
const catalog = ids.map(id => {
  assert(/^[a-z0-9-]{1,64}$/.test(id) && id !== "index");
  const entry = JSON.parse(fs.readFileSync(path.join(__dirname, "../data", id + ".json"), "utf8"));
  assert.equal(id, entry.id);
  assert.deepEqual(T.validateEntry(entry), [], id);
  const url = new URL(entry.url);
  assert(url.protocol === "https:" && !url.username && !url.password);
  return entry;
});
for (const os of ["windows", "linux", "macos"]) {
  for (const strictLocal of [true, false]) {
    for (const mode of ["text", "voice"]) {
      const results = T.match(catalog, {os, strictLocal, mode});
      const eligible = catalog.filter(x => x.os.includes(os) && x.modes.includes(mode) && (!strictLocal || x.local));
      assert.equal(results.length, Math.min(eligible.length, 3));
      assert(results.every(x => eligible.includes(x)));
    }
  }
}
assert(T.validateEntry({...fake, id:"index"}).length > 0);
console.log("Checked", ids.length, "entries and 12 filter combinations");
assert.deepEqual(T.match(many, {}).map(x => x.id), ["p4", "p3", "p2"]);
for (const prefs of [{os:"linux"}, {mode:"voice"}, {strictLocal:true}, {mode:"text",os:"windows"}]) {
  const expected = catalog.filter(x => (!prefs.os || x.os.includes(prefs.os)) &&
    (!prefs.mode || x.modes.includes(prefs.mode)) && (!prefs.strictLocal || x.local));
  expected.sort((a,b) => b.stars.count - a.stars.count || a.id.localeCompare(b.id));
  assert.deepEqual(T.match(catalog, prefs), expected.slice(0,3));
}
assert.deepEqual(T.validateEntry({...fake, demo:"https://example.org/demo"}), []);
assert(T.validateEntry({...fake, demo:"javascript:void(0)"}).length);
