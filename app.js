(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var T = window.DeskPickThree, I = window.I18N;
  var lang = "en", programs = [], loaded = false, loadFailed = false;
  var prefs = { os: null, where: null, mode: null };

  function t(k) { return (I.t[lang] && I.t[lang][k]) || I.t.en[k] || k; }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function pickInitial() {
    var saved = null;
    try { saved = localStorage.getItem("deskpickthree-lang"); } catch (e) {}
    var cand = saved || (navigator.language || "en").slice(0, 2).toLowerCase();
    return I.t[cand] ? cand : "en";
  }
  function choices(box, key, items) {
    box.textContent = "";
    items.forEach(function (it) {
      var b = el("button", t(it[1]));
      b.type = "button";
      b.setAttribute("aria-pressed", String(prefs[key] === it[0]));
      b.addEventListener("click", function () {
        prefs[key] = it[0];
        if (prefs.os && prefs.mode && prefs.where) {
          location.hash = [prefs.os, prefs.where, prefs.mode].join("/");
        }
        render();
        box.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      });
      box.appendChild(b);
    });
  }
  function card(p) {
    var c = el("article", null, "card");
    c.appendChild(el("h3", p.name));
    c.appendChild(el("p", p.summary));
    var dl = el("dl");
    function row(k, v) { dl.appendChild(el("dt", k)); var dd = el("dd"); if (typeof v === "string") dd.textContent = v; else dd.appendChild(v); dl.appendChild(dd); }
    row(t("lic"), p.license);
    var r = p.requirements;
    var details = [];
    if (r.ram_gb != null) details.push("RAM " + r.ram_gb + " GB");
    if (r.disk_gb != null) details.push(r.disk_gb + " GB");
    if (r.gpu != null) details.push(t("gpu") + " " + t({none:"gnone", optional:"gopt", required:"greq"}[r.gpu]));
    if (r.notes) details.push(r.notes);
    row(t("req"), details.join(" · ") || t("unknown"));
    row(t("stars"), p.stars.date + ": " + p.stars.count);
    var pk = t(p.models_price.kind);
    row(t("price"), el("span", pk + (p.models_price.note ? " · " + p.models_price.note : ""), "price"));
    c.appendChild(dl);
    var a = el("a", t("link") + " ↗");
    a.setAttribute("aria-label", t("link") + " " + p.name);
    a.href = p.url; a.rel = "noopener noreferrer"; a.target = "_blank";
    c.insertBefore(a, dl);
    return c;
  }
  function render() {
    document.documentElement.lang = lang;
    document.documentElement.dir = I.rtl.indexOf(lang) >= 0 ? "rtl" : "ltr";
    $("lbl-lang").textContent = t("lang");
    $("sub").textContent = t("sub") + (["en","ru"].includes(lang) ? " Skydive" : " · Skydive");
    $("q-os").textContent = t("qos"); $("q-where").textContent = t("qwhere"); $("q-mode").textContent = t("qmode");
    $("h-res").textContent = t("res"); $("h-contrib").textContent = t("contrib");
    $("b-build").textContent = t("build"); $("b-copy").textContent = t("copy");
    choices($("o-os"), "os", [["windows", "win"], ["macos", "mac"], ["linux", "lin"]]);
    choices($("o-where"), "where", [["local", "local"], ["cloud", "cloud"]]);
    choices($("o-mode"), "mode", [["voice", "voice"], ["text", "text"]]);
    var box = $("cards"), msg = $("msg");
    box.textContent = ""; msg.hidden = true; msg.className = "msg";
    if (loadFailed) { msg.textContent = t("bad"); msg.className = "msg err"; msg.hidden = false; return; }
    if (!loaded || !prefs.os || !prefs.where || !prefs.mode) return;
    var res = T.match(programs, { os: prefs.os, strictLocal: prefs.where === "local", mode: prefs.mode });
    if (!res.length) { msg.textContent = t("none"); msg.hidden = false; return; }
    res.forEach(function (p) { box.appendChild(card(p)); });
  }
  function getJSON(path) {
    return fetch(path, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error(path);
      return r.json();
    });
  }
  function load() {
    if (window.catalog) { programs = window.catalog.filter(function (p) {return T.validateEntry(p).length === 0;}); loaded = true; render(); return; }
    getJSON("data/index.json").then(function (ids) {
      if (!Array.isArray(ids)) throw new Error("index");
      return Promise.all(ids.filter(function (i) { return typeof i === "string" && /^[a-z0-9-]{1,64}$/.test(i); })
        .map(function (i) { return getJSON("data/" + i + ".json").catch(function () { return null; }); }));
    }).then(function (list) {
      programs = list.filter(function (p) { return p && T.validateEntry(p).length === 0; });
      loaded = true; render();
    }).catch(function () { loadFailed = true; render(); });
  }
  function buildEntry(f) {
    var checked = function (n) { return Array.prototype.map.call(f.querySelectorAll("input[name=" + n + "]:checked"), function (x) { return x.value; }); };
    var v = function (n) { return f.elements[n].value; };
    return {
      id: v("id").trim(), name: v("name").trim(), url: v("url").trim(), license: v("license").trim(),
      os: checked("os"), local: f.elements.local.checked, modes: checked("modes"),
      requirements: { ram_gb: v("ram_gb") ? Number(v("ram_gb")) : null, disk_gb: v("disk_gb") ? Number(v("disk_gb")) : null, gpu: v("gpu") || null, notes: v("notes").trim() },
      stars: { count: Number(v("stars")), date: v("date") },
      models_price: { kind: v("kind"), note: v("pnote").trim() },
      summary: v("summary").trim()
    };
  }
  function init() {
    var sel = $("lang");
    Object.keys(I.t).forEach(function (k) { var o = el("option", I.names[k]); o.value = k; sel.appendChild(o); });
    lang = pickInitial(); sel.value = lang;
    sel.addEventListener("change", function () {
      lang = sel.value;
      try { localStorage.setItem("deskpickthree-lang", lang); } catch (e) {}
      render();
    });
    $("form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var e = buildEntry(ev.target), errs = T.validateEntry(e), m = $("fmsg"), out = $("out");
      if (errs.length) { m.className = "msg err"; m.textContent = errs.join("; "); out.hidden = true; $("b-copy").hidden = true; return; }
      m.className = "msg"; m.textContent = t("ok") + ": data/" + e.id + ".json";
      out.value = JSON.stringify(e, null, 2) + "\n"; out.hidden = false; $("b-copy").hidden = false;
    });
    $("b-copy").addEventListener("click", function () { $("out").select(); if (navigator.clipboard) navigator.clipboard.writeText($("out").value); });
    function readLink() {
      var m = /^#(windows|macos|linux)\/(local|cloud)\/(text|voice)$/.exec(location.hash);
      if (m && m[1] === prefs.os && m[2] === prefs.where && m[3] === prefs.mode) return;
      if (m) prefs = {os:m[1], where:m[2], mode:m[3]};
      else prefs = {os:null, where:null, mode:null};
      render();
    }
    window.addEventListener("hashchange", readLink);
    readLink(); load();
  }
  init();
})();
