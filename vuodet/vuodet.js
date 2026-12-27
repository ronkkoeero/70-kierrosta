// Pentin vuodet: jana 1926–1996 ja valitun vuoden sisältö. Kaikki tiedot tulevat sivun JSON-lohkosta.
(function () {
  var T = JSON.parse(document.getElementById("tiedot").textContent);
  var ALKU = 1926, LOPPU = 1996, N = LOPPU - ALKU + 1, LUE = "../lue/";
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("kuva"), valitsin = $("valitsin"), vihje = $("vihje"), alue = svg.parentNode;
  var NIMET = ["kasteita", "vihkimisiä", "hautauksia", "saarnoja", "seuroja", "muita"];
  var palkit = {}, merkit = {}, nauhat = [], osoitin, W = 0, C = 0;

  function el(nimi, attrs, sisalto) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", nimi);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (sisalto != null) e.textContent = sisalto;
    svg.appendChild(e);
    return e;
  }
  function h(nimi, luokka, sisalto) {
    var e = document.createElement(nimi);
    if (luokka) e.className = luokka;
    if (sisalto != null) e.textContent = sisalto;
    return e;
  }
  function linkki(teksti, osoite, luokka) { var a = h("a", luokka, teksti); a.href = LUE + osoite; return a; }
  function summa(v) { return (T.tilasto[v] || []).reduce(function (a, b) { return a + b; }, 0); }
  function x(aika) { return (aika - ALKU) * C; }

  var PY = 150, MY = 162, NY = 174, NK = 30, KY = 215, AY = 246, H = 254;
  function piirra() {
    W = alue.clientWidth; C = W / N;
    alue.style.setProperty("--vuosi", C + "px");
    svg.textContent = ""; palkit = {}; merkit = {}; nauhat = [];
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);
    var rako = C > 8 ? 2 : 1, r = Math.min(3, C * 0.36);
    for (var v = ALKU; v <= LOPPU; v++) {
      var s = summa(v);
      if (s) {
        var k = s / 620 * 140, yl = Math.min(3, (C - rako) / 2);
        palkit[v] = el("path", { "class": "palkki-v", d: "M" + (x(v) + rako / 2) + " " + PY + "v" + -(k - yl) + "q0 " + -yl + " " + yl + " " + -yl +
          "h" + (C - rako - 2 * yl) + "q" + yl + " 0 " + yl + " " + yl + "v" + (k - yl) + "z" });
      }
      if (T.tapahtumat[v] || T.matkat[v]) merkit[v] = el("circle", { "class": "merkki-v", cx: x(v) + C / 2, cy: MY, r: r });
    }
    el("line", { "class": "pohja", x1: 0, x2: W, y1: PY, y2: PY });
    T.vaiheet.forEach(function (p) {
      var x0 = x(p.a), x1 = Math.min(W, x(p.l)), lev = Math.max(1.5, x1 - x0 - rako);
      var n = { p: p, r: el("rect", { "class": "nauha" + (p.v ? " virka" : ""), x: x0, y: NY, width: lev, height: NK }) };
      if (p.n) {
        n.t = el("text", { "class": "nauha-nimi", x: x0 + lev / 2, y: NY + 20 }, p.n);
        if (n.t.getComputedTextLength() > lev - 6) { svg.removeChild(n.t); n.t = null; }
      }
      nauhat.push(n);
    });
    el("rect", { "class": "kirjoitus", x: x(T.kirjoitus[0]), y: KY, width: x(T.kirjoitus[1]) - x(T.kirjoitus[0]), height: 4 });
    el("text", { "class": "kirjoitus-nimi", x: x(T.kirjoitus[0]) - 8, y: KY + 7 }, "Pentti kirjoittaa muistelmiaan");
    for (v = 1930; v <= 1990; v += W < 520 ? 20 : 10) el("text", { "class": "asteikko", x: x(v) + C / 2, y: AY }, v);
    osoitin = el("line", { "class": "osoitin", y1: 0, y2: NY + NK });
    merkitse(+valitsin.value);
  }

  function voimassa(v) { return T.vaiheet.filter(function (p) { return p.a < v + 1 && p.l > v + 0.001; }); }
  function vaihda(e, nyt) { if (e) e.classList.toggle("nyt", nyt); }
  function merkitse(v) {
    var omat = voimassa(v), i;
    for (i in palkit) vaihda(palkit[i], +i === v);
    for (i in merkit) vaihda(merkit[i], +i === v);
    nauhat.forEach(function (n) { var on = omat.indexOf(n.p) >= 0; vaihda(n.r, on); vaihda(n.t, on); });
    var kx = x(v) + C / 2;
    osoitin.setAttribute("x1", kx); osoitin.setAttribute("x2", kx);
    osoitin.setAttribute("y2", PY - (summa(v) ? summa(v) / 620 * 140 + 4 : 0));
  }

  function nayta(v, osoiteriville) {
    v = Math.max(ALKU, Math.min(LOPPU, v));
    valitsin.value = v;
    merkitse(v);
    $("numero").textContent = v;
    $("ika").textContent = v === ALKU ? "Syntymävuosi" : "Pentti täyttää " + (v - ALKU) + " vuotta";
    $("edellinen").disabled = v === ALKU;
    $("seuraava").disabled = v === LOPPU;

    var vaihe = $("vaihe"); vaihe.textContent = "";
    voimassa(v).forEach(function (p) { vaihe.appendChild(linkki(p.o.replace(/\s*-+$/, ""), p.u)); });

    var luvut = $("luvut"), rivi = T.tilasto[v]; luvut.textContent = "";
    if (rivi) {
      var dl = h("dl", "luvut");
      rivi.forEach(function (n, i) { var d = h("div"); d.appendChild(h("dt", "", NIMET[i])); d.appendChild(h("dd", "", n)); dl.appendChild(d); });
      luvut.appendChild(dl);
      luvut.appendChild(h("p", "luvut-huom", "Yhteensä " + summa(v) + (v === 1996 ? ", kesäkuun loppuun" : "")));
    }

    var runko = $("runko"); runko.textContent = "";
    var k = T.kuvat[v];
    if (k) {
      var f = h("figure", "valokuva" + (k.h > k.w ? " pysty" : "")), im = h("img");
      im.src = LUE + k.s; im.width = k.w; im.height = k.h; im.alt = "";
      f.appendChild(im); f.appendChild(h("figcaption", "", k.t)); runko.appendChild(f);
    }
    (T.tapahtumat[v] || []).forEach(function (t) {
      var d = h("div", "hetki"), o = h("h3"), q = h("blockquote");
      if (t.p) { o.appendChild(h("span", "paiva", t.p)); o.appendChild(document.createTextNode(" ")); }
      o.appendChild(document.createTextNode(t.o));
      q.appendChild(h("p", "", "”" + t.s.replace(/"/g, "’") + "”"));
      d.appendChild(o); d.appendChild(q); d.appendChild(linkki("Lue kohta kirjasta", t.u, "lue"));
      runko.appendChild(d);
    });
    var m = T.matkat[v];
    if (m) {
      var d = h("div", "hetki"), ul = h("ul", "matkat");
      d.appendChild(h("h3", "", m.length > 1 ? "Matkat" : "Matka"));
      m.forEach(function (t) { var li = h("li"); li.appendChild(linkki(t.o, t.u)); ul.appendChild(li); });
      d.appendChild(ul); runko.appendChild(d);
    }
    if (!runko.firstChild) {
      var p = h("p", "hiljainen", "Tälle vuodelle ei ole tässä poimintoja. Aika on kirjan luvussa ");
      p.appendChild(linkki(voimassa(v)[0].o, voimassa(v)[0].u)); p.appendChild(document.createTextNode("."));
      runko.appendChild(p);
    }
    if (osoiteriville) { clearTimeout(nayta.ajastin); nayta.ajastin = setTimeout(function () { history.replaceState(null, "", "#" + v); }, 250); }
  }

  function osoitteesta() { var v = parseInt(location.hash.slice(1), 10); return v >= ALKU && v <= LOPPU ? v : ALKU; }

  $("jana").hidden = false; $("vuosi").hidden = false;
  valitsin.addEventListener("input", function () { nayta(+valitsin.value, true); });
  $("edellinen").addEventListener("click", function () { nayta(+valitsin.value - 1, true); });
  $("seuraava").addEventListener("click", function () { nayta(+valitsin.value + 1, true); });
  window.addEventListener("hashchange", function () { nayta(osoitteesta()); });
  alue.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var px = e.clientX - alue.getBoundingClientRect().left, v = Math.max(ALKU, Math.min(LOPPU, ALKU + Math.floor(px / C))), s = summa(v);
    vihje.textContent = v + (s ? ": " + s : "");
    vihje.style.left = Math.max(32, Math.min(W - 32, x(v) + C / 2)) + "px";
    vihje.hidden = false;
  });
  alue.addEventListener("pointerleave", function () { vihje.hidden = true; });
  valitsin.value = osoitteesta();
  piirra(); nayta(osoitteesta());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(piirra);
  window.addEventListener("resize", function () { if (alue.clientWidth !== W) piirra(); });
})();
