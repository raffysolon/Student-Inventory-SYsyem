// js/ui.js
import { DB } from "./db.js";

export function requireAuth(role /* optional */) {
  const s = DB.getSession();
  if (!s) {
    window.location.href = "../index.html";
    return null;
  }
  if (role && s.role !== role) {
    // send them to their correct dashboard
    window.location.href = s.role === "admin" ? "../admin/dashboard.html" : "../user/dashboard.html";
    return null;
  }
  return s;
}

export function logout() {
  DB.clearSession();
  window.location.href = "../index.html";
}

export function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleString();
}

export function setMsg(el, text, ok = true) {
  el.textContent = text || "";
  el.className = "msg " + (text ? (ok ? "ok" : "err") : "");
}
