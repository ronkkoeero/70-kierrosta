// Pentin kartta: elämän paikat ja matkat. Tiedot tulevat sivun JSON-lohkosta, ääriviivat tiedostosta pohja.js. Yksikkö on kilometri.
(function () {
  var T = JSON.parse(document.getElementById("tiedot").textContent), P = window.POHJA;
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("kuva"), ala = svg.parentNode, ryhma = "paikat", nro = 0, ikkuna = null, pohjalla = "", ajossa = 0;
  // Rajaukset: karttapohja (s = Suomi, e = Eurooppa, m = maailma) ja sen vasen, ylä, oikea ja ala
  var RAJAT = { s: ["s", -190, -320, 250, 345], l: ["e", -560, -1960, 1330, -170], e: ["e", -2800, -2050, 2150, 2680], k: ["m", -9700, -8500, 10200, 8500] };
  var hidas = window.matchMedia("(prefers-reduced-motion: reduce)");

  function el(nimi, attrs, isa) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", nimi);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    (isa || svg).appendChild(e);
    return e;
  }
  var maat = {};
  for (var n in P) {
    maat[n] = el("g", { "class": "pohja" });
    el("path", { "class": "maa", d: P[n].maa }, maat[n]);
    el("path", { "class": "suomi", d: P[n].suomi }, maat[n]);
    el("path", { "class": "vesi", d: P[n].vesi }, maat[n]);
  }
  var paalla = el("g", {});

  function lista() { return T[ryhma]; }
  function raja() { return RAJAT[ryhma === "paikat" ? "s" : lista()[nro].r]; }
  function koti(p) { return T.kodit[p.v > 1989 || p.id === "amerikka-1989" ? 1 : 0]; }
  function sama(a, b) { return a.n === b.n; }

  // Rajaus sovitetaan kartta-alan muotoon niin, että koko rajattu alue näkyy
  function rajaus() {
    var r = raja(), w = r[3] - r[1], h = r[4] - r[2], vara = ryhma === "matkat" ? Math.min(36, ala.clientWidth * 0.06) : 0;
    var k = Math.max(w / (ala.clientWidth - 2 * vara), h / (ala.clientHeight - vara / 2)), W = k * ala.clientWidth, H = k * ala.clientHeight;
    return [(r[1] + r[3] - W) / 2, (r[2] + r[4] - H) / 2, W, H];
  }
  var SUUNNAT = { e: [1, 0, "start"], w: [-1, 0, "end"], n: [0, -1, "middle"], s: [0, 1, "middle"],
                  ne: [0.6, -0.8, "start"], nw: [-0.6, -0.8, "end"], sw: [-0.6, 0.8, "end"] };

  // Loiva kaari paikasta toiseen, aina pohjoisen kautta
  function kaari(a, b, osa) {
    var dx = b[0] - a[0], dy = b[1] - a[1], m = dx >= 0 ? osa : -osa;
    return "M" + a[0] + " " + a[1] + "Q" + (a[0] + dx / 2 + dy * m) + " " + (a[1] + dy / 2 - dx * m) + " " + b[0] + " " + b[1];
  }

  // piirto 0–1: kuinka pitkälle uusin reitti on piirtynyt
  function piirra(piirto) {
    var pohja = raja()[0], k = ikkuna[2] / ala.clientWidth, L = lista(), nyt = L[nro], paikat = {};   // k = kilometriä kuvapisteessä
    var xy = function (p) { return p.k[pohja]; };
    svg.setAttribute("viewBox", ikkuna.join(" "));
    paalla.textContent = "";
    if (ryhma === "paikat")
      for (var i = 1; i < nro; i++) el("path", { "class": "reitti", "stroke-width": 0.8 * k, d: kaari(xy(L[i - 1]), xy(L[i]), 0.07) }, paalla);
    var alku = ryhma === "matkat" ? koti(nyt)[pohja] : nro ? xy(L[nro - 1]) : null;
    if (alku) {
      var viiva = el("path", { "class": "reitti nyt", "stroke-width": 1.2 * k, d: kaari(alku, xy(nyt), ryhma === "matkat" ? 0.13 : 0.07) }, paalla);
      if (piirto < 1) { var pit = viiva.getTotalLength(); viiva.setAttribute("stroke-dasharray", pit); viiva.setAttribute("stroke-dashoffset", pit * (1 - piirto)); }
      if (ryhma === "matkat") el("circle", { "class": "piste", cx: alku[0], cy: alku[1], r: 2.2 * k }, paalla);
    }
    // Sama paikka piirretään kerran; tila on tärkein siihen osuvista
    L.forEach(function (p, i) {
      var t = sama(p, nyt) ? 2 : i < nro ? 1 : 0, q = paikat[p.n];
      if (!q || t > q.t) paikat[p.n] = { p: p, t: t };
    });
    Object.keys(paikat).map(function (n) { return paikat[n]; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (q) {
      var p = q.p, c = xy(p), on = q.t === 2, lk = on ? " nyt" : q.t ? "" : " tuleva", s = SUUNNAT[p.d], r = (on ? 6.5 : 2.6) * k, koko = (on ? 16 : 13.5) * k;
      if (on) el("circle", { "class": "rengas", cx: c[0], cy: c[1], r: r, "stroke-width": 1.1 * k }, paalla);
      el("circle", { "class": "piste" + lk, cx: c[0], cy: c[1], r: (on ? 2.8 : 2.6) * k }, paalla);
      // Laajassa rajauksessa näytetään vain saman rajauksen nimet, etteivät ne mene päällekkäin
      if (ryhma === "matkat" && p.r !== nyt.r && !on) return;
      var vali = r + 5 * k, y = c[1] + s[1] * vali + (s[1] > 0 ? koko * 0.75 : s[1] < 0 ? 0 : koko * 0.33);
      var nimi = el("text", { "class": "paikannimi" + lk, x: c[0] + s[0] * vali, y: y, "text-anchor": s[2], "font-size": koko, "stroke-width": 2.5 * k }, paalla);
      nimi.textContent = p.n;
      // Reunan yli menevä nimi siirretään pisteen toiselle puolelle
      var b = nimi.getBBox(), oikea = ikkuna[0] + ikkuna[2] - 4 * k, vasen = ikkuna[0] + 4 * k;
      if (b.x + b.width > oikea || b.x < vasen) {
        var yli = b.x + b.width > oikea;
        nimi.setAttribute("text-anchor", yli ? "end" : "start");
        nimi.setAttribute("x", c[0] + (yli ? -1 : 1) * vali);
        nimi.setAttribute("y", c[1] + koko * 0.33);
      }
    });
    // Valitun paikan nimi on tärkein: sen alle jäävät nimet jätetään pois
    var ylin = paalla.querySelector(".paikannimi.nyt"), y1 = ylin.getBBox();
    paalla.querySelectorAll(".paikannimi:not(.nyt)").forEach(function (m) {
      var b = m.getBBox();
      if (b.x < y1.x + y1.width && b.x + b.width > y1.x && b.y + 3 * k < y1.y + y1.height && b.y + b.height > y1.y + 3 * k) m.remove();
    });
  }

  function siirra(heti) {
    var uusi = raja()[0] !== pohjalla, a = uusi ? null : ikkuna, b = rajaus(), alku = null;
    pohjalla = raja()[0];
    cancelAnimationFrame(ajossa);
    for (var n in maat) maat[n].style.display = n === pohjalla ? "" : "none";
    if (heti || hidas.matches || document.hidden) { ikkuna = b; piirra(1); return; }
    if (!a) a = b;
    ajossa = requestAnimationFrame(function askel(t) {
      alku = alku === null ? t : alku;
      var o = Math.min(1, (t - alku) / 800), e = o < 0.5 ? 4 * o * o * o : 1 - Math.pow(-2 * o + 2, 3) / 2;
      // Koko muuttuu suhteessa, keskipiste sen mukana: zoomaus tuntuu tasaiselta
      var w = a[2] * Math.pow(b[2] / a[2], e), u = a[2] === b[2] ? e : (w - a[2]) / (b[2] - a[2]), h = w * b[3] / b[2];
      var kx = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * u, ky = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * u;
      ikkuna = o < 1 ? [kx - w / 2, ky - h / 2, w, h] : b;
      piirra(e);
      if (o < 1) ajossa = requestAnimationFrame(askel);
    });
  }

  function nayta(r, i, osoite) {
    var ensi = !ikkuna;
    ryhma = r; nro = Math.max(0, Math.min(T[r].length - 1, i));
    var p = lista()[nro];
    $("kartta").dataset.ryhma = r;
    document.querySelectorAll(".valinta button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.ryhma === r); });
    $("laskuri").textContent = nro + 1 + " / " + lista().length;
    $("edellinen").disabled = nro === 0;
    $("seuraava").disabled = nro === lista().length - 1;
    $("nimi").textContent = p.n;
    $("aika").textContent = p.a;
    $("mita").textContent = p.m;
    $("ote").textContent = "”" + p.s.replace(/"/g, "’") + "”";
    $("lue").href = "../lue/" + p.u;
    $("vuosi").href = "../vuodet/#" + p.v;
    $("vuosi").textContent = "Vuosi " + p.v;
    siirra(ensi);
    if (osoite) history.replaceState(null, "", "#" + p.id);
  }

  function osoitteesta() {
    var id = location.hash.slice(1);
    for (var r in { paikat: 1, matkat: 1 })
      for (var i = 0; i < T[r].length; i++) if (T[r][i].id === id) return [r, i];
    return null;
  }

  svg.addEventListener("click", function (e) {
    var b = svg.getBoundingClientRect(), k = ikkuna[2] / b.width, x = ikkuna[0] + (e.clientX - b.left) * k, y = ikkuna[1] + (e.clientY - b.top) * k;
    var L = lista(), paras = null, mat = 44 * k;
    L.forEach(function (p) { var c = p.k[pohjalla], m = Math.hypot(c[0] - x, c[1] - y); if (m < mat) { mat = m; paras = p; } });
    if (!paras) return;
    // Jos samassa paikassa ollaan oltu monta kertaa, uusi painallus vie seuraavaan kertaan
    var samat = L.map(function (p, i) { return sama(p, paras) ? i : -1; }).filter(function (i) { return i >= 0; });
    nayta(ryhma, samat[(samat.indexOf(nro) + 1) % samat.length], true);
  });
  $("edellinen").addEventListener("click", function () { nayta(ryhma, nro - 1, true); });
  $("seuraava").addEventListener("click", function () { nayta(ryhma, nro + 1, true); });
  document.querySelectorAll(".valinta button").forEach(function (b) {
    b.addEventListener("click", function () { if (b.dataset.ryhma !== ryhma) nayta(b.dataset.ryhma, 0, true); });
  });
  window.addEventListener("hashchange", function () {
    var o = osoitteesta();
    if (o) { nayta(o[0], o[1]); $("kartta").scrollIntoView({ block: "start" }); }
  });
  window.addEventListener("resize", function () { siirra(true); });

  $("kartta").hidden = false;
  var o = osoitteesta() || ["paikat", 0];
  nayta(o[0], o[1]);
  // Nimien leveys mitataan uudelleen, kun oikea fontti on latautunut
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ikkuna) siirra(true); });
})();
