// Lukunäkymä: tekstin koko ja lukukohdan muistaminen (tallentuu vain lukijan omaan selaimeen)
(function () {
  var KOOT = [-2, -1, 0, 1, 2, 3];
  var juuri = document.documentElement;

  function lue(avain) { try { return localStorage.getItem(avain); } catch (e) { return null; } }
  function kirjoita(avain, arvo) { try { localStorage.setItem(avain, arvo); } catch (e) {} }

  // Tekstin koko
  var nappi = document.querySelectorAll(".koko button");
  function nykyinen() { return parseInt(juuri.dataset.koko || "0", 10); }
  function paivitaNapit() {
    var k = nykyinen();
    nappi.forEach(function (b) {
      var s = parseInt(b.dataset.koko, 10);
      b.disabled = (s < 0 && k <= KOOT[0]) || (s > 0 && k >= KOOT[KOOT.length - 1]);
    });
  }
  nappi.forEach(function (b) {
    b.addEventListener("click", function () {
      var luku = document.querySelector(".luku");
      var osuus = luku ? kohta() : 0;
      var k = Math.max(KOOT[0], Math.min(KOOT[KOOT.length - 1], nykyinen() + parseInt(b.dataset.koko, 10)));
      juuri.dataset.koko = String(k);
      kirjoita("lue-koko", String(k));
      paivitaNapit();
      if (luku) siirry(osuus); // pysytään samassa kohdassa tekstiä
    });
  });
  paivitaNapit();

  function kohta() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? window.scrollY / max : 0;
  }
  function siirry(osuus) {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.round(osuus * max));
  }

  // Sisällyspaneeli: "Sisällys" avaa koko luettelon (ilman JavaScriptiä linkki vie sisällyssivulle)
  var paneeli = document.querySelector("dialog.paneeli");
  var avaa = document.querySelector(".avaa-sisallys");
  if (paneeli && avaa && typeof paneeli.showModal === "function") {
    avaa.setAttribute("role", "button");
    avaa.setAttribute("aria-haspopup", "dialog");
    avaa.addEventListener("click", function (e) {
      e.preventDefault();
      paneeli.showModal();
      var nyt = paneeli.querySelector('[aria-current="page"]');
      if (nyt) {
        nyt.parentNode.scrollIntoView({ block: "center" });
        nyt.focus();
      }
    });
    paneeli.querySelector(".sulje").addEventListener("click", function () { paneeli.close(); });
    // Klikkaus paneelin ulkopuolelle (taustalle) sulkee
    paneeli.addEventListener("click", function (e) {
      var r = paneeli.getBoundingClientRect();
      if (e.clientX > r.right || e.clientX < r.left || e.clientY < r.top || e.clientY > r.bottom) paneeli.close();
    });
  }

  // Luvun sivu: tallennetaan lukukohta
  var luku = document.querySelector(".luku");
  if (luku) {
    var sivu = location.pathname.split("/").pop();
    if (location.hash === "#jatka") {
      var tallessa = JSON.parse(lue("lue-kohta") || "null");
      if (tallessa && tallessa.sivu === sivu) {
        window.addEventListener("load", function () { siirry(tallessa.osuus); });
      }
      history.replaceState(null, "", location.pathname);
    }
    var ajastin;
    function tallenna() {
      kirjoita("lue-kohta", JSON.stringify({ sivu: sivu, otsikko: luku.dataset.otsikko, nro: luku.dataset.luku, osuus: kohta() }));
    }
    window.addEventListener("scroll", function () { clearTimeout(ajastin); ajastin = setTimeout(tallenna, 400); }, { passive: true });
    tallenna();
  }

  // Sisällys: "Jatka lukemista" -linkki
  var jatka = document.querySelector(".jatka");
  if (jatka) {
    var t = JSON.parse(lue("lue-kohta") || "null");
    if (t && t.sivu) {
      var a = jatka.querySelector("a");
      a.href = t.sivu + "#jatka";
      a.innerHTML = "";
      a.appendChild(document.createTextNode("Jatka lukemista"));
      var pieni = document.createElement("small");
      pieni.textContent = "Luku " + t.nro + ": " + t.otsikko;
      a.appendChild(pieni);
      jatka.hidden = false;
    }
  }
})();
