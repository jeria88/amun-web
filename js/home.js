document.addEventListener('DOMContentLoaded', function () {
  window.__homeReady = true;
  var root = document.documentElement;
  var hero = document.querySelector('.home-hero');
  var stage = document.querySelector('.home-hero__stage');
  var note = document.querySelector('.home-hero__note');
  var pieces = document.querySelectorAll('.reveal, .art-reveal');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Posicionamiento de la firma anclado al sistema compositivo SVG (2560x1440)
  function positionHeroNote() {
    if (!hero || !stage || !note) return;
    var heroRect = hero.getBoundingClientRect();
    var stageRect = stage.getBoundingClientRect();
    var vb = (stage.getAttribute('viewBox') || '0 0 2560 1440').split(/\s+/).map(Number);
    var vx = vb[0], vy = vb[1], vbw = vb[2], vbh = vb[3];
    var w = stageRect.width;
    var h = stageRect.height;
    if (!w || !h || !vbw || !vbh) return;

    // Coincide exactamente con preserveAspectRatio="xMidYMax slice"
    var scale = Math.max(w / vbw, h / vbh);
    var ox = (stageRect.left - heroRect.left) + (w - vbw * scale) / 2;
    var oy = (stageRect.top - heroRect.top) + (h - vbh * scale);
    function toHeroX(svgX) { return ox + (svgX - vx) * scale; }
    function toHeroY(svgY) { return oy + (svgY - vy) * scale; }

    var noteW = note.offsetWidth || 220;
    var noteH = note.offsetHeight || 68;
    var vw = window.innerWidth;

    if (vw <= 600) {
      // Mobile: espacio negativo del cielo a la izquierda de la cabeza de Susana, bajo el navbar
      var susanaHeadLeft = toHeroX(1545);
      var targetX = Math.min(toHeroX(1235), susanaHeadLeft - noteW / 2 - 10);
      var minLeft = 14 + noteW / 2;
      var x = Math.max(minLeft, targetX);
      var y = Math.max(96 + noteH / 2, toHeroY(270));
      hero.style.setProperty('--hero-note-left', x.toFixed(1) + 'px');
      hero.style.setProperty('--hero-note-top', y.toFixed(1) + 'px');
      return;
    }

    // Desktop y Tablet: cielo abierto a la derecha de la cabeza de Susana (fiel al mockup Hero 02)
    var isNarrowTablet = vw > 600 && vw <= 840;
    var susanaHeadRight = toHeroX(isNarrowTablet ? 1945 : 1965);
    var idealX = toHeroX(isNarrowTablet ? 2180 : 2215);
    var idealY = toHeroY(isNarrowTablet ? 300 : 308);

    var rightPad = isNarrowTablet ? 12 : 20;
    var susanaGap = isNarrowTablet ? 12 : 18;
    var maxRightCenter = heroRect.width - rightPad - noteW / 2;
    var minLeftCenter = susanaHeadRight + susanaGap + noteW / 2;
    var finalX = Math.min(idealX, maxRightCenter);
    if (finalX < minLeftCenter) {
      finalX = Math.min(maxRightCenter, minLeftCenter);
    }

    // Mantener despeje bajo el navbar sticky considerando inclinación (-5deg)
    var navClearance = (vw <= 999 ? 76 : (vw <= 1240 ? 82 : 86)) + 16;
    var tiltLift = (noteW / 2) * 0.088;
    var minTopCenter = navClearance + noteH / 2 + tiltLift;
    var finalY = Math.max(idealY, minTopCenter);

    hero.style.setProperty('--hero-note-left', finalX.toFixed(1) + 'px');
    hero.style.setProperty('--hero-note-top', finalY.toFixed(1) + 'px');
  }

  // Encuadre responsive garantizado del escenario SVG (Hero 02)
  function adjustHeroViewBox() {
    if (!stage) return;
    var vw = window.innerWidth;
    if (vw <= 600) {
      stage.setAttribute('viewBox', '890 -220 1540 1660');
      stage.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    } else if (vw <= 999) {
      stage.setAttribute('viewBox', '340 -100 2220 1540');
      stage.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    } else if (vw <= 1240) {
      stage.setAttribute('viewBox', '180 0 2380 1440');
      stage.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    } else if (vw <= 1360) {
      stage.setAttribute('viewBox', '100 0 2460 1440');
      stage.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    } else {
      stage.setAttribute('viewBox', '0 0 2560 1440');
      stage.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    }
    positionHeroNote();
  }
  window.addEventListener('resize', adjustHeroViewBox, { passive: true });
  adjustHeroViewBox();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(positionHeroNote);
  }

  if (reduced || !('IntersectionObserver' in window)) {
    root.classList.remove('home-js');
    if (document.body) document.body.classList.remove('home-js');
    return;
  }

  root.classList.add('home-js');
  if (document.body) document.body.classList.add('home-js');

  function revealPiece(el) {
    if (el.classList.contains('is-visible')) return;
    el.classList.add('is-visible');
    if (el.classList.contains('situation') || el.classList.contains('home-price')) {
      setTimeout(function () { el.classList.add('is-settled'); }, 1150);
    }
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      revealPiece(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

  pieces.forEach(function (piece) { observer.observe(piece); });

  // Disparo garantizado del hero con doble rAF para sincronizar pintura de estilos iniciales
  if (hero) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        hero.classList.add('is-visible');
        hero.querySelectorAll('.reveal').forEach(function (p) {
          p.classList.add('is-visible');
        });
      });
    });
  }

  // Mostrar también piezas saltadas por anclas o scroll rápido.
  function sweep() {
    pieces.forEach(function (piece) {
      if (piece.getBoundingClientRect().top < window.innerHeight * .95) {
        revealPiece(piece);
        observer.unobserve(piece);
      }
    });
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(sweep); }, { passive: true });
  window.addEventListener('pageshow', sweep);
  sweep();
});
