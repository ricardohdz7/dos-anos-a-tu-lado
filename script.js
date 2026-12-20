(() => {
  "use strict";
  if (new URLSearchParams(location.search).has("borrador")) document.documentElement.classList.add("draft");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const open = document.getElementById("abrir");
  const title = document.getElementById("carta-titulo");
  const envelope = document.querySelector(".envelope");
  const audio = document.getElementById("anniversary-audio");
  const musicControl = document.getElementById("music-control");
  const musicToggle = document.getElementById("music-toggle");
  const musicAction = musicToggle?.querySelector(".music-control__action");
  const audioSrc = audio?.dataset.src?.trim();
  let opening = false;
  function updateMusicControl() {
    if (!musicToggle || !musicAction || !audio) return;
    const playing = !audio.paused && !audio.ended;
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.setAttribute("aria-label", playing ? "Pausar música" : "Reproducir música");
    musicAction.textContent = playing ? "Pausar" : "Reproducir";
  }
  function startMusic() {
    if (!audio || !audioSrc) return;
    if (!audio.src) audio.src = audioSrc;
    if (musicControl) musicControl.hidden = false;
    audio.play().then(updateMusicControl).catch(updateMusicControl);
  }
  musicToggle?.addEventListener("click", () => {
    if (!audio || !audioSrc) return;
    if (audio.paused) startMusic();
    else audio.pause();
  });
  audio?.addEventListener("play", updateMusicControl);
  audio?.addEventListener("pause", updateMusicControl);
  audio?.addEventListener("ended", updateMusicControl);
  function hearts(parent, count) {
    if (reduced.matches) return;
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
  open?.addEventListener("click", event => {
    startMusic();
    if (reduced.matches) {
      setTimeout(() => title?.focus({ preventScroll: true }), 0);
      return;
    }
    event.preventDefault();
    if (opening) return;
    opening = true;
    envelope?.classList.remove("envelope--open");
    void envelope?.offsetWidth;
    envelope?.classList.add("envelope--open");
    hearts(open.parentElement, 8);
    setTimeout(() => {
      location.hash = "carta";
      document.getElementById("carta")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => title?.focus({ preventScroll: true }), 0);
      opening = false;
    }, 600);
  });
  const phrases = ["Te amo", "Te amo mil veces", "Eres la única mujer que quiero en mi vida", "Toda la vida"];
  const love = document.getElementById("love-phrase");
  const button = document.getElementById("recordar");
  let phraseIndex = 0;
  button?.addEventListener("click", () => {
    phraseIndex = (phraseIndex + 1) % phrases.length;
    if (love) {
      love.textContent = phrases[phraseIndex];
      love.classList.toggle("love__phrase--long", phraseIndex === 2);
    }
    hearts(button.parentElement, 3);
  });
})();
