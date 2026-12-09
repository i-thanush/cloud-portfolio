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
    // local time in Austin, shown in the nav
    const clock = byId("clock");
    if (clock) {
        const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });
        const tickClock = () => {
            clock.textContent = fmt.format(new Date());
        };
        tickClock();
        window.setInterval(tickClock, 30000);
    }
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
            if (root.classList.contains("journey"))
                return; // the journey sets the active link itself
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
    const introDelay = root.classList.contains("intro") ? 2100 : 80;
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
    // ---- role card flips over to the next role (a rolodex in 3D) ----
    const typed = byId("typed");
    const roles = ["Software Engineer", "Backend Engineer", "Cloud Engineer", "API Designer", "Automation Engineer"];
    if (typed && motion) {
        let n = 0;
        const flip = () => {
            typed.classList.remove("in");
            typed.classList.add("out");
            window.setTimeout(() => {
                n = (n + 1) % roles.length;
                typed.textContent = roles[n];
                typed.classList.remove("out");
                void typed.offsetWidth; // restart the animation
                typed.classList.add("in");
            }, 280);
        };
        window.setTimeout(() => window.setInterval(flip, 2600), introDelay + 1200);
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
            const n = byId("exp-n");
            if (n)
                n.textContent = String(tabs.indexOf(tab) + 1).padStart(2, "0");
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
            const k = r.width / pit.offsetWidth || 1; // the 3D journey may scale the panel
            const dx = (e.clientX - r.left) / k - b.x, dy = (e.clientY - r.top) / k - b.y;
            let px = e.clientX, py = e.clientY;
            const move = (m) => {
                b.vx = (m.clientX - px) / k;
                b.vy = (m.clientY - py) / k;
                px = m.clientX;
                py = m.clientY;
                b.x = Math.min(Math.max(0, (m.clientX - r.left) / k - dx), W - b.w);
                b.y = Math.min(Math.max(0, (m.clientY - r.top) / k - dy), H - b.h);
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
    // ---- 3D scroll journey: every section is a panel in one 3D space; scrolling flies the camera ----
    // How it works: the sections are moved into a "world" element with transform-style: preserve-3d
    // inside a perspective container. Each section (a "station") gets a fixed 3D position along a
    // gently winding path. The page is given a tall scroll height; the scroll position is turned into
    // a camera position between stations (holding still at each one for a moment, then easing on),
    // and the world is moved the opposite way so the current station sits square in front of you.
    const main = document.querySelector("main");
    const viewBtn = byId("view-btn");
    const stationEls = Array.from(document.querySelectorAll("main > section"));
    if (main && viewBtn && stationEls.length > 1 && motion) {
        // the 3D scenery is built the first time the journey turns on, so the flat page stays untouched
        const world = document.createElement("div");
        world.className = "world";
        const floor = document.createElement("div");
        const shards = [];
        const dots = document.createElement("ol");
        let built = false;
        const build = () => {
            if (built)
                return;
            built = true;
            main.prepend(world);
            for (const el of Array.from(main.children))
                if (el !== world)
                    world.append(el);
            floor.className = "floor";
            floor.setAttribute("aria-hidden", "true");
            world.prepend(floor);
            for (let i = 0; i < 26; i++) {
                const d = document.createElement("span");
                d.className = "shard-fx";
                d.setAttribute("aria-hidden", "true");
                d.style.animationDelay = `${(-i * 1.7).toFixed(1)}s`;
                world.append(d);
                shards.push(d);
            }
            dots.className = "dots";
            dots.setAttribute("aria-label", "Journey stations");
            dots.innerHTML = stationEls
                .map((el, i) => {
                const head = el.querySelector("h1, h2");
                const label = (head?.dataset["text"] ?? head?.textContent ?? `Station ${i + 1}`).trim();
                return `<li><a href="#${el.id}" aria-label="${label.replace(/"/g, "")}"></a></li>`;
            })
                .join("");
            document.body.append(dots);
            dotLinks.push(...Array.from(dots.querySelectorAll("a")));
            stationEls.forEach((el) => el.classList.add("station"));
        };
        const dotLinks = [];
        const navLinks = Array.from(document.querySelectorAll('#menu a[href^="#"]'));
        const GAP = 2300;
        let poses = [];
        let segLen = 1, active = -1, raf = 0, on = false;
        // smooth scrolling feel (the idea behind Lenis) without taking over the scrollbar: the page
        // scrolls natively, and the camera eases toward the scroll position each frame
        let smooth = 0;
        const layout = () => {
            const vw = window.innerWidth, vh = window.innerHeight;
            poses = stationEls.map((el, i) => {
                const hero = i === 0;
                el.style.width = hero ? `${vw}px` : `${Math.min(1180, vw * 0.86)}px`;
                el.style.height = hero ? `${vh}px` : "";
                const w = el.offsetWidth, h = el.offsetHeight;
                const s = hero ? 1 : Math.min(1, (vh * 0.84) / h, (vw * 0.9) / w);
                const side = i === 0 ? 0 : i % 2 ? 1 : -1;
                return { x: side * 520, y: Math.sin(i * 1.3) * 140, z: -i * GAP, ry: side * -16, s };
            });
            stationEls.forEach((el, i) => {
                const p = poses[i];
                el.style.transform = `translate(-50%, -50%) translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateY(${p.ry}deg) scale(${p.s.toFixed(3)})`;
            });
            const depth = stationEls.length * GAP + 3000;
            floor.style.height = `${depth}px`;
            floor.style.transform = `translate3d(0, ${Math.round(vh * 0.62)}px, 2000px) rotateX(90deg)`;
            shards.forEach((d, i) => {
                const z = -((i * 397) % (stationEls.length * GAP)) + 800;
                const x = (i % 2 ? 1 : -1) * (820 + ((i * 733) % 700)); // keep clear of the panels
                const y = ((i * 211) % 900) - 450;
                d.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${(i * 37) % 360}deg)`;
            });
            segLen = Math.round(vh * 1.1);
            document.body.style.height = `${(stationEls.length - 1) * segLen + vh}px`;
        };
        const ease = (t) => t * t * (3 - 2 * t);
        const camAt = (scroll) => {
            const p = Math.max(0, Math.min(stationEls.length - 1, scroll / segLen));
            const i = Math.floor(p), f = p - i;
            const HOLD = 0.35; // stay on each station for the first 35% of its scroll segment
            return i + (f < HOLD ? 0 : ease((f - HOLD) / (1 - HOLD)));
        };
        const lerp = (a, b, t) => a + (b - a) * t;
        const render = () => {
            raf = 0;
            const target = window.scrollY;
            smooth += (target - smooth) * 0.12;
            if (Math.abs(target - smooth) < 0.5)
                smooth = target;
            else
                raf = requestAnimationFrame(render);
            const cam = camAt(smooth);
            const i = Math.min(Math.floor(cam), poses.length - 2), t = cam - i;
            const a = poses[i], b = poses[i + 1] ?? a;
            const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), z = lerp(a.z, b.z, t), ry = lerp(a.ry, b.ry, t);
            // a little extra pull-back mid-flight makes the move feel like a camera, not a slide
            const lift = Math.sin(t * Math.PI) * 500;
            world.style.transform = `translate3d(0, 0, ${(-lift).toFixed(1)}px) rotateY(${(-ry).toFixed(2)}deg) translate3d(${(-x).toFixed(1)}px, ${(-y).toFixed(1)}px, ${(-z).toFixed(1)}px)`;
            stationEls.forEach((el, k) => {
                const rel = k - cam;
                const o = rel < -0.6 ? 0 : rel < 0 ? 1 + rel / 0.6 : Math.max(0, 1 - rel * 0.45);
                el.style.opacity = o.toFixed(3);
                el.style.visibility = o < 0.02 ? "hidden" : "visible";
            });
            const now = Math.round(cam);
            if (now !== active) {
                active = now;
                stationEls.forEach((el, k) => el.classList.toggle("station-active", k === active));
                const st = stationEls[active];
                if (st)
                    document.dispatchEvent(new CustomEvent("station-change", { detail: st }));
                dotLinks.forEach((d, k) => (k === active ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")));
                const id = stationEls[active]?.id;
                for (const a2 of navLinks) {
                    const hit = a2.getAttribute("href") === `#${id}`;
                    a2.classList.toggle("active", hit);
                    if (hit)
                        a2.setAttribute("aria-current", "true");
                    else
                        a2.removeAttribute("aria-current");
                }
            }
        };
        const onScrollJ = () => {
            if (on && !raf)
                raf = requestAnimationFrame(render);
        };
        const goTo = (index) => {
            window.scrollTo({ top: index * segLen, behavior: "smooth" });
        };
        const enable = () => {
            on = true;
            build();
            root.classList.add("journey");
            root.classList.remove("journey-pending");
            document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
            layout();
            smooth = window.scrollY;
            render();
            viewBtn.textContent = "Flat view";
            viewBtn.setAttribute("aria-pressed", "false");
        };
        const disable = () => {
            on = false;
            root.classList.remove("journey", "journey-pending");
            document.body.style.height = "";
            world.style.transform = "";
            for (const el of stationEls) {
                el.style.transform = el.style.opacity = el.style.visibility = el.style.width = el.style.height = "";
                el.classList.remove("station-active");
            }
            viewBtn.textContent = "3D view";
            viewBtn.setAttribute("aria-pressed", "true");
        };
        const roomy = () => window.innerWidth >= 1000 && window.innerHeight >= 600;
        const prefersFlat = () => {
            try {
                return localStorage.getItem("portfolio-view") === "flat";
            }
            catch {
                return false;
            }
        };
        const decide = () => {
            viewBtn.hidden = !roomy();
            if (roomy() && !prefersFlat()) {
                if (!on)
                    enable();
                else {
                    layout();
                    render();
                }
            }
            else if (on || root.classList.contains("journey-pending")) {
                disable();
            }
        };
        decide();
        window.addEventListener("scroll", onScrollJ, { passive: true });
        let rt = 0;
        window.addEventListener("resize", () => {
            window.clearTimeout(rt);
            rt = window.setTimeout(decide, 150);
        });
        viewBtn.addEventListener("click", () => {
            const toFlat = on;
            try {
                localStorage.setItem("portfolio-view", toFlat ? "flat" : "3d");
            }
            catch { /* remembered for this page only */ }
            const target = on ? stationEls[active] : null;
            decide();
            if (toFlat && target)
                target.scrollIntoView();
            if (!toFlat)
                window.scrollTo(0, 0);
        });
        // in 3D, links to a section fly the camera there instead of jumping
        document.addEventListener("click", (e) => {
            if (!on)
                return;
            const a2 = e.target.closest('a[href^="#"]');
            if (!a2)
                return;
            const target = document.querySelector(a2.getAttribute("href") ?? "");
            const index = stationEls.findIndex((el) => el === target || (target !== null && el.contains(target)));
            if (index < 0)
                return;
            e.preventDefault();
            goTo(index);
        });
        // keyboard users: focusing something in another station flies there
        document.addEventListener("focusin", (e) => {
            if (!on)
                return;
            const index = stationEls.findIndex((el) => el.contains(e.target));
            if (index >= 0 && index !== active)
                window.scrollTo({ top: index * segLen });
        });
    }
    else {
        root.classList.remove("journey-pending");
    }
    // ---- depth on hover: cards lift toward you in 3D (mouse and pen only) ----
    if (motion && finePointer) {
        document.querySelectorAll(".skills > div, .cert, .degree, .stats li, .principles li").forEach((card) => {
            card.classList.add("depth");
            card.addEventListener("pointermove", (e) => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                card.style.transform = `perspective(700px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateZ(18px)`;
            });
            card.addEventListener("pointerleave", () => {
                card.style.transform = "";
            });
        });
    }
    // ---- certification slider: a native scroller; cards angle away from the centre in 3D ----
    // How it works: each card's distance from the scroller's centre (in card widths) sets its
    // rotateY, depth and scale, recomputed on every scroll frame. Buttons and arrow keys scroll by
    // one card; snap points keep a card centred. Without the script it is still a swipeable list.
    const certs = byId("certs");
    if (certs) {
        const cards = Array.from(certs.querySelectorAll(".cert"));
        const btns = Array.from(document.querySelectorAll('.slide-btn[aria-controls="certs"]'));
        let sraf = 0;
        const shape = () => {
            sraf = 0;
            const box = certs.getBoundingClientRect();
            const mid = box.left + box.width / 2;
            let best = 0, bestD = Infinity;
            cards.forEach((card, i) => {
                const r = card.getBoundingClientRect();
                const o = (r.left + r.width / 2 - mid) / r.width;
                if (Math.abs(o) < bestD) {
                    bestD = Math.abs(o);
                    best = i;
                }
                if (motion) {
                    const a = Math.max(-1.6, Math.min(1.6, o));
                    card.style.transform = `rotateY(${(-a * 26).toFixed(2)}deg) translateZ(${(-Math.abs(a) * 70).toFixed(1)}px) scale(${(1 - Math.abs(a) * 0.08).toFixed(3)})`;
                    card.style.opacity = String(Math.max(0.45, 1 - Math.abs(a) * 0.35));
                }
            });
            cards.forEach((card, i) => card.classList.toggle("is-center", i === best));
            btns[0].disabled = best === 0;
            btns[1].disabled = best === cards.length - 1;
        };
        const queue = () => {
            if (!sraf)
                sraf = requestAnimationFrame(shape);
        };
        const by = (dir) => {
            const current = cards.findIndex((c) => c.classList.contains("is-center"));
            const next = cards[Math.max(0, Math.min(cards.length - 1, current + dir))];
            if (!next)
                return;
            const box = certs.getBoundingClientRect();
            const r = next.getBoundingClientRect();
            certs.scrollBy({ left: r.left + r.width / 2 - (box.left + box.width / 2), behavior: motion ? "smooth" : "auto" });
        };
        certs.addEventListener("scroll", queue, { passive: true });
        window.addEventListener("resize", queue);
        for (const b of btns)
            b.addEventListener("click", () => by(Number(b.dataset["dir"])));
        certs.addEventListener("keydown", (e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                by(e.key === "ArrowRight" ? 1 : -1);
            }
        });
        shape();
    }
    // ---- 3D point network behind the hero (the idea behind Vanta-style backgrounds) ----
    // How it works: points live in a 3D box. Each frame the box is rotated a little (plus a tilt that
    // follows the pointer) and every point is projected to 2D with perspective: farther points are
    // drawn smaller and fainter. Because the rotation is rigid, the pairs of points close enough to
    // be joined by a line never change, so they are found once instead of every frame.
    const canvas = byId("embers");
    const ctx = canvas?.getContext("2d") ?? null;
    if (canvas && ctx) {
        let w = 0, h = 0, running = false, visible = true, raf = 0, t0 = performance.now();
        let pts = [];
        let pairs = []; // a, b, closeness 0..1
        let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
        let hues = [174, 185];
        const readHues = () => {
            const css = getComputedStyle(root);
            const a = Number.parseFloat(css.getPropertyValue("--e1"));
            const b = Number.parseFloat(css.getPropertyValue("--e2"));
            hues = [Number.isFinite(a) ? a : 174, Number.isFinite(b) ? b : 185];
        };
        const size = () => {
            const r = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = r.width;
            h = r.height;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.round(Math.min(140, Math.max(50, (w * h) / 11000)));
            pts = Array.from({ length: n }, () => ({
                x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1,
                r: Math.random() * 1.6 + 0.8, warm: Math.random() < 0.25,
            }));
            pairs = [];
            const LINK = 0.42;
            for (let a2 = 0; a2 < n; a2++) {
                for (let b2 = a2 + 1; b2 < n; b2++) {
                    const p = pts[a2], q = pts[b2];
                    const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
                    if (d < LINK)
                        pairs.push([a2, b2, 1 - d / LINK]);
                }
            }
        };
        const proj = [];
        const draw = (now) => {
            const t = (now - t0) / 1000;
            tiltX += (aimX - tiltX) * 0.05;
            tiltY += (aimY - tiltY) * 0.05;
            const ay = t * 0.08 + tiltX * 0.6, ax = 0.35 + tiltY * 0.4;
            const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
            const scale = Math.max(w, h) * 0.62, F = 2.6;
            ctx.clearRect(0, 0, w, h);
            pts.forEach((p, k) => {
                const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
                const y1 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
                const persp = F / (F + z2);
                proj[k] = { x: w / 2 + x1 * scale * persp, y: h / 2 + y1 * scale * persp, k: persp };
            });
            ctx.lineWidth = 1;
            for (const [a2, b2, c] of pairs) {
                const p = proj[a2], q = proj[b2];
                const depth = Math.min(p.k, q.k);
                ctx.strokeStyle = `hsla(${hues[0]}, 70%, 45%, ${(0.22 * c * depth).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.stroke();
            }
            pts.forEach((p, k) => {
                const q = proj[k];
                ctx.fillStyle = `hsla(${p.warm ? hues[1] : hues[0]}, 80%, 50%, ${(0.35 + 0.5 * (q.k - 0.7)).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(q.x, q.y, p.r * q.k, 0, Math.PI * 2);
                ctx.fill();
            });
        };
        const frame = (now) => {
            draw(now);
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
        draw(performance.now());
        new MutationObserver(() => {
            readHues();
            draw(performance.now());
        }).observe(root, { attributes: true, attributeFilter: ["data-palette"] });
        const heroEl = byId("top");
        heroEl?.addEventListener("pointermove", (e) => {
            aimX = e.clientX / window.innerWidth - 0.5;
            aimY = e.clientY / window.innerHeight - 0.5;
        });
        let resizeTimer = 0;
        window.addEventListener("resize", () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                size();
                draw(performance.now());
            }, 150);
        });
        document.addEventListener("visibilitychange", update);
        const heroWatch = new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            update();
        });
        heroWatch.observe(canvas);
    }
    // ---- decoding headings: section titles resolve from random characters (a classic text effect) ----
    // How it works: every 30 ms each letter shows a random glyph until its turn comes; letters lock
    // in from left to right. The real title is kept in aria-label so screen readers never hear noise.
    const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";
    const decode = (el) => {
        if (!motion || el.dataset["decoding"])
            return;
        const text = el.dataset["text"] ?? el.textContent ?? "";
        el.dataset["text"] = text;
        el.setAttribute("aria-label", text);
        el.dataset["decoding"] = "1";
        const start = performance.now(), dur = 650;
        const tick = () => {
            const p = Math.min(1, (performance.now() - start) / dur);
            const lock = Math.floor(p * text.length);
            let out = "";
            for (let k = 0; k < text.length; k++) {
                const ch = text[k];
                out += k < lock || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            }
            el.textContent = out;
            if (p < 1)
                window.setTimeout(tick, 30);
            else {
                el.textContent = text;
                delete el.dataset["decoding"];
            }
        };
        tick();
    };
    const headings = Array.from(document.querySelectorAll("main section h2"));
    const headWatch = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                decode(entry.target);
                headWatch.unobserve(entry.target);
            }
        }
    }, { threshold: 0.6 });
    headings.forEach((h2) => headWatch.observe(h2));
    document.addEventListener("station-change", (e) => {
        const h2 = e.detail.querySelector("h2");
        if (h2)
            decode(h2);
    });
}
