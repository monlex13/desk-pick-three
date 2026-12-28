(function (root) {
  "use strict";
  var OS = ["windows", "macos", "linux"], MODES = ["voice", "text"];
  var GPU = ["none", "optional", "required"], KIND = ["free", "paid", "mixed", "unknown"];
  var KEYS = ["id", "name", "url", "license", "os", "local", "modes", "requirements", "stars", "models_price", "summary"];
  var isObj = function (x) { return x !== null && typeof x === "object" && !Array.isArray(x); };
  var str = function (x, min, max) { return typeof x === "string" && x.length >= min && x.length <= max; };
  var num = function (x) { return typeof x === "number" && isFinite(x) && x >= 0; };
  function enumArr(a, allowed) {
    if (!Array.isArray(a) || a.length < 1) return false;
    for (var i = 0; i < a.length; i++) {
      if (allowed.indexOf(a[i]) < 0 || a.indexOf(a[i]) !== i) return false;
    }
    return true;
  }
  function extra(o, allowed, path, e) {
    Object.keys(o).forEach(function (k) { if (allowed.indexOf(k) < 0) e.push(path + k + ": unknown field"); });
  }
  function validateEntry(o) {
    var e = [];
    if (o && o.id === "index") e.push("id: reserved");
    if (!isObj(o)) return ["entry: not an object"];
    extra(o, KEYS.concat("demo"), "", e);
    KEYS.forEach(function (k) { if (!(k in o)) e.push(k + ": missing"); });
    if ("id" in o && !(typeof o.id === "string" && /^[a-z0-9-]{1,64}$/.test(o.id))) e.push("id: bad");
    if ("name" in o && !str(o.name, 1, 80)) e.push("name: bad");
    for (const field of ["url", "demo"]) {
      if (!(field in o)) continue;
      try {
        var url = new URL(o[field]);
        if (url.protocol !== "https:" || url.username || url.password || !/^https:\/\/[^\s]+$/.test(o[field])) e.push(field + ": must be https");
      } catch (err) { e.push(field + ": bad"); }
    }
    if ("license" in o && !str(o.license, 1, 60)) e.push("license: bad");
    if ("os" in o && !enumArr(o.os, OS)) e.push("os: bad");
    if ("local" in o && typeof o.local !== "boolean") e.push("local: must be boolean");
    if ("modes" in o && !enumArr(o.modes, MODES)) e.push("modes: bad");
    if ("summary" in o && !str(o.summary, 1, 280)) e.push("summary: bad");
    var r = o.requirements;
    if ("requirements" in o) {
      if (!isObj(r)) e.push("requirements: not an object");
      else {
        extra(r, ["ram_gb", "disk_gb", "gpu", "notes"], "requirements.", e);
        if (r.ram_gb !== null && !num(r.ram_gb)) e.push("requirements.ram_gb: bad");
        if (r.disk_gb !== null && !num(r.disk_gb)) e.push("requirements.disk_gb: bad");
        if (r.gpu !== null && GPU.indexOf(r.gpu) < 0) e.push("requirements.gpu: bad");
        if (!str(r.notes, 0, 200)) e.push("requirements.notes: bad");
      }
    }
    var s = o.stars;
    if ("stars" in o) {
      if (!isObj(s)) e.push("stars: not an object");
      else {
        extra(s, ["count", "date"], "stars.", e);
        if (!(typeof s.count === "number" && isFinite(s.count) && s.count >= 0 && Math.floor(s.count) === s.count)) e.push("stars.count: bad");
        var ok = typeof s.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.date);
        if (ok) { var d = new Date(s.date + "T00:00:00Z"); ok = !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s.date; }
        if (!ok) e.push("stars.date: bad");
      }
    }
    var m = o.models_price;
    if ("models_price" in o) {
      if (!isObj(m)) e.push("models_price: not an object");
      else {
        extra(m, ["kind", "note"], "models_price.", e);
        if (KIND.indexOf(m.kind) < 0) e.push("models_price.kind: bad");
        if (!str(m.note, 0, 200)) e.push("models_price.note: bad");
      }
    }
    return e;
  }
  // prefs: {os, strictLocal (bool), mode}; returns up to 3 best, by stars
  function match(list, prefs) {
    return list.filter(function (p) {
      return (!prefs.os || p.os.indexOf(prefs.os) >= 0) &&
        (!prefs.strictLocal || p.local === true) &&
        (!prefs.mode || p.modes.indexOf(prefs.mode) >= 0);
    }).sort(function (a, b) { return b.stars.count - a.stars.count || (a.id < b.id ? -1 : 1); }).slice(0, 3);
  }
  var api = { validateEntry: validateEntry, match: match };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DeskPickThree = api;
})(typeof self !== "undefined" ? self : this);
