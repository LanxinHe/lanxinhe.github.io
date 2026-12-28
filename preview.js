"use strict";

const root = document.documentElement;
const header = document.querySelector(".masthead");
const monogram = header.querySelector(".monogram");
const latinName = monogram.getAttribute("aria-label");
// Only localize the profile name. Keep publication bylines as written.
const authorLabels = document.querySelectorAll("[data-author]");
const nav = header.querySelector("nav");
const languages = header.querySelector(".languages");
const buttons = [...languages.querySelectorAll("button")];
const pageLinks = document.querySelectorAll('a[href^="."][href*=".html"]');
const noteBody = document.querySelector(".note-body");
const filters = document.querySelector(".filters");
const navItems = Array.from(nav.querySelectorAll('a[href^="#"]:not([aria-current="page"]), a[data-section]'), link => ({
  link,
  section: document.getElementById(link.dataset.section || link.hash.slice(1))
}));
const translations = Array.from(document.querySelectorAll("[data-zh]"), element => ({
  element, en: element.textContent, fr: element.dataset.fr, zh: element.dataset.zh
}));
const illustrations = Array.from(document.querySelectorAll("img[data-zh-alt]"), img => ({
  img, en: img.alt, fr: img.dataset.frAlt, zh: img.dataset.zhAlt
}));

function markSection() {
  if (!navItems.length) return;
  const cutoff = header.offsetHeight + 24;
  let active = navItems[0];
  for (const item of navItems) {
    if (item.section.getBoundingClientRect().top <= cutoff) active = item;
  }
  // On tall screens the last two links may scroll to the same position.
  if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 3) {
    const target = navItems.find(item => item.section.id === location.hash.slice(1));
    active = target && target.section.getBoundingClientRect().top >= header.offsetHeight - 3
      ? target : navItems[navItems.length - 1];
  }
  for (const item of navItems) {
    if (item === active) item.link.setAttribute("aria-current", "location");
    else item.link.removeAttribute("aria-current");
  }
}

function localizedURL(href, lang) {
  const url = new URL(href);
  if (lang === "en") url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  return url.href;
}

// Pandoc separates math from ordinary text and code in the generated notes.
if (noteBody && window.katex) {
  for (const formula of noteBody.querySelectorAll(".math")) {
    window.katex.render(formula.textContent, formula, {
      displayMode: formula.classList.contains("display"),
      throwOnError: false
    });
  }
}

function setLanguage(requested) {
  const selected = buttons.find(button => button.lang.split("-")[0] === requested) || buttons[0];
  const lang = selected.lang.split("-")[0];
  // Keep the text being read in view when the translation changes line breaks.
  const start = header.offsetHeight;
  const anchor = [...document.querySelectorAll("main section:not([hidden]), .paper, .note-link")]
    .find(el => el.getBoundingClientRect().bottom > start + 10);
  const oldTop = anchor?.getBoundingClientRect().top;
  root.lang = selected.lang;
  const authorName = lang === "zh" ? monogram.dataset.zhName : latinName;
  monogram.setAttribute("aria-label", authorName);
  for (const label of authorLabels) {
    label.textContent = authorName;
    label.lang = selected.lang;
  }
  for (const entry of translations) {
    // Notes share their English text with the French interface.
    entry.element.textContent = entry[lang] ?? entry.en;
    if (entry.fr === undefined) entry.element.lang = lang === "zh" ? selected.lang : "en";
  }
  if (noteBody) {
    const active = noteBody.querySelector(lang === "zh" ? '[lang="zh-CN"]' : '[lang="en"]')
      || noteBody.firstElementChild;
    for (const version of noteBody.children) version.hidden = version !== active;
  }
  for (const entry of illustrations) entry.img.alt = entry[lang];
  for (const link of pageLinks) link.href = localizedURL(link.href, lang);
  nav.setAttribute("aria-label", {en: "Sections", fr: "Navigation principale", zh: "页面导航"}[lang]);
  languages.setAttribute("aria-label", {en: "Language", fr: "Langue", zh: "语言"}[lang]);
  filters?.setAttribute("aria-label", {en: "Publication type", fr: "Type de publication", zh: "论文类型"}[lang]);
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));
  if (anchor && window.scrollY > 0) {
    window.scrollBy({top: anchor.getBoundingClientRect().top - oldTop, behavior: "instant"});
  }
  markSection();
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    const lang = button.lang.split("-")[0];
    setLanguage(lang);
    if (location.protocol !== "file:") {
      history.replaceState(history.state, "", localizedURL(location.href, lang));
    }
  });
}
// Bookmarks from the original single-page gallery still reach the pictures.
function openOldGalleryLink() {
  if (document.body.id === "about" && location.hash === "#beyond-research") {
    location.replace(document.querySelector('nav a[href*="beyond-research.html"]').href);
  }
}
function readLanguage() {
  setLanguage(new URLSearchParams(location.search).get("lang") || "en");
}
readLanguage();
openOldGalleryLink();
window.addEventListener("hashchange", openOldGalleryLink);
if (location.protocol !== "file:") window.addEventListener("popstate", readLanguage);
window.addEventListener("hashchange", markSection);
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
window.addEventListener("load", markSection);

