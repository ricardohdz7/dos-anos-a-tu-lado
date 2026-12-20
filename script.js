(() => {
  "use strict";
  if (new URLSearchParams(location.search).has("borrador")) {
    document.documentElement.classList.add("draft");
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const open = document.getElementById("abrir");
  const envelope = document.querySelector(".envelope");
  const letter = document.getElementById("carta");
  const letterTitle = document.getElementById("carta-titulo");
  const audio = document.getElementById("anniversary-audio");
  const musicControl = document.getElementById("music-control");
  const musicToggle = document.getElementById("music-toggle");
  const musicTitle = document.getElementById("music-title");
  const musicAction = musicToggle?.querySelector(".music-control__action");
  const firstSrc = audio?.dataset.src;
  const nextSrc = audio?.dataset.nextSrc;
  let track = "none";
  let opening = false;
  let compactTimer;
  let resumeOnReturn = false;

  function hearts(parent, count) {
    if (reduced.matches || !parent) return;
    parent.querySelectorAll(".heart-float").forEach(heart => heart.remove());
    for (let i = 0; i < count; i++) {
      const heart = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      heart.setAttribute("viewBox", "0 0 24 24");
      heart.setAttribute("class", "heart-float");
      heart.setAttribute("aria-hidden", "true");
      const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
      shape.setAttribute("d", "M12 21C5.5 16.4 2 12.9 2 8.6a5.2 5.2 0 0 1 9-3.5l1 1 1-1a5.2 5.2 0 0 1 9 3.5c0 4.3-3.5 7.8-10 12.4Z");
      heart.append(shape);
      heart.style.setProperty("--offset", `${(i - (count - 1) / 2) * 34}px`);
      heart.style.setProperty("--delay", `${i * 55}ms`);
      heart.addEventListener("animationend", () => heart.remove(), { once: true });
      setTimeout(() => heart.remove(), 1100 + i * 55);
      parent.append(heart);
    }
  }

  function label(text, playing) {
    if (!musicControl || !musicToggle || !musicAction) return;
    musicControl.dataset.playing = String(playing);
    musicToggle.setAttribute("aria-label", text);
    musicAction.textContent = text;
  }

  function showControl(text, playing) {
    if (!musicControl) return;
    clearTimeout(compactTimer);
    musicControl.hidden = false;
    musicControl.classList.remove("music-control--compact");
    musicControl.classList.toggle("music-control--prompt", !playing);
    label(text, playing);
    if (playing) {
      compactTimer = setTimeout(() => {
        if (audio && !audio.paused && !audio.ended) {
          musicControl.classList.add("music-control--compact");
        }
      }, 4000);
    }
  }

  function stoppedLabel() {
    if (audio?.ended && track === "anchor") return "Escuchar otra vez";
    return track === "anchor" ? "Continuar con música" : "Continuar audio";
  }

  function playCurrent() {
    if (!audio || track === "none") return;
    if (audio.ended) audio.currentTime = 0;
    let request;
    try { request = audio.play(); }
    catch (error) { request = Promise.reject(error); }
    const requestedTrack = track;
    Promise.resolve(request).then(() => {
      if (track !== requestedTrack) return;
      showControl(track === "anchor" ? "Pausar música" : "Pausar audio", true);
    }).catch(error => {
      if (track !== requestedTrack) return;
      if (audio.error || error?.name === "NotSupportedError") {
        if (track === "intro") startAnchor();
        else if (musicControl) musicControl.hidden = true;
      } else {
        showControl(track === "anchor" ? "Continuar con música" : "Escuchar audio", false);
      }
    });
  }

  function startAnchor() {
    if (!audio || track === "anchor") return;
    audio.pause();
    track = "anchor";
    if (musicTitle) musicTitle.textContent = "Anchor · Novo Amor";
    if (!nextSrc) {
      if (musicControl) musicControl.hidden = true;
      return;
    }
    audio.src = nextSrc;
    audio.load();
    showControl("Continuar con música", false);
    playCurrent();
  }

  function startIntro() {
    if (!audio || !firstSrc) return;
    audio.pause();
    track = "intro";
    if (musicTitle) musicTitle.textContent = "Audio de apertura";
    audio.src = firstSrc;
    audio.load();
    showControl("Escuchar audio", false);
    // Se llama dentro del gesto de Abrir, sin esperar a la animación.
    playCurrent();
  }

  function goToLetter() {
    if (reduced.matches) {
      if (location.hash !== "#carta") location.hash = "carta";
      letterTitle?.focus({ preventScroll: true });
    } else {
      try { history.replaceState(null, "", "#carta"); }
      catch { location.hash = "carta"; }
      letter?.scrollIntoView({ behavior: "smooth" });
      letter?.classList.add("letter-section--entered");
      setTimeout(() => letterTitle?.focus({ preventScroll: true }), 550);
    }
    opening = false;
  }

  open?.addEventListener("click", event => {
    if (!audio || !firstSrc) {
      setTimeout(() => letterTitle?.focus({ preventScroll: true }), 0);
      return;
    }
    event.preventDefault();
    if (opening) return;
    opening = true;
    try { startIntro(); }
    catch { showControl("Escuchar audio", false); }
    if (!reduced.matches) {
      letter?.classList.remove("letter-section--entered");
      letter?.classList.add("letter-section--arriving");
    }
    envelope?.classList.remove("envelope--open");
    void envelope?.offsetWidth;
    if (!reduced.matches) {
      envelope?.classList.add("envelope--open");
      hearts(open.parentElement, 8);
    }
    if (reduced.matches) goToLetter();
    else setTimeout(goToLetter, 450);
  });

  musicToggle?.addEventListener("click", () => {
    if (!audio) return;
    if (track === "none") startIntro();
    else if (audio.paused || audio.ended) playCurrent();
    else audio.pause();
  });
  audio?.addEventListener("pause", () => {
    if (track === "none" || musicControl?.hidden || !audio.paused) return;
    showControl(stoppedLabel(), false);
  });
  audio?.addEventListener("ended", () => {
    if (track === "intro") {
      startAnchor();
    } else if (track === "anchor") {
      showControl("Escuchar otra vez", false);
    }
  });
  audio?.addEventListener("error", () => {
    if (track === "intro") startAnchor();
    else if (track === "anchor" && musicControl) musicControl.hidden = true;
  });
  document.querySelector(".skip")?.addEventListener("click", () => {
    if (firstSrc) showControl("Escuchar audio", false);
  });
  if (location.hash === "#carta" && firstSrc) showControl("Escuchar audio", false);
  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) {
      resumeOnReturn = !audio.paused && !audio.ended;
      if (resumeOnReturn) audio.pause();
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      playCurrent();
    }
  });

  const phrases = ["Te amo", "Te amo mil veces", "Eres la única mujer que quiero en mi vida", "Toda la vida"];
  const love = document.getElementById("love-phrase");
  const remember = document.getElementById("recordar");
  let phraseIndex = 0;
  remember?.addEventListener("click", () => {
    phraseIndex = (phraseIndex + 1) % phrases.length;
    if (love) {
      love.textContent = phrases[phraseIndex];
      love.classList.toggle("love__phrase--long", phraseIndex === 2);
    }
    hearts(remember.parentElement, 3);
  });

  // Recuerdos: sin JavaScript cada miniatura es un enlace a la foto completa.
  const thumbs = [...document.querySelectorAll(".recuerdos__lista a")];
  if ("IntersectionObserver" in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("recuerdo--visible");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });
    thumbs.forEach(thumb => {
      thumb.parentElement.classList.add("recuerdo--oculto");
      observer.observe(thumb.parentElement);
    });
  }

  const viewer = document.getElementById("visor");
  if (viewer && typeof viewer.showModal === "function" && thumbs.length) {
    const photo = document.getElementById("visor-foto");
    const count = document.getElementById("visor-cuenta");
    let current = 0;
    let turn = 0;
    let touchStart = null;

    async function show(index, fade) {
      current = (index + thumbs.length) % thumbs.length;
      const thisTurn = ++turn;
      const alt = thumbs[current].querySelector("img").alt;
      count.innerHTML = '<span class="sr-only">Foto </span><span></span><span class="sr-only"></span>';
      count.children[1].textContent = `${current + 1} de ${thumbs.length}`;
      count.children[2].textContent = `: ${alt}`;
      photo.classList.add("visor__foto--oculta");
      if (fade && !reduced.matches) await new Promise(done => setTimeout(done, 200));
      if (thisTurn !== turn) return;
      photo.alt = alt;
      photo.src = thumbs[current].href;
      // Si la foto no carga, se muestra igualmente su descripción.
      try { await photo.decode(); } catch {}
      if (thisTurn !== turn) return;
      photo.classList.remove("visor__foto--oculta");
      new Image().src = thumbs[(current + 1) % thumbs.length].href;
    }

    thumbs.forEach((thumb, index) => {
      thumb.setAttribute("aria-haspopup", "dialog");
      thumb.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        show(index, false);
        viewer.showModal();
      });
    });
    document.getElementById("visor-anterior").addEventListener("click", () => show(current - 1, true));
    document.getElementById("visor-siguiente").addEventListener("click", () => show(current + 1, true));
    document.getElementById("visor-cerrar").addEventListener("click", () => viewer.close());
    viewer.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") show(current - 1, true);
      else if (event.key === "ArrowRight") show(current + 1, true);
    });
    // Deslizar con un solo dedo; con dos se respeta el zoom.
    viewer.addEventListener("touchstart", event => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    viewer.addEventListener("touchend", event => {
      if (!touchStart || (window.visualViewport?.scale ?? 1) > 1) return;
      const dx = event.changedTouches[0].clientX - touchStart.clientX;
      const dy = event.changedTouches[0].clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1), true);
    });
    viewer.addEventListener("close", () => {
      turn++;
      thumbs[current].focus();
    });
  }
})();
