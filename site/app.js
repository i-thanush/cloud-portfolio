// Progressive enhancement only: the page is complete without this file.
{
  const root = document.documentElement;
  const motion = root.classList.contains("motion");
  root.classList.add("ready");

  // footer year
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // nav: background once scrolled, mobile menu, active section
  const nav = document.getElementById("nav");
  const menu = document.getElementById("menu");
  const menuBtn = document.getElementById("menu-btn");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenu = (open) => {
    menu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  };
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (menu.classList.contains("open") && !nav.contains(e.target)) setMenu(false);
  });

  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const a of links) {
        const on = a.getAttribute("href") === "#" + entry.target.id;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  for (const a of links) {
    const target = document.querySelector(a.getAttribute("href"));
    if (target) spy.observe(target);
  }

  // reveal on scroll; the hero waits for the intro to finish
  const introDelay = root.classList.contains("intro") ? 1700 : 80;
  const heroItems = [...document.querySelectorAll(".hero .reveal")];
  heroItems.forEach((el, i) => setTimeout(() => el.classList.add("in"), introDelay + i * 90));
  const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add("in"); revealer.unobserve(entry.target); }
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => { if (!heroItems.includes(el)) revealer.observe(el); });

  // count-up for the results
  const counter = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      counter.unobserve(entry.target);
      const el = entry.target, end = Number(el.dataset.count), suffix = el.dataset.suffix || "";
      if (!motion) continue;
      const start = performance.now(), dur = 1200;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur), eased = 1 - (1 - t) ** 3;
        el.textContent = Math.round(end * eased) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll(".stat[data-count]").forEach((el) => counter.observe(el));

  // rotating role line
  const typed = document.getElementById("typed");
  const lines = [
    "Backend services in Java, Python and TypeScript",
    "Cloud infrastructure on AWS, Azure and GCP",
    "Infrastructure as code with CDK and Terraform",
    "CI/CD and release automation teams can trust",
  ];
  if (typed && motion) {
    let line = 0, chars = lines[0].length, deleting = true;
    const step = () => {
      const text = lines[line];
      if (deleting) {
        chars--;
        if (chars <= 0) { deleting = false; line = (line + 1) % lines.length; }
      } else {
        chars++;
        if (chars >= lines[line].length) { deleting = true; typed.textContent = lines[line]; return setTimeout(step, 2200); }
      }
      typed.textContent = (deleting ? text : lines[line]).slice(0, Math.max(chars, 0));
      setTimeout(step, deleting ? 28 : 48);
    };
    setTimeout(step, introDelay + 2400);
  }

  // subtle 3D tilt on project cards (mouse and pen only)
  if (motion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".project").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }


  // hero character follows the cursor: the portrait turns toward it in 3D, or, when a short clip
  // is provided (data-video on #stage), the cursor's x position scrubs the clip
  const stage = document.getElementById("stage");
  const shard = document.getElementById("shard");
  const hero = document.getElementById("top");
  if (stage && shard && motion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let video = null;
    if (stage.dataset.video) {
      video = document.createElement("video");
      Object.assign(video, { muted: true, playsInline: true, preload: "auto" });
      video.src = stage.dataset.video;
      video.setAttribute("aria-hidden", "true");
      video.addEventListener("loadeddata", () => { shard.querySelector("img").hidden = true; }, { once: true });
      video.addEventListener("error", () => { video.remove(); video = null; }, { once: true });
      shard.prepend(video);
    }
    let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, loop = 0;
    const tick = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      if (video && video.readyState >= 2 && video.duration) {
        video.currentTime = cx * video.duration;
      } else {
        shard.style.transform = `rotateY(${((cx - 0.5) * 22).toFixed(2)}deg) rotateX(${((0.5 - cy) * 12).toFixed(2)}deg)`;
      }
      shard.style.setProperty("--lx", `${(cx * 100).toFixed(1)}%`);
      loop = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!loop) loop = requestAnimationFrame(tick); };
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; kick();
    });
    hero.addEventListener("pointerleave", () => { tx = 0.5; ty = 0.5; kick(); });
  }

  // drifting embers behind the hero; paused when hidden or off screen
  const canvas = document.getElementById("embers");
  const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  if (ctx) {
    let w = 0, h = 0, dpr = 1, running = false, visible = true, raf = 0;
    const count = () => Math.round(Math.min(90, (w * h) / 16000));
    let parts = [];
    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: Math.random() * 1.8 + 0.4,
      vy: Math.random() * 0.35 + 0.12,
      vx: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.6 + 0.25,
      hue: Math.random() < 0.75 ? 348 : 24,
    });
    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: count() }, () => spawn(true));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < 9000) {
            ctx.strokeStyle = `hsla(348, 85%, 60%, ${0.12 * (1 - d2 / 9000)})`;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, ${p.a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    };
    const frame = () => {
      for (const p of parts) {
        p.y -= p.vy; p.x += p.vx;
        if (p.y < -10 || p.x < -10 || p.x > w + 10) Object.assign(p, spawn(false));
      }
      draw();
      raf = running ? requestAnimationFrame(frame) : 0;
    };
    const update = () => {
      const should = motion && visible && !document.hidden;
      if (should && !running) { running = true; raf = requestAnimationFrame(frame); }
      if (!should) { running = false; cancelAnimationFrame(raf); }
    };
    size(); draw();
    let resizeTimer = 0;
    window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { size(); draw(); }, 150); });
    document.addEventListener("visibilitychange", update);
    const heroWatch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    heroWatch.observe(canvas);
  }
}
