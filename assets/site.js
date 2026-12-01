/* Shared behaviour for the four comparison pages.
   Every number on screen comes from data/probe_<teacher>.json, written by the
   run that produced the figures. Nothing is typed in by hand. */
(function () {
  "use strict";

  var RUNS = [
    { key: "medium", label: "ResNet-50" },
    { key: "big", label: "ViT-L/16" }
  ];

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    return n;
  }
  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + "%"; }
  function millions(x, d) { return (x / 1e6).toFixed(d === undefined ? 1 : d) + " M"; }
  function gflops(x) { return (x / 1e9).toFixed(2) + " GFLOPs"; }
  function base(p) { return p.split("/").pop(); }

  /* ---------- chrome ---------- */
  var btn = $("#themebtn");
  var saved = null;
  try { saved = localStorage.getItem("pairs.theme"); } catch (e) { /* private mode */ }
  if (saved) document.documentElement.setAttribute("data-theme", saved);
  if (btn) btn.addEventListener("click", function () {
    var now = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", now);
    try { localStorage.setItem("pairs.theme", now); } catch (e) { /* ignore */ }
  });

  window.addEventListener("scroll", function () {
    var d = document.documentElement;
    var p = d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight);
    var bar = $("#progress");
    if (bar) bar.style.width = (p * 100).toFixed(2) + "%";
  }, { passive: true });

  /* ---------- data ---------- */
  var CACHE = {};
  function load(key) {
    if (CACHE[key]) return Promise.resolve(CACHE[key]);
    return fetch("data/probe_" + key + ".json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { CACHE[key] = j; return j; });
  }

  function current() {
    var k = null;
    try { k = localStorage.getItem("pairs.teacher"); } catch (e) { /* ignore */ }
    for (var i = 0; i < RUNS.length; i++) if (RUNS[i].key === k) return k;
    return RUNS[0].key;
  }
  function remember(k) {
    try { localStorage.setItem("pairs.teacher", k); } catch (e) { /* ignore */ }
  }

  function metaLine(D) {
    return millions(D.teacher_params) + " teacher \u2192 " + millions(D.student_params, 2) +
      " student \u00b7 " + D.up + " px \u00b7 " + D.epochs + " training epochs \u00b7 " +
      D.test_images.toLocaleString() + " held-out images";
  }

  /* ---------- per-class ---------- */
  function renderPerClass(D) {
    var grid = $("#pair");
    grid.textContent = "";

    var cols = [
      { title: "Teacher \u00b7 " + D.teacher, note: millions(D.teacher_params) + " parameters \u00b7 " + pct(D.teacher_acc),
        field: "teacher", conf: "teacher_conf" },
      { title: "Student \u00b7 distilled", note: millions(D.student_params, 2) + " parameters \u00b7 " + pct(D.student_acc),
        field: "student", conf: "student_conf" }
    ];

    cols.forEach(function (c) {
      var col = el("div", "pcol");
      col.appendChild(el("h3", "", c.title));
      col.appendChild(el("p", "pnote", c.note));
      D.per_class.forEach(function (row) {
        var r = el("div", "prow");
        r.appendChild(el("span", "nm", row.class));
        var track = el("div", "track");
        var fill = el("i");
        fill.style.width = Math.max(1, Math.min(100, row[c.field] * 100)).toFixed(1) + "%";
        track.appendChild(fill);
        r.appendChild(track);
        r.appendChild(el("span", "v", pct(row[c.field])));
        col.appendChild(r);
        col.appendChild(el("div", "psub", "confidence " + pct(row[c.conf]) + " \u00b7 " + row.n + " images"));
      });
      grid.appendChild(col);
    });

    var gap = (D.student_acc - D.teacher_acc) * 100;
    var worst = null, best = null;
    D.per_class.forEach(function (r) {
      var d = r.teacher - r.student;
      if (!worst || d > worst.d) worst = { d: d, row: r };
      if (!best || d < best.d) best = { d: d, row: r };
    });
    var read = $("#readout");
    if (read) {
      var bestTxt = best.d < 0
        ? "its best class is <b>" + best.row.class + "</b>, where it leads the teacher by " +
          Math.abs(best.d * 100).toFixed(1) + " points"
        : "its best class is <b>" + best.row.class + "</b>, only " + (best.d * 100).toFixed(1) +
          " points down";
      read.innerHTML = "Across the ten classes the student lands <b>" + Math.abs(gap).toFixed(1) +
        " points</b> " + (gap < 0 ? "below" : "above") + " the teacher. The widest gap is <b>" +
        worst.row.class + "</b>, " + (worst.d * 100).toFixed(1) + " points down. And " + bestTxt + ".";
    }

    var tbl = $("#table");
    if (tbl) {
      var html = "<caption>" + D.teacher + " and its student, one row per class.</caption>" +
        "<thead><tr><th>Class</th><th>Images</th><th>Teacher</th><th>Student</th><th>Gap</th>" +
        "<th>Teacher conf.</th><th>Student conf.</th></tr></thead><tbody>";
      D.per_class.forEach(function (r) {
        html += "<tr><td>" + r.class + "</td><td class='num'>" + r.n + "</td>" +
          "<td>" + pct(r.teacher) + "</td><td>" + pct(r.student) + "</td>" +
          "<td class='num'>" + ((r.student - r.teacher) * 100).toFixed(1) + "</td>" +
          "<td class='num'>" + pct(r.teacher_conf) + "</td><td class='num'>" + pct(r.student_conf) + "</td></tr>";
      });
      tbl.innerHTML = html + "</tbody>";
    }
  }

  /* ---------- divergence ---------- */
  function renderDiverge(D) {
    var dv = $("#diverge"), sum = $("#diverge-sum");
    if (!dv) return;
    dv.textContent = "";
    var DIV = D.diverge;
    DIV.rows.forEach(function (r) {
      var row = el("div", "drow");
      var im = el("img", "dtile");
      im.src = "data/figures/tiles/" + base(r.tile);
      im.alt = "held-out test image, true label " + r.true;
      im.loading = "lazy";
      row.appendChild(im);
      row.appendChild(el("span", "dtrue", "true: " + r.true));
      var t = el("span", "dans");
      t.innerHTML = "teacher <b>" + r.teacher + "</b> " + Math.round(r.teacher_conf * 100) + "%";
      row.appendChild(t);
      var s = el("span", "dans");
      s.innerHTML = "student <b>" + r.student + "</b> " + Math.round(r.student_conf * 100) + "%";
      row.appendChild(s);
      var track = el("div", "dtrack");
      var fill = el("i");
      fill.style.width = Math.max(1.5, Math.min(100, r.tv * 100)).toFixed(1) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "dval", r.tv.toFixed(2)));
      dv.appendChild(row);
    });

    var worst = DIV.rows[DIV.worst];
    var same = DIV.rows.filter(function (r) { return r.teacher === r.student; }).length;
    if (sum) {
      sum.innerHTML = "Mean total variation over " + DIV.rows.length + " images: <b>" +
        DIV.mean_tv.toFixed(3) + "</b>. The two models give the same top answer on <b>" +
        same + " of " + DIV.rows.length + "</b>. The widest split is row " + (DIV.worst + 1) +
        ": teacher says <b>" + worst.teacher + "</b>, student says <b>" + worst.student +
        "</b>. A bar near zero means the distributions agree even when the answer does.";
    }
  }

  /* ---------- generated ----------
     The sheet is cut into one file per cell by tools/split_generated.py, so each
     picture carries its own class label and model label in the grid below. */
  function renderGenerated(D, key) {
    var box = $("#gen");
    if (!box) return;
    box.textContent = "";
    var g = D.generated || [];
    var classes = g[1] || [];
    if (!g[0] || !classes.length) {
      box.innerHTML = "<div class='pending'>No figure in this run.</div>";
      return;
    }
    box.className = "gengrid";

    var head = ["", "Teacher \u00b7 " + D.teacher, "Student \u00b7 " + millions(D.student_params, 2)];
    head.forEach(function (t, i) {
      box.appendChild(el("div", "hd " + (i === 1 ? "t" : i === 2 ? "s" : ""), t));
    });

    classes.forEach(function (cls, row) {
      var lab = el("div", "cls", cls);
      lab.appendChild(el("span", "", "row " + (row + 1) + " of " + classes.length));
      box.appendChild(lab);

      ["teacher", "student"].forEach(function (who) {
        var fig = el("figure", "gencell");
        var img = el("img");
        img.src = "data/figures/gen/" + key + "_" + cls + "_" + who + ".png";
        img.alt = cls + " as drawn by the " + who;
        img.width = 224; img.height = 224;
        img.loading = "lazy";
        fig.appendChild(img);
        fig.appendChild(el("figcaption", "", who + " \u00b7 " + cls));
        box.appendChild(fig);
      });
    });

    var read = $("#readout");
    if (read) {
      read.innerHTML = "Each row is one class; the left picture is what the teacher maximises, " +
        "the right what the student maximises. The teacher is pushing one of its 1,000 ImageNet " +
        "logits, the student one of its ten CIFAR scores, so the two sides are not optimising the " +
        "same objective even though they see the same class name.";
    }
  }

  /* ---------- cams ---------- */
  function renderLooked(D, key) {
    var box = $("#cam");
    if (!box) return;
    box.textContent = "";
    var c = D.cams || [];
    if (!c[0] || !c[1]) {
      box.innerHTML = "<div class='pending'>No figure in this run.</div>";
      return;
    }

    /* One cell per row and column, cut from the sheet by tools/split_cams.py,
       so each heat map carries the true class and the answer it produced. */
    box.className = "gengrid four";
    ["", "Input", "Teacher \u00b7 " + D.teacher, "Student \u00b7 " + millions(D.student_params, 2)]
      .forEach(function (t, i) {
        box.appendChild(el("div", "hd " + (i === 2 ? "t" : i === 3 ? "s" : ""), t));
      });

    c[1].forEach(function (r, i) {
      var lab = el("div", "cls", "true: " + r.true);
      lab.appendChild(el("span", "", "row " + (i + 1) + " of " + c[1].length));
      box.appendChild(lab);

      ["input", "teacher", "student"].forEach(function (who) {
        var fig = el("figure", "gencell");
        var img = el("img");
        img.src = "data/figures/cam/" + key + "_" + (i + 1) + "_" + who + ".png";
        img.width = 128; img.height = 128;
        img.loading = "lazy";
        var said = who === "input" ? null : r[who];
        img.alt = who === "input" ? "test image, true label " + r.true
          : who + " heat map for " + r.true + ", answered " + said;
        fig.appendChild(img);

        var cap = el("figcaption");
        if (said === null) {
          cap.textContent = "input \u00b7 224 px";
        } else {
          var mark = said === r.true ? "<span class='ok'>\u2713</span>" : "<span class='bad'>\u2717</span>";
          cap.innerHTML = who + " said " + said + " " + mark;
        }
        fig.appendChild(cap);
        box.appendChild(fig);
      });
    });

    var tbl = $("#table");
    if (tbl) {
      var html = "<caption>What each model answered on the six rows above.</caption>" +
        "<thead><tr><th>Row</th><th>True</th><th>Teacher</th><th>Student</th></tr></thead><tbody>";
      c[1].forEach(function (r, i) {
        html += "<tr><td class='num'>" + (i + 1) + "</td><td>" + r.true + "</td><td>" +
          r.teacher + "</td><td>" + r.student + "</td></tr>";
      });
      tbl.innerHTML = html + "</tbody>";
    }

    var right = c[1].filter(function (r) { return r.teacher === r.true; }).length;
    var sright = c[1].filter(function (r) { return r.student === r.true; }).length;
    var split = [];
    c[1].forEach(function (r, i) {
      if ((r.teacher === r.true) !== (r.student === r.true)) {
        split.push("row " + (i + 1) + " (true " + r.true + ", teacher " + r.teacher + ", student " + r.student + ")");
      }
    });
    var read = $("#readout");
    if (read) {
      read.innerHTML = "On these six the teacher is right <b>" + right + " times</b> and the " +
        "student <b>" + sright + "</b>. They split on " + split.length + " of them" +
        (split.length ? ": " + split.join("; ") : "") + ".";
    }
  }

  /* ---------- wiring ---------- */
  var page = document.body.getAttribute("data-page");
  var renderers = {
    "per-class": renderPerClass,
    divergence: renderDiverge,
    generated: renderGenerated,
    looked: renderLooked
  };

  function show(key) {
    load(key).then(function (D) {
      var meta = $("#meta");
      if (meta) meta.textContent = metaLine(D);
      var fn = renderers[page];
      if (fn) fn(D, key);
    }).catch(function (e) {
      var box = $("#pair") || $("#gen") || $("#cam") || $("#diverge");
      if (box) box.innerHTML = "<div class='pending'><b>Could not load the run file.</b> " +
        e.message + ". Serve this folder over HTTP.</div>";
    });
  }

  var tabs = $("#switch");
  if (tabs) {
    RUNS.forEach(function (r) {
      var b = el("button", "tab", r.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", r.key === current() ? "true" : "false");
      b.addEventListener("click", function () {
        [].forEach.call(tabs.children, function (c) {
          c.setAttribute("aria-selected", c === b ? "true" : "false");
        });
        remember(r.key);
        show(r.key);
      });
      tabs.appendChild(b);
    });
  }

  if (page && renderers[page]) show(current());
})();
