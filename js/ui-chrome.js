const UI_THEME_KEY = "sp_dan_ba_theme_v1";
const UI_PALETTE_KEY = "sp_dan_ba_palette_v1";
const UI_SIDEBAR_KEY = "sp_dan_ba_sidebar_v1";
const UI_PALETTES = ["water", "flame", "thunder", "sakura"];

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function currentPalette() {
  const palette = document.documentElement.getAttribute("data-palette");
  return UI_PALETTES.includes(palette) ? palette : "water";
}

function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  try { localStorage.setItem(UI_THEME_KEY, next); } catch (err) {}
  document.querySelectorAll("#btn-theme, #btn-theme-login").forEach((btn) => {
    btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
    btn.title = next === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    btn.innerHTML = next === "dark" ? iconSun() : iconMoon();
  });
}

function applyPalette(palette) {
  const next = UI_PALETTES.includes(palette) ? palette : "water";
  document.documentElement.setAttribute("data-palette", next);
  try { localStorage.setItem(UI_PALETTE_KEY, next); } catch (err) {}
  document.querySelectorAll(".palette-swatch").forEach((btn) => {
    const active = btn.getAttribute("data-palette") === next;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-checked", active ? "true" : "false");
    btn.setAttribute("role", "radio");
  });
}

function applySidebar(collapsed) {
  document.body.classList.toggle("sidebar-collapsed", !!collapsed);
  try { localStorage.setItem(UI_SIDEBAR_KEY, collapsed ? "1" : "0"); } catch (err) {}
  const btn = document.getElementById("btn-sidebar");
  if (btn) btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
}

function applyMobileNav(open) {
  document.body.classList.toggle("nav-open", !!open);
}

function iconMoon() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.5A8.5 8.5 0 1 0 20.5 14 7 7 0 0 1 15.5 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
}

function iconSun() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v2.2M12 18.8V21M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M3 12h2.2M18.8 12H21M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
}

function bootUiChrome() {
  let theme = "light";
  let palette = "water";
  let collapsed = false;
  try {
    theme = localStorage.getItem(UI_THEME_KEY) || "light";
    palette = localStorage.getItem(UI_PALETTE_KEY) || "water";
    collapsed = localStorage.getItem(UI_SIDEBAR_KEY) === "1";
  } catch (err) {}
  applyTheme(theme);
  applyPalette(palette);
  applySidebar(collapsed);
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#btn-theme, #btn-theme-login")) {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
    return;
  }
  const passToggle = e.target.closest("#btn-login-pass");
  if (passToggle) {
    const input = document.getElementById("login-pass");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    passToggle.setAttribute("aria-pressed", show ? "true" : "false");
    passToggle.textContent = show ? "Sembunyi" : "Lihat";
    return;
  }
  const swatch = e.target.closest(".palette-swatch");
  if (swatch) {
    applyPalette(swatch.getAttribute("data-palette"));
    return;
  }
  if (e.target.closest("#btn-sidebar")) {
    applySidebar(!document.body.classList.contains("sidebar-collapsed"));
    return;
  }
  if (e.target.closest("#btn-menu")) {
    applyMobileNav(!document.body.classList.contains("nav-open"));
    return;
  }
  if (e.target.closest("#nav-scrim")) {
    applyMobileNav(false);
    return;
  }
  if (e.target.closest("[data-nav]")) applyMobileNav(false);
});

bootUiChrome();
