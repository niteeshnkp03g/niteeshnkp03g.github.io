"use strict";

const hasMatchMedia = typeof window.matchMedia === "function";
const reduceMotion = hasMatchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
const canSubmitHttpForm = () => window.location.protocol === "http:" || window.location.protocol === "https:";
const hasIntersectionObserver = typeof window.IntersectionObserver === "function";

/* ── mobile menu ── */
const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");
const mobileMenu = document.getElementById("mobileMenu");
const setMenu = open => {
  if (!mobileMenu || !navToggle) return;
  mobileMenu.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
};
if (navToggle && mobileMenu) {
  navToggle.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  document.querySelectorAll(".mob-link").forEach(l => l.addEventListener("click", () => setMenu(false)));
}

/* ── smooth scroll ── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener("click", e => {
    const t = document.querySelector(a.getAttribute("href"));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });
});

/* ── active nav link, nav background, back-to-top ── */
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-link");
const toTop = document.getElementById("toTop");

const syncScrollState = () => {
  let current = "";
  sections.forEach(s => { if (window.scrollY >= s.offsetTop - 130) current = s.id; });
  navLinks.forEach(l => l.classList.toggle("active", l.dataset.section === current));
  if (nav) nav.classList.toggle("scrolled", window.scrollY > 60);
  if (toTop) toTop.classList.toggle("show", window.scrollY > 700);
};
let scrollUpdatePending = false;
window.addEventListener("scroll", () => {
  if (scrollUpdatePending) return;
  scrollUpdatePending = true;
  requestAnimationFrame(() => { syncScrollState(); scrollUpdatePending = false; });
}, { passive: true });
syncScrollState();

if (toTop) {
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
}

/* ── skill bars: fill when scrolled into view, filter by category ── */
const fillBar = bar => {
  const fill = bar.querySelector(".skill-fill");
  if (fill && fill.dataset.w) fill.style.setProperty("--w", Number(fill.dataset.w) / 100);
};
const skillBars = document.querySelectorAll(".skill-bar");
if (hasIntersectionObserver) {
  const skillObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      fillBar(entry.target);
      skillObs.unobserve(entry.target);
    });
  }, { threshold: 0.3 });
  skillBars.forEach(el => skillObs.observe(el));
} else {
  skillBars.forEach(fillBar);
}

document.querySelectorAll(".skill-cat-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".skill-cat-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const cat = btn.dataset.cat;
    skillBars.forEach(bar => {
      const show = cat === "all" || bar.dataset.cat === cat;
      bar.classList.toggle("hidden", !show);
      if (show) fillBar(bar);
    });
  });
});

/* ── reveal on scroll ── */
const revealEls = document.querySelectorAll(".reveal-up,.reveal-left,.reveal-right");
if (hasIntersectionObserver) {
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  revealEls.forEach(el => revealObs.observe(el));
} else {
  revealEls.forEach(el => el.classList.add("visible"));
}

/* ── contact form (Netlify Forms, mailto fallback) ── */
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = form.elements?.cName?.value?.trim?.() || "";
    const email = form.elements?.cEmail?.value?.trim?.() || "";
    const subject = form.elements?.cSubject?.value?.trim?.() || "";
    const message = form.elements?.cMessage?.value?.trim?.() || "";
    const status = document.getElementById("formStatus");
    const btn = document.getElementById("submitBtn");

    const show = (type, text) => { if (status) { status.className = "form-status " + type; status.textContent = text; } };
    if (status) status.className = "form-status";

    if (!name || !email || !subject || !message) return show("error", "Please fill in all fields.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("error", "Please enter a valid email address.");

    if (!canSubmitHttpForm()) {
      form.reset();
      return show("success", "Form submission is disabled when viewing this file locally. Please use the email link below.");
    }

    if (btn) btn.disabled = true;
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      form.reset();
      show("success", "Message sent. I'll get back to you soon.");
    } catch (err) {
      const body = `From: ${name} (${email})\n\n${message}`;
      window.location.href = `mailto:niteeshnkp03@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      show("error", "Couldn't send the form from here, opening your mail app instead…");
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

/* ── theme toggle: light by default, dark on request, remembered ── */
const themeToggle = document.getElementById("themeToggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
function applyTheme(t) {
  const dark = t === "dark";
  if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
  if (themeToggle) themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  if (themeColor) themeColor.setAttribute("content", dark ? "#0b0d14" : "#f6f7f9");
}
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
if (themeToggle) themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});


/* ── UX polish: scroll progress, masked titles, staggered grids, magnetic buttons ── */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // scroll progress (goal gradient effect)
  const bar = document.getElementById("progress");
  if (bar) {
    let tick = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      tick = false;
    };
    window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // masked reveal on section titles
  const titles = document.querySelectorAll(".section-title");
  if (reduce || !("IntersectionObserver" in window)) titles.forEach(t => t.classList.add("in"));
  else {
    // observe the header, not the title: a fully clipped element never counts as visible
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.querySelector(".section-title")?.classList.add("in"); io.unobserve(e.target); } }), { threshold: .3 });
    titles.forEach(t => io.observe(t.parentElement));
  }

  // staggered entrance: children of a card grid enter 70ms apart
  document.querySelectorAll(".projects-grid, .values-grid, .achievements-grid, .cert-grid, .hero-stats, .impact-strip").forEach(grid => {
    [...grid.children].forEach((el, i) => el.style.setProperty("--d", `${i * 70}ms`));
  });

  // magnetic buttons: pull a few pixels toward the pointer, spring back on leave
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".btn-primary, .btn-ghost").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        b.classList.remove("is-settling");
        b.style.setProperty("--mx", `${((e.clientX - r.left) / r.width - .5) * 10}px`);
        b.style.setProperty("--my", `${((e.clientY - r.top) / r.height - .5) * 8}px`);
      });
      b.addEventListener("pointerleave", () => {
        b.classList.add("is-settling");
        b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px");
      });
    });
  }
})();
