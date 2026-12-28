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
    box.replaceChildren(new Option(t("filter_" + key), ""));
    box.setAttribute("aria-label", t("q" + key));
    for (const [value, label] of items) box.add(new Option(t(label), value));
    box.value = prefs[key] || "";
    box.previousElementSibling.textContent = box.selectedOptions[0].textContent;
    box.onchange = function () {
      prefs[key] = box.value || null;
      if (prefs.os && prefs.mode && prefs.where) {
        location.hash = [prefs.os, prefs.where, prefs.mode].join("/");
      } else if (location.hash) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      render();
    };
  }
  function systems(p) {
    return p.os.map(key => t({macos:"mac", windows:"win", linux:"lin"}[key])).join(" · ");
  }
  function link(label, url, program) {
    const a = el("a", label + " ↗");
    a.href = url;
    a.setAttribute("aria-label", label + " " + program);
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    return a;
  }
  function count(p) {
    return "★ " + p.stars.count.toLocaleString(lang);
  }
  const ruLeaders = {
      "walidboulanouar-freefall": "Подсказывает, куда нажать, или действует за вас в выбранном приложении.",
      "saadkamal-opensky": "Находит элементы на экране и выполняет голосовые команды.",
      "lymvista-deskdive": "Подсвечивает цель на экране. Вы сами управляете мышью."
    };
  function card(p, index) {
    const c = el("article", null, "card");
    const head = el("div", null, "title");
    const stars = el("span", count(p), "score");
    stars.title = t("stars") + " " + p.stars.date;
    head.append(el("h3", p.name), stars);
    const ru = lang === "ru" && Object.hasOwn(ruLeaders, p.id) && ruLeaders[p.id];
    const summary = el("p", ru || p.summary, "summary");
    if (!ru) { summary.lang = "en"; summary.dir = "ltr"; }
    c.append(head);
    if (index === 0 && p.demo) {
      const preview = link(t("demo"), p.demo, p.name);
      preview.className = "preview";
      preview.replaceChildren($("preview").content.cloneNode(true));
      c.append(preview);
    }
    c.append(summary);
    const cost = el("p", p.models_price.note, "cost");
    cost.lang = "en";
    cost.dir = "ltr";

    const more = el("details");
    const r = p.requirements, hardware = [];
    if (r.ram_gb != null) hardware.push("RAM " + r.ram_gb + " GB");
    if (r.disk_gb != null) hardware.push(r.disk_gb + " GB");
    if (r.gpu != null) hardware.push(t("gpu") + " " + t({none:"gnone", optional:"gopt", required:"greq"}[r.gpu]));
    if (r.notes) hardware.push(r.notes);
    more.append(el("summary", t("req")), el("p", p.local ? t("local") : t("unverified")), cost, el("p", hardware.join(" · ") || t("unknown")),
      el("p", t("price") + " · " + t(p.models_price.kind)), el("p", t("lic") + " · " + p.license));
    const links = el("div", null, "links");
    links.append(el("span", systems(p), "systems"));
    const project = link(p.name, p.url, "");
    project.textContent = p.name;
    head.firstChild.replaceChildren(project);
    if (p.demo) {
      const demo = link(t("demo"), p.demo, p.name);
      demo.className = "demo";
      links.append(demo);
    } else {
      links.append(link(t("link"), p.url, p.name));
    }
    c.append(more, links);
    return c;
  }
  function catalog() {
    $("all").textContent = t("all") + " · " + programs.length;
    $("name").textContent = t("program");
    $("system").textContent = t("system");
    $("lic").textContent = t("lic");
    $("counts").textContent = "★ GitHub";
    const rows = $("rows");
    rows.textContent = "";
    for (const p of programs) {
      const row = el("tr"), name = el("th");
      name.scope = "row";
      name.append(link(p.name, p.url, ""));
      row.append(name, el("td", systems(p)), el("td", p.license), el("td", count(p)));
      rows.append(row);
    }
  }
  function render() {
    document.documentElement.lang = lang;
    document.documentElement.dir = I.rtl.indexOf(lang) >= 0 ? "rtl" : "ltr";
    $("lbl-lang").textContent = t("lang");
    $("sub").textContent = t("sub");
    $("intro").textContent = t("intro");
    $("reset").textContent = t("reset");
    $("reset").hidden = !prefs.os && !prefs.mode && !prefs.where;
    $("add-mobile").textContent = $("add").textContent = "+ " + t("contrib");
    $("star").setAttribute("aria-label", t("star"));
    $("star").replaceChildren(el("span", "☆ " + t("star"), "full"), el("span", "☆ GitHub", "short"));
    $("asof").textContent = "";
    $("h-res").textContent = ($("reset").hidden ? t("top") : t("res")); $("h-contrib").textContent = t("contrib");
    $("b-build").textContent = t("build"); $("b-copy").textContent = t("copy");
    choices($("o-os"), "os", [["windows", "win"], ["macos", "mac"], ["linux", "lin"]]);
    choices($("o-where"), "where", [["local", "local"], ["cloud", "cloud"]]);
    choices($("o-mode"), "mode", [["voice", "voice"], ["text", "text"]]);
    var box = $("cards"), msg = $("msg");
    box.textContent = ""; msg.hidden = true; msg.className = "msg";
    if (loadFailed) { msg.textContent = t("bad"); msg.className = "msg err"; msg.hidden = false; return; }
    if (!loaded) return;
    if ($("rows").lang !== lang) {
      catalog();
      $("rows").lang = lang;
    }
    var res = T.match(programs, { os: prefs.os, strictLocal: prefs.where === "local", mode: prefs.mode });
    if (!res.length) { msg.textContent = t("none"); msg.hidden = false; return; }
    const date = res.every(p => p.stars.date === res[0].stars.date) ? res[0].stars.date : null;
    if (date) $("asof").textContent = t("stars") + " " + date;
    res.forEach(function (p, index) { box.appendChild(card(p, index)); });
  }
  function getJSON(path) {
    return fetch(path, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error(path);
      return r.json();
    });
  }
  function show(entries) {
    programs = entries.filter(p => p && T.validateEntry(p).length === 0)
      .sort((a,b) => b.stars.count - a.stars.count);
    loaded = true;
    render();
  }
  function load() {
    const rows = $("rows").querySelectorAll("[data-entry]");
    if (rows.length) {
      try { return show(Array.from(rows, row => JSON.parse(row.dataset.entry))); }
      catch (err) { /* Fall back to the program files. */ }
    }
    if (Array.isArray(window.catalog)) return show(window.catalog);
    getJSON("data/index.json").then(function (ids) {
      if (!Array.isArray(ids)) throw new Error("index");
      return Promise.all(ids.filter(function (i) { return typeof i === "string" && /^[a-z0-9-]{1,64}$/.test(i); })
        .map(function (i) { return getJSON("data/" + i + ".json").catch(function () { return null; }); }));
    }).then(show).catch(function () { loadFailed = true; render(); });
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
      ...(v("demo").trim() ? {demo:v("demo").trim()} : {}),
      summary: v("summary").trim()
    };
  }
  function init() {
    $("add-mobile").hidden = $("add").hidden = false;
    $("add-mobile").onclick = () => $("add").click();
    $("contrib").hidden = true;
    $("add").addEventListener("click", function () {
      $("contrib").hidden = false;
      $("contrib").open = !$("contrib").open;
      if ($("contrib").open) $("contrib").querySelector("summary").focus();
    });
    $("contrib").addEventListener("toggle", function () {
      for (const id of ["add","add-mobile"]) $(id).setAttribute("aria-expanded", String($("contrib").open));
      $("contrib").hidden = !$("contrib").open;
    });
    $("reset").addEventListener("click", function () {
      history.replaceState(null, "", location.pathname + location.search);
      readLink();
      $("o-os").focus({preventScroll:true});
    });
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
