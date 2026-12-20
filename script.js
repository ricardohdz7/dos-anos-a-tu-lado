(() => {
  "use strict";
  if (new URLSearchParams(location.search).has("borrador")) {
    document.documentElement.classList.add("draft");
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const open = document.getElementById("abrir");
  const envelope = document.querySelector(".envelope");
  const cover = document.getElementById("portada");
  const root = document.documentElement;
  const APERTURA = 4100; // ms; suma de las transiciones de .cover--abriendo en styles.css
  const letterTitle = document.getElementById("carta-titulo");
  const audio = document.getElementById("anniversary-audio");
  const musicControl = document.getElementById("music-control");
  const musicToggle = document.getElementById("music-toggle");
  const musicTitle = document.getElementById("music-title");
  const musicAction = musicToggle?.querySelector(".music-control__action");
  const firstSrc = audio?.dataset.src;
  const nextSrc = audio?.dataset.nextSrc;
  let track = "none";
  let started = false;
  let compactTimer;
  let resumeOnReturn = false;

  function hearts(parent, count, life = 1100, step = 55) {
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
      heart.style.setProperty("--delay", `${(i * 5 % count) * step}ms`);
      heart.addEventListener("animationend", () => heart.remove(), { once: true });
      setTimeout(() => heart.remove(), life + count * step);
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
    // Con la carta cerrada no se ofrece el control hasta que el audio haya sonado.
    if (!musicControl || (!playing && !started && root.classList.contains("cerrada"))) return;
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
      started = true;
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
    playCurrent();
  }

  // Suena al cargar si el navegador lo permite; si lo bloquea, con el primer toque o tecla.
  startIntro();
  const wakeEvents = ["click", "touchend", "keydown"];
  function wake() {
    if (!started) playCurrent();
    else wakeEvents.forEach(type => document.removeEventListener(type, wake, true));
  }
  wakeEvents.forEach(type => document.addEventListener(type, wake, true));

  history.scrollRestoration = "manual";
  function enter() {
    root.classList.remove("cerrada");
    scrollTo({ top: 0, behavior: "instant" });
    cover.classList.add("cover--fuera");
    letterTitle.focus({ preventScroll: true });
    if (!started && track !== "none") showControl(track === "anchor" ? "Continuar con música" : "Escuchar audio", false);
    setTimeout(() => { cover.hidden = true; }, 900);
  }

  open.addEventListener("click", event => {
    event.preventDefault();
    if (cover.classList.contains("cover--abriendo")) return;
    const box = envelope.getBoundingClientRect();
    // El sobre abierto y su tarjeta quedan centrados; la luz nace del centro de la tarjeta.
    const top = innerHeight / 2 - box.height * 0.175;
    cover.style.setProperty("--centro", `${top - box.top}px`);
    cover.style.setProperty("--luz", `${top + box.height * 0.1}px`);
    cover.classList.add("cover--abriendo");
    setTimeout(() => hearts(envelope, 14, 2200, 90), 1300);
    setTimeout(enter, APERTURA);
  });
  envelope.addEventListener("click", () => open.click());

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

  // Recuerdos: sin JavaScript la lista se desliza igual; aquí se añaden botones, contador y fundido.
  document.querySelectorAll(".recuerdos").forEach(section => {
    const list = section.querySelector(".recuerdos__lista");
    const slides = [...list.children];
    const bar = section.querySelector(".recuerdos__barra");
    const [count, description] = bar.querySelectorAll(".recuerdos__cuenta span");
    let current = -1;
    let target = 0;
    let settled;

    function update() {
      const index = Math.min(slides.length - 1, Math.max(0, Math.round(list.scrollLeft / list.clientWidth) || 0));
      if (index === current) return;
      slides[current]?.classList.remove("recuerdo--actual");
      slides[current]?.querySelector("video")?.pause();
      current = index;
      slides[index].classList.add("recuerdo--actual");
      const media = slides[index].firstElementChild;
      count.textContent = `${index + 1} de ${slides.length}`;
      description.textContent = `: ${media.alt ?? media.getAttribute("aria-label")}`;
      // Las vecinas se cargan antes de llegar a ellas.
      for (const near of [index - 1, index + 1]) {
        slides[near]?.querySelector("img")?.setAttribute("loading", "eager");
      }
    }

    function go(step) {
      const next = (target + step + slides.length) % slides.length;
      const wraps = Math.abs(next - target) > 1;
      target = next;
      list.scrollTo({ left: next * list.clientWidth, behavior: reduced.matches || wraps ? "instant" : "smooth" });
    }

    list.addEventListener("scroll", () => {
      update();
      clearTimeout(settled);
      settled = setTimeout(() => { target = current; }, 150);
    }, { passive: true });
    bar.addEventListener("click", event => {
      const button = event.target.closest("[data-paso]");
      if (button) go(Number(button.dataset.paso));
    });
    section.addEventListener("keydown", event => {
      if (event.target.closest("video")) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      go(event.key === "ArrowLeft" ? -1 : 1);
    });
    update();
    bar.hidden = false;
    section.classList.add("recuerdos--listo");
  });
})();
