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