// Retain the full-size image links for new tabs and browsers without dialog support.
const enlargement = document.querySelector(".enlargement");
if (enlargement?.showModal) {
  const fullImage = document.createElement("img");
  enlargement.append(fullImage);
  for (const artwork of document.querySelectorAll(".gallery a")) {
    artwork.setAttribute("aria-haspopup", "dialog");
    artwork.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      fullImage.src = artwork.href;
      fullImage.alt = artwork.querySelector("img").alt;
      enlargement.showModal();
    });
  }
  enlargement.addEventListener("click", event => {
    if (event.target === enlargement || event.target === fullImage) enlargement.close();
  });
}

if (filters) {
  const controls = filters.querySelectorAll("button");
  const entries = [...document.querySelectorAll(".entry")];
  const years = document.querySelectorAll(".year-group");
  for (const control of controls) {
    const type = control.dataset.filter;
    const matches = entry => type === "all" || entry.dataset.type === type;
    control.querySelector(".total").textContent = entries.filter(matches).length;
    control.addEventListener("click", () => {
      for (const button of controls) button.setAttribute("aria-pressed", String(button === control));
      for (const entry of entries) entry.hidden = !matches(entry);
      for (const year of years) year.hidden = !year.querySelector(".entry:not([hidden])");
    });
  }
  filters.hidden = false;
}

// Use the cat from the current page. Leave native clicks and navigation untouched.
const pawMotion = window.matchMedia(
  "screen and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (not (forced-colors: active))"
);
const pawTemplate = document.createElement("template");
pawTemplate.innerHTML = `
  <svg class="paw-print" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
    <ellipse cx="4.3" cy="10" rx="2.1" ry="3" transform="rotate(-24 4.3 10)"/>
    <ellipse cx="9.2" cy="5.9" rx="2.2" ry="3.3" transform="rotate(-8 9.2 5.9)"/>
    <ellipse cx="15.1" cy="6" rx="2.2" ry="3.3" transform="rotate(8 15.1 6)"/>
    <ellipse cx="19.9" cy="10.2" rx="2.1" ry="3" transform="rotate(24 19.9 10.2)"/>
    <path d="M5.2 18.1C5.2 15.9 7.3 15.4 8.6 13.1C10.4 10 13.7 10 15.6 13.1C16.9 15.3 19 16 19 18.1C19 21 16.8 21.9 14.6 21C13 20.4 11.2 20.4 9.5 21C7.2 21.8 5.2 20.8 5.2 18.1Z"/>
  </svg>`;
let pawAngle = -13;
document.addEventListener("click", event => {
  if (!pawMotion.matches || event.button !== 0 || !event.detail ||
      (event.pointerType && event.pointerType !== "mouse") ||
      event.target.closest(".gallery, dialog") || !window.getSelection()?.isCollapsed) return;

  const print = pawTemplate.content.firstElementChild.cloneNode(true);
  print.style.left = event.clientX + "px";
  print.style.top = event.clientY + "px";
  print.style.rotate = pawAngle + "deg";
  pawAngle = -pawAngle;
  print.addEventListener("animationend", () => print.remove());
  print.addEventListener("animationcancel", () => print.remove());
  document.body.append(print);
}, { passive: true });

// Original schematic illustrations for each paper, independent of the published figures.
function dot(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function drawFigures() {
  const blue = "#244987";
  const red = "#d65830";
  const backgrounds = ["#e0eaf5", "#f7e4d6", "#e0eae5"];
  document.querySelectorAll(".figure").forEach((canvas, index) => {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = backgrounds[index];
    ctx.fillRect(0, 0, 180, 112);
    if (canvas.dataset.plot === "diffusion") {
      // Deterministic clusters, gradually resolving from left to right.
      for (let column = 0; column < 3; column++) {
        for (let i = 0; i < 215; i++) {
          const angle = 2.4 * i;
          const r = (25 - column * 10) * Math.pow((i * 13 % 215) / 215, .72);
          const x = 33 + column * 57 + (i % 2 ? 11 : -11) + Math.cos(angle) * r;
          const y = 56 + (i % 4 < 2 ? -17 : 17) + Math.sin(angle) * r;
          ctx.globalAlpha = .45 + .22 * column;
          dot(ctx, x, y, 1, i % 4 === 1 ? red : blue);
        }
      }
    } else if (canvas.dataset.plot === "contours") {
      ctx.lineWidth = .85;
      for (let i = 1; i < 15; i++) {
        ctx.strokeStyle = i % 3 === 0 ? red : blue;
        ctx.globalAlpha = 1 - i * .035;
        ctx.beginPath();
        ctx.ellipse(90, 56, 7 + i * 5.2, 3 + i * 2.4, -.52, 0, 2 * Math.PI);
        ctx.stroke();
      }
      dot(ctx, 90, 56, 3, red);
    } else {
      ctx.lineWidth = .8;
      ctx.strokeStyle = blue;
      for (let i = 0; i < 15; i++) {
        ctx.beginPath();
        for (let x = -70; x <= 70; x++) {
          ctx.lineTo(72 + x + i * 2.7, 57 + i * 2.65 - x * x * .009);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = red;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = [[30, 20], [48, 51], [82, 61], [97, 82]];
      for (const [x, y] of steps) ctx.lineTo(x, y);
      ctx.stroke();
      for (const [x, y] of steps) dot(ctx, x, y, 3.4, red);
    }
  });
}

drawFigures();
markSection();
