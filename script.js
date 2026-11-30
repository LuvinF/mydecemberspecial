(() => {
  "use strict";
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Opening password gate. This is a client-side welcome screen, not secure authentication.
  const ENTRY_PASSWORD = "DAMONMAS1924";
  const entryGate = $("#entryGate");
  const entryPasswordForm = $("#entryPasswordForm");
  const entryPasswordInput = $("#entryPassword");
  const entryFeedback = $("#entryFeedback");
  entryPasswordForm.addEventListener("submit", event => {
    event.preventDefault();
    if (entryPasswordInput.value.trim().toUpperCase() === ENTRY_PASSWORD) {
      entryFeedback.textContent = "";
      entryGate.hidden = true;
      document.body.classList.remove("password-locked");
      // The password submit is a user gesture, so browsers can allow music to start here.
      const openingMusic = $("#backgroundMusic");
      const musicButton = $("#musicToggle");
      openingMusic.volume = 0.7;
      openingMusic.play().then(() => {
        musicButton.setAttribute("aria-pressed", "true");
        musicButton.setAttribute("aria-label", "Pause background music");
        $(".music-label", musicButton).textContent = "Music on";
      }).catch(() => {
        // If the browser or missing audio file blocks playback, the music button remains available.
      });
      $("#enterButton").focus({ preventScroll: true });
    } else {
      entryFeedback.textContent = "That's not quite it, my love. Try again. ♡";
      entryPasswordInput.select();
    }
  });

  // A quiet, low-count canvas ambience: petals and snow share one render loop.
  const canvas = $("#atmosphere");
  const ctx = canvas.getContext("2d", { alpha: true });
  let width = 0, height = 0, particles = [], frame = 0;
  const particleCount = reduceMotion ? 0 : (window.innerWidth < 600 ? 24 : 48);
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function makeParticle(randomY = false) {
    return { x: Math.random() * width, y: randomY ? Math.random() * height : -20,
      size: 2 + Math.random() * 4, speed: .25 + Math.random() * .7,
      drift: (Math.random() - .5) * .55, angle: Math.random() * 6.28,
      spin: (Math.random() - .5) * .025, alpha: .25 + Math.random() * .5,
      snow: Math.random() > .48 };
  }
  function initParticles() { particles = Array.from({ length: particleCount }, () => makeParticle(true)); }
  function drawParticles() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => {
      p.y += p.speed; p.x += p.drift + Math.sin(p.y * .012) * .18; p.angle += p.spin;
      if (p.y > height + 15) Object.assign(p, makeParticle());
      if (p.x < -15) p.x = width + 10; if (p.x > width + 15) p.x = -10;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle); ctx.globalAlpha = p.alpha;
      if (p.snow) {
        ctx.fillStyle = "#fff3f4"; ctx.beginPath(); ctx.arc(0, 0, p.size * .55, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#d987a0"; ctx.beginPath(); ctx.ellipse(0, 0, p.size * .65, p.size * 1.3, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
    if (!reduceMotion) frame = requestAnimationFrame(drawParticles);
  }
  resizeCanvas(); initParticles(); if (!reduceMotion) drawParticles();
  window.addEventListener("resize", () => { resizeCanvas(); initParticles(); }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else if (!reduceMotion) drawParticles();
  });

  // Scroll reveals.
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); revealObserver.unobserve(entry.target); }
    });
  }, { threshold: .12 });
  $$(".reveal").forEach(el => revealObserver.observe(el));

  $("#enterButton").addEventListener("click", () => {
    document.body.classList.add("story-entered");
    $("#counter").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    burstHearts(window.innerWidth / 2, window.innerHeight / 2);
  });

  // Calendar-aware relationship elapsed time from local midnight on 1 June 2026.
  const startDate = new Date(2026, 5, 1, 0, 0, 0);
  const timeEls = Object.fromEntries(["months", "days", "hours", "minutes", "seconds"].map(k => [k, $(`[data-time="${k}"]`)]));
  function elapsedParts(now) {
    if (now < startDate) return { months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
    let cursor = new Date(startDate), months = 0;
    while (true) {
      const next = new Date(cursor); next.setMonth(next.getMonth() + 1);
      if (next <= now) { cursor = next; months++; } else break;
    }
    let remainder = Math.floor((now - cursor) / 1000);
    const days = Math.floor(remainder / 86400); remainder %= 86400;
    const hours = Math.floor(remainder / 3600); remainder %= 3600;
    const minutes = Math.floor(remainder / 60), seconds = remainder % 60;
    return { months, days, hours, minutes, seconds };
  }
  function updateCounter() {
    const parts = elapsedParts(new Date());
    Object.entries(parts).forEach(([key, value]) => {
      const formatted = ["hours", "minutes", "seconds"].includes(key) ? String(value).padStart(2, "0") : String(value);
      if (timeEls[key].textContent !== formatted) {
        timeEls[key].textContent = formatted;
        timeEls[key].animate?.([{ opacity: .45, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 350, easing: "ease-out" });
      }
    });
  }
  updateCounter(); setInterval(updateCounter, 1000);

  // Rose garden messages and heart bursts.
  const gardenMessage = $("#gardenMessage");
  $$(".rose-bloom").forEach(rose => rose.addEventListener("click", event => {
    gardenMessage.textContent = rose.dataset.message;
    const rect = rose.getBoundingClientRect();
    burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }));
  function burstHearts(x, y) {
    if (reduceMotion) return;
    for (let i = 0; i < 9; i++) {
      const heart = document.createElement("span");
      heart.textContent = i % 2 ? "✦" : "♡";
      Object.assign(heart.style, { position: "fixed", left: `${x}px`, top: `${y}px`, zIndex: 30,
        color: i % 2 ? "#e8c783" : "#f0a9bc", pointerEvents: "none", fontSize: `${12 + Math.random() * 12}px` });
      document.body.appendChild(heart);
      const dx = (Math.random() - .5) * 150, dy = -30 - Math.random() * 110;
      const animation = heart.animate([{ transform: "translate(0,0) scale(.5)", opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) scale(1.25)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.15,.7,.25,1)" });
      animation.onfinish = () => heart.remove();
    }
  }

  // Story cards turn open.
  $$(".chapter-open").forEach(button => button.addEventListener("click", () => {
    const card = button.closest(".chapter-card");
    const open = card.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    button.innerHTML = open ? 'Close this page <span>↙</span>' : 'Turn this page <span>↗</span>';
  }));

  // Letter reveal. The full copy is already in the document for accessibility.
  $("#letterButton").addEventListener("click", () => {
    const wrap = $(".letter-wrap");
    const isOpen = wrap.classList.toggle("open");
    $("#letterButton").innerHTML = isOpen ? 'Close my heart <span>♡</span>' : 'Open my heart <span>♡</span>';
    $("#letterButton").setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      wrap.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      const paragraphs = $$(".letter-preview p");
      paragraphs.forEach((p, index) => {
        p.style.opacity = "0";
        p.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
          { delay: 280 + index * 380, duration: 650, fill: "forwards", easing: "ease-out" });
      });
    }
  });

  // Replace placeholder cards with local photographs if files exist; missing files stay graceful.
  $$(".photo-card").forEach(card => {
    const imagePath = card.dataset.full;
    const img = new Image();
    img.onload = () => {
      const placeholder = $(".photo-placeholder", card);
      placeholder.replaceWith(Object.assign(document.createElement("img"), {
        src: imagePath, alt: card.dataset.caption, loading: "lazy",
        style: "display:block;width:100%;aspect-ratio:4/3;object-fit:cover"
      }));
    };
    img.src = imagePath;
  });
  const lightbox = $("#lightbox");
  $$(".photo-card").forEach(card => card.addEventListener("click", () => {
    const img = new Image();
    img.onload = () => { $("#lightboxImage").src = card.dataset.full; $("#lightboxCaption").textContent = card.dataset.caption; lightbox.hidden = false; $("#lightboxClose").focus(); };
    img.onerror = () => showToast("This illustration could not be opened.");
    img.src = card.dataset.full;
  }));
  function closeLightbox() { lightbox.hidden = true; }
  $("#lightboxClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeLightbox(); });

  // Music only starts after a deliberate user action.
  const music = $("#backgroundMusic"), musicToggle = $("#musicToggle");
  musicToggle.addEventListener("click", async () => {
    if (music.paused) {
      try { await music.play(); musicToggle.setAttribute("aria-pressed", "true"); musicToggle.setAttribute("aria-label", "Pause background music"); $(".music-label", musicToggle).textContent = "Music on"; }
      catch { showToast("Add music/our-song.mp3 to enable your song."); }
    } else {
      music.pause(); musicToggle.setAttribute("aria-pressed", "false"); musicToggle.setAttribute("aria-label", "Play background music"); $(".music-label", musicToggle).textContent = "Music off";
    }
  });

  // Client-side Christmas password gate.
  // This is a playful lock only: the password is visible in the JavaScript source.
  const CHRISTMAS_PASSWORD = "ROSEMAS2026";
  const unlockForm = $("#unlockForm"), passwordInput = $("#secretPassword"), feedback = $("#unlockFeedback");
  unlockForm.addEventListener("submit", event => {
    event.preventDefault();
    if (passwordInput.value === CHRISTMAS_PASSWORD) {
      feedback.textContent = "";
      revealChristmas();
    } else {
      feedback.textContent = "Almost, my love... try again. ❤️";
      passwordInput.select();
    }
  });
  function revealChristmas() {
    const world = $("#christmasWorld");
    world.hidden = false;
    world.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    document.body.classList.add("christmas-unlocked");
    $("#christmasLetterText").textContent =
      "Rose, if I could wrap up one feeling and place it beneath the tree, it would be the feeling I get knowing you are in my life. I hope this season gives you soft mornings, loud laughter, warm hugs and a hundred reasons to smile. Wherever the next chapter takes us, I want to keep making the ordinary days feel like something worth remembering. Merry Christmas, my favourite person. Love, Damon. ❤️";
    burstHearts(window.innerWidth / 2, window.innerHeight / 2);
  }

  $("#presentButton").addEventListener("click", () => {
    const message = $("#presentMessage");
    message.hidden = !message.hidden;
    $("#presentButton .present-cta").textContent = message.hidden ? "Open your present ↗" : "Your surprise is open ♡";
    if (!message.hidden) message.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    burstHearts(window.innerWidth / 2, window.innerHeight * .68);
  });
  $("#returnToFinal").addEventListener("click", () => $("#finale").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }));

  let toastTimer;
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
})();
