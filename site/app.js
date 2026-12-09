"use strict";
// Progressive enhancement for the portfolio. The page is complete without it: every section,
// link and panel works with scripts off. Compiled to site/app.js by `npm run build`.
{
    const root = document.documentElement;
    const motion = root.classList.contains("motion");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
    root.classList.add("ready");
    const byId = (id) => document.getElementById(id);
    const year = byId("year");
    if (year)
        year.textContent = String(new Date().getFullYear());
    // ---- nav: background once scrolled, mobile menu, scroll progress, back-to-top ----
    const nav = byId("nav");
    const menu = byId("menu");
    const menuBtn = byId("menu-btn");
    const bar = byId("progress-bar");
    const toTop = byId("to-top");
    const nativeProgress = CSS.supports("animation-timeline: scroll()") && motion;
    const onScroll = () => {
        const y = window.scrollY;
        nav?.classList.toggle("scrolled", y > 20);
        toTop?.classList.toggle("show", y > window.innerHeight * 0.9);
        if (bar && !nativeProgress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.setProperty("--p", String(max > 0 ? Math.min(1, y / max) : 0));
        }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    if (menu && menuBtn && nav) {
        const setMenu = (open) => {
            menu.classList.toggle("open", open);
            menuBtn.setAttribute("aria-expanded", String(open));
        };
        menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
        menu.addEventListener("click", (e) => {
            if (e.target.closest("a"))
                setMenu(false);
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && menu.classList.contains("open")) {
                setMenu(false);
                menuBtn.focus();
            }
        });
        document.addEventListener("click", (e) => {
            if (menu.classList.contains("open") && !nav.contains(e.target))
                setMenu(false);
        });
        // highlight the section in view
        const links = Array.from(menu.querySelectorAll('a[href^="#"]'));
        const spy = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting)
                    continue;
                for (const a of links) {
                    const on = a.getAttribute("href") === `#${entry.target.id}`;
                    a.classList.toggle("active", on);
                    if (on)
                        a.setAttribute("aria-current", "true");
                    else
                        a.removeAttribute("aria-current");
                }
            }
        }, { rootMargin: "-45% 0px -50% 0px" });
        for (const a of links) {
            const target = document.querySelector(a.getAttribute("href") ?? "");
            if (target)
                spy.observe(target);
        }
    }
    // ---- reveal on scroll; the hero waits for the intro ----
    const introDelay = root.classList.contains("intro") ? 1700 : 80;
    const heroItems = Array.from(document.querySelectorAll(".hero .reveal"));
    heroItems.forEach((el, i) => window.setTimeout(() => el.classList.add("in"), introDelay + i * 90));
    const revealer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                entry.target.classList.add("in");
                revealer.unobserve(entry.target);
            }
        }
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach((el) => {
        if (!heroItems.includes(el))
            revealer.observe(el);
    });
    // ---- results count up once ----
    const counter = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting)
                continue;
            counter.unobserve(entry.target);
            const el = entry.target;
            const end = Number(el.dataset["count"]);
            const suffix = el.dataset["suffix"] ?? "";
            if (!motion || !Number.isFinite(end))
                continue;
            const start = performance.now();
            const tick = (now) => {
                const t = Math.min(1, (now - start) / 1200);
                el.textContent = `${Math.round(end * (1 - (1 - t) ** 3))}${suffix}`;
                if (t < 1)
                    requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        }
    }, { threshold: 0.6 });
    document.querySelectorAll(".stat[data-count]").forEach((el) => counter.observe(el));
    // ---- rotating role line ----
    const typed = byId("typed");
    const lines = [
        "Services and APIs in Java, Python and TypeScript",
        "Data models on PostgreSQL and DynamoDB",
        "Cloud infrastructure on AWS, Azure and GCP",
        "Tests, CI/CD and release automation",
        "Monitoring, on-call and root-cause analysis",
    ];
    if (typed && motion) {
        let line = 0;
        let chars = lines[0].length;
        let deleting = true;
        const step = () => {
            const current = lines[line];
            if (deleting) {
                chars -= 1;
                typed.textContent = current.slice(0, Math.max(chars, 0));
                if (chars <= 0) {
                    deleting = false;
                    line = (line + 1) % lines.length;
                }
                window.setTimeout(step, 26);
                return;
            }
            chars += 1;
            const next = lines[line];
            typed.textContent = next.slice(0, chars);
            if (chars >= next.length) {
                deleting = true;
                window.setTimeout(step, 2200);
                return;
            }
            window.setTimeout(step, 46);
        };
        window.setTimeout(step, introDelay + 2400);
    }
    // ---- experience tabs (WAI-ARIA tabs pattern: arrows, Home, End) ----
    const tablist = document.querySelector("#exp-tabs [role=tablist]");
    if (tablist) {
        const tabs = Array.from(tablist.querySelectorAll("[role=tab]"));
        const select = (tab, focus) => {
            for (const t of tabs) {
                const on = t === tab;
                t.setAttribute("aria-selected", String(on));
                t.tabIndex = on ? 0 : -1;
                const panel = byId(t.getAttribute("aria-controls") ?? "");
                if (panel)
                    panel.hidden = !on;
            }
            if (focus)
                tab.focus();
        };
        select(tabs.find((t) => t.getAttribute("aria-selected") === "true") ?? tabs[0], false);
        tablist.addEventListener("click", (e) => {
            const tab = e.target.closest("[role=tab]");
            if (tab)
                select(tab, false);
        });
        tablist.addEventListener("keydown", (e) => {
            const i = tabs.indexOf(document.activeElement);
            if (i < 0)
                return;
            const moves = {
                ArrowRight: (i + 1) % tabs.length,
                ArrowLeft: (i - 1 + tabs.length) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
            };
            const to = moves[e.key];
            if (to === undefined)
                return;
            e.preventDefault();
            select(tabs[to], true);
        });
    }
    // ---- subtle 3D tilt on project cards (mouse and pen only) ----
    if (motion && finePointer) {
        document.querySelectorAll(".project").forEach((card) => {
            card.addEventListener("pointermove", (e) => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                card.style.transform = `perspective(900px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg) translateY(-4px)`;
            });
            card.addEventListener("pointerleave", () => {
                card.style.transform = "";
            });
        });
    }
    // ---- hero: portrait turns toward the cursor, glow follows it; an optional clip is scrubbed ----
    const stage = byId("stage");
    const shard = byId("shard");
    const hero = byId("top");
    const glow = document.querySelector(".hero-glow");
    if (stage && shard && hero && motion && finePointer) {
        let video = null;
        const clip = stage.dataset["video"];
        if (clip) {
            const v = document.createElement("video");
            v.muted = true;
            v.playsInline = true;
            v.preload = "auto";
            v.src = clip;
            v.setAttribute("aria-hidden", "true");
            v.addEventListener("loadeddata", () => {
                const img = shard.querySelector("img");
                if (img)
                    img.hidden = true;
            }, { once: true });
            v.addEventListener("error", () => {
                v.remove();
                video = null;
            }, { once: true });
            shard.prepend(v);
            video = v;
        }
        let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, loop = 0;
        const tick = () => {
            cx += (tx - cx) * 0.08;
            cy += (ty - cy) * 0.08;
            if (video && video.readyState >= 2 && video.duration) {
                video.currentTime = cx * video.duration;
            }
            else {
                shard.style.transform = `rotateY(${((cx - 0.5) * 22).toFixed(2)}deg) rotateX(${((0.5 - cy) * 12).toFixed(2)}deg)`;
            }
            shard.style.setProperty("--lx", `${(cx * 100).toFixed(1)}%`);
            glow?.style.setProperty("--gx", `${((cx - 0.5) * 80).toFixed(1)}px`);
            glow?.style.setProperty("--gy", `${((cy - 0.5) * 50).toFixed(1)}px`);
            loop = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tick) : 0;
        };
        const kick = () => {
            if (!loop)
                loop = requestAnimationFrame(tick);
        };
        hero.addEventListener("pointermove", (e) => {
            const r = hero.getBoundingClientRect();
            tx = (e.clientX - r.left) / r.width;
            ty = (e.clientY - r.top) / r.height;
            kick();
        });
        hero.addEventListener("pointerleave", () => {
            tx = 0.5;
            ty = 0.5;
            kick();
        });
    }
    // ---- ink trail: blobs dropped along the pointer path that spread and fade ----
    // How it works: every pointer move adds blobs spaced a few pixels apart along the path,
    // so fast moves don't leave gaps. Each frame, every blob grows a little and loses opacity;
    // the CSS blur and multiply blend make overlapping blobs read as one stroke of ink.
    const ink = byId("ink");
    const inkCtx = ink?.getContext("2d") ?? null;
    const inkHero = byId("top");
    if (ink && inkCtx && inkHero && motion && finePointer) {
        let blobs = [];
        let last = null;
        let inkLoop = 0;
        let inkRgb = "15 118 110";
        const sizeInk = () => {
            const r = ink.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            ink.width = Math.round(r.width * dpr);
            ink.height = Math.round(r.height * dpr);
            inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            inkRgb = getComputedStyle(root).getPropertyValue("--acc-rgb").trim() || inkRgb;
        };
        const drawInk = () => {
            inkCtx.clearRect(0, 0, ink.width, ink.height);
            for (const b of blobs) {
                b.life -= 0.016;
                b.r += 0.35;
                const g = inkCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
                g.addColorStop(0, `rgb(${inkRgb} / ${(0.28 * b.life).toFixed(3)})`);
                g.addColorStop(1, `rgb(${inkRgb} / 0)`);
                inkCtx.fillStyle = g;
                inkCtx.beginPath();
                inkCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                inkCtx.fill();
            }
            blobs = blobs.filter((b) => b.life > 0);
            inkLoop = blobs.length ? requestAnimationFrame(drawInk) : 0;
        };
        sizeInk();
        window.addEventListener("resize", sizeInk);
        inkHero.addEventListener("pointermove", (e) => {
            const r = ink.getBoundingClientRect();
            const p = { x: e.clientX - r.left, y: e.clientY - r.top };
            const from = last ?? p;
            const dist = Math.hypot(p.x - from.x, p.y - from.y);
            const steps = Math.max(1, Math.ceil(dist / 6));
            const radius = Math.min(46, 16 + dist * 0.6); // faster strokes are wider
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                blobs.push({ x: from.x + (p.x - from.x) * t, y: from.y + (p.y - from.y) * t, r: radius, life: 1 });
            }
            if (blobs.length > 400)
                blobs = blobs.slice(-400); // cap work per frame
            last = p;
            if (!inkLoop)
                inkLoop = requestAnimationFrame(drawInk);
        });
        inkHero.addEventListener("pointerleave", () => {
            last = null;
        });
    }
    // ---- skill playground: chips with gravity that can be grabbed and thrown ----
    // How it works: each chip is a box with a position and velocity. Every frame applies gravity,
    // moves the boxes, bounces them off the walls, and pushes overlapping boxes apart along the
    // axis where they overlap least. A grabbed chip follows the pointer; on release it keeps the
    // pointer's last velocity. The loop sleeps once everything is still.
    const pit = byId("pit");
    if (pit && motion) {
        const els = Array.from(pit.querySelectorAll("span"));
        let bodies = [];
        let W = 0, H = 0, pitLoop = 0, pitVisible = false;
        const G = 0.45, BOUNCE = 0.35, FRICTION = 0.985;
        const start = () => {
            pit.classList.add("live");
            W = pit.clientWidth;
            H = pit.clientHeight;
            bodies = els.map((el, i) => {
                const w = el.offsetWidth, h = el.offsetHeight;
                return {
                    el, w, h, held: false,
                    x: Math.random() * Math.max(1, W - w),
                    y: -h * (1 + i * 0.6), // drop in one after another
                    vx: (Math.random() - 0.5) * 2, vy: 0,
                };
            });
        };
        const step = () => {
            let moving = false;
            for (const b of bodies) {
                if (b.held) {
                    moving = true;
                    continue;
                }
                b.vy += G;
                b.vx *= FRICTION;
                b.x += b.vx;
                b.y += b.vy;
                if (b.x < 0) {
                    b.x = 0;
                    b.vx = -b.vx * BOUNCE;
                }
                if (b.x + b.w > W) {
                    b.x = W - b.w;
                    b.vx = -b.vx * BOUNCE;
                }
                if (b.y + b.h > H) {
                    b.y = H - b.h;
                    b.vy = -b.vy * BOUNCE;
                    b.vx *= 0.9;
                }
                if (Math.abs(b.vx) + Math.abs(b.vy) > 0.15)
                    moving = true;
            }
            for (let i = 0; i < bodies.length; i++) {
                for (let j = i + 1; j < bodies.length; j++) {
                    const a = bodies[i], b = bodies[j];
                    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
                    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
                    if (ox <= 0 || oy <= 0)
                        continue;
                    const am = a.held ? 0 : 1, bm = b.held ? 0 : 1; // a held chip doesn't get pushed
                    const total = am + bm || 1;
                    if (ox < oy) {
                        const dir = a.x < b.x ? -1 : 1;
                        a.x += (dir * ox * am) / total;
                        b.x -= (dir * ox * bm) / total;
                        const avg = (a.vx + b.vx) / 2;
                        if (am)
                            a.vx = avg;
                        if (bm)
                            b.vx = avg;
                    }
                    else {
                        const dir = a.y < b.y ? -1 : 1;
                        a.y += (dir * oy * am) / total;
                        b.y -= (dir * oy * bm) / total;
                        if (am)
                            a.vy *= BOUNCE;
                        if (bm)
                            b.vy *= BOUNCE;
                    }
                }
            }
            for (const b of bodies)
                b.el.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
            pitLoop = moving ? requestAnimationFrame(step) : 0; // sleep once everything is still
        };
        const wake = () => {
            if (!pitLoop)
                pitLoop = requestAnimationFrame(step);
        };
        let started = false;
        const watch = new IntersectionObserver(([entry]) => {
            pitVisible = entry?.isIntersecting ?? false;
            if (pitVisible && !started) {
                started = true;
                start();
            }
            if (pitVisible)
                wake();
        }, { threshold: 0.3 });
        watch.observe(pit);
        window.addEventListener("resize", () => {
            if (!started)
                return;
            W = pit.clientWidth;
            H = pit.clientHeight;
            wake();
        });
        pit.addEventListener("pointerdown", (e) => {
            const el = e.target.closest("span");
            const b = bodies.find((x) => x.el === el);
            if (!el || !b)
                return;
            e.preventDefault();
            el.setPointerCapture(e.pointerId);
            b.held = true;
            el.classList.add("held");
            const r = pit.getBoundingClientRect();
            const dx = e.clientX - r.left - b.x, dy = e.clientY - r.top - b.y;
            let px = e.clientX, py = e.clientY;
            const move = (m) => {
                b.vx = m.clientX - px;
                b.vy = m.clientY - py;
                px = m.clientX;
                py = m.clientY;
                b.x = Math.min(Math.max(0, m.clientX - r.left - dx), W - b.w);
                b.y = Math.min(Math.max(0, m.clientY - r.top - dy), H - b.h);
                wake();
            };
            const up = () => {
                b.held = false;
                el.classList.remove("held");
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerup", up);
                el.removeEventListener("pointercancel", up);
                wake();
            };
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerup", up);
            el.addEventListener("pointercancel", up);
            wake();
        });
    }
    // ---- drifting embers behind the hero; paused when hidden or off screen ----
    const canvas = byId("embers");
    const ctx = canvas?.getContext("2d") ?? null;
    if (canvas && ctx) {
        let w = 0, h = 0, running = false, visible = true, raf = 0;
        let parts = [];
        // ember hues come from the active palette (--e1, --e2) and follow palette changes
        let hues = [348, 24];
        const readHues = () => {
            const css = getComputedStyle(root);
            const a = Number.parseFloat(css.getPropertyValue("--e1"));
            const b = Number.parseFloat(css.getPropertyValue("--e2"));
            hues = [Number.isFinite(a) ? a : 348, Number.isFinite(b) ? b : 24];
            for (const p of parts)
                p.hue = Math.random() < 0.75 ? hues[0] : hues[1];
        };
        const spawn = (anywhere) => ({
            x: Math.random() * w,
            y: anywhere ? Math.random() * h : h + 10,
            r: Math.random() * 1.8 + 0.4,
            vy: Math.random() * 0.35 + 0.12,
            vx: (Math.random() - 0.5) * 0.15,
            a: Math.random() * 0.6 + 0.25,
            hue: Math.random() < 0.75 ? hues[0] : hues[1],
        });
        const size = () => {
            const r = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = r.width;
            h = r.height;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            parts = Array.from({ length: Math.round(Math.min(90, (w * h) / 16000)) }, () => spawn(true));
        };
        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            for (let i = 0; i < parts.length; i++) {
                const p = parts[i];
                for (let j = i + 1; j < parts.length; j++) {
                    const q = parts[j];
                    const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
                    if (d2 < 9000) {
                        ctx.strokeStyle = `hsla(${hues[0]}, 85%, 60%, ${0.12 * (1 - d2 / 9000)})`;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(q.x, q.y);
                        ctx.stroke();
                    }
                }
                ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, ${p.a})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        };
        const frame = () => {
            for (const p of parts) {
                p.y -= p.vy;
                p.x += p.vx;
                if (p.y < -10 || p.x < -10 || p.x > w + 10)
                    Object.assign(p, spawn(false));
            }
            draw();
            raf = running ? requestAnimationFrame(frame) : 0;
        };
        const update = () => {
            const should = motion && visible && !document.hidden;
            if (should && !running) {
                running = true;
                raf = requestAnimationFrame(frame);
            }
            if (!should) {
                running = false;
                cancelAnimationFrame(raf);
            }
        };
        readHues();
        size();
        draw();
        new MutationObserver(() => {
            readHues();
            draw();
        }).observe(root, { attributes: true, attributeFilter: ["data-palette"] });
        let resizeTimer = 0;
        window.addEventListener("resize", () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                size();
                draw();
            }, 150);
        });
        document.addEventListener("visibilitychange", update);
        const heroWatch = new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            update();
        });
        heroWatch.observe(canvas);
    }
}
