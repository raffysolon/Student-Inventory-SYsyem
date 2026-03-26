// admin/admin.js
import { DB } from "../js/db.js";
import { requireAuth, logout, setMsg, fmtDate } from "../js/ui.js";

const session = requireAuth("admin");
if (!session) throw new Error("No session");

document.getElementById("who").textContent = `${session.name} • ${session.email}`;
document.getElementById("logoutBtn").addEventListener("click", logout);

const invTableBody = document.querySelector("#invTable tbody");
const reqTableBody = document.querySelector("#reqTable tbody");
const invMsg = document.getElementById("invMsg");
const reqMsg = document.getElementById("reqMsg");

document.getElementById("addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("itemName").value.trim();
  const qty = Number(document.getElementById("itemQty").value);
  const note = document.getElementById("itemNote").value.trim();

  if (!name) return setMsg(invMsg, "Item name is required.", false);
  if (!Number.isFinite(qty) || qty < 0) return setMsg(invMsg, "Invalid quantity.", false);

  const items = DB.getItems();
  const exists = items.find(x => x.name.toLowerCase() === name.toLowerCase());

  // If exists, just add qty (friendly behavior)
  if (exists) {
    exists.qty += qty;
    if (note) exists.note = note;
    DB.setItems(items);
    setMsg(invMsg, "Item exists—stock updated instead.", true);
  } else {
    items.push({ id: DB.uid(), name, qty, note });
    DB.setItems(items);
    setMsg(invMsg, "Item added.", true);
  }

  e.target.reset();
  document.getElementById("itemQty").value = 1;
  renderInventory();
  renderReports();
});

function renderInventory() {
  const items = DB.getItems().sort((a,b) => a.name.localeCompare(b.name));
  document.getElementById("invCount").textContent = `${items.length} items`;

  invTableBody.innerHTML = items.map(it => `
    <tr>
      <td>
        <div><strong>${escapeHtml(it.name)}</strong></div>
        <div class="muted small">${escapeHtml(it.note || "")}</div>
      </td>
      <td>${it.qty}</td>
      <td class="right">
        <button class="btn" data-action="setqty" data-id="${it.id}">Set Qty</button>
      </td>
    </tr>
  `).join("");

  invTableBody.querySelectorAll("button[data-action='setqty']").forEach(btn => {
    btn.addEventListener("click", () => setQty(btn.dataset.id));
  });
}

function setQty(itemId) {
  const items = DB.getItems();
  const it = items.find(x => x.id === itemId);
  if (!it) return;

  const qtyStr = prompt(`Set quantity for "${it.name}" (current: ${it.qty})`, String(it.qty));
  if (qtyStr === null) return;

  const qty = Number(qtyStr);
  if (!Number.isFinite(qty) || qty < 0) return setMsg(invMsg, "Invalid quantity.", false);

  it.qty = qty;
  DB.setItems(items);
  setMsg(invMsg, "Quantity updated.", true);
  renderInventory();
}

function renderRequests() {
  const reqs = DB.getRequests().sort((a,b) => b.createdAt - a.createdAt);
  document.getElementById("reqCount").textContent = `${reqs.length} total`;

  reqTableBody.innerHTML = reqs.map(r => {
    const canAct = r.status === "pending";
    return `
      <tr>
        <td>
          <div><strong>${escapeHtml(r.userName)}</strong></div>
          <div class="muted small">${fmtDate(r.createdAt)}</div>
        </td>
        <td>${escapeHtml(r.itemName)}</td>
        <td>${r.qty}</td>
        <td>${statusLabel(r.status)}</td>
        <td class="right">
          <div class="row" style="justify-content:flex-end">
            <button class="btn ok" data-action="approve" data-id="${r.id}" ${canAct ? "" : "disabled"}>Approve</button>
            <button class="btn danger" data-action="reject" data-id="${r.id}" ${canAct ? "" : "disabled"}>Reject</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  reqTableBody.querySelectorAll("button[data-action='approve']").forEach(b => {
    b.addEventListener("click", () => approve(b.dataset.id));
  });
  reqTableBody.querySelectorAll("button[data-action='reject']").forEach(b => {
    b.addEventListener("click", () => reject(b.dataset.id));
  });
}

function approve(reqId) {
  const reqs = DB.getRequests();
  const r = reqs.find(x => x.id === reqId);
  if (!r || r.status !== "pending") return;

  const items = DB.getItems();
  const it = items.find(x => x.id === r.itemId);
  if (!it) return setMsg(reqMsg, "Item not found in inventory.", false);
  if (it.qty < r.qty) return setMsg(reqMsg, "Not enough stock to approve.", false);

  // Deduct stock, mark approved
  it.qty -= r.qty;
  DB.setItems(items);

  r.status = "approved";
  r.updatedAt = Date.now();
  DB.setRequests(reqs);

  setMsg(reqMsg, "Approved. Stock deducted.", true);
  renderInventory();
  renderRequests();
  renderReports();
}

function reject(reqId) {
  const reqs = DB.getRequests();
  const r = reqs.find(x => x.id === reqId);
  if (!r || r.status !== "pending") return;

  r.status = "rejected";
  r.updatedAt = Date.now();
  DB.setRequests(reqs);

  setMsg(reqMsg, "Rejected request.", true);
  renderRequests();
  renderReports();
}

function renderReports() {
  const users = DB.getUsers();
  const items = DB.getItems();
  const reqs = DB.getRequests();

  const totalStudents = users.filter(u => u.role === "student").length;
  const pending = reqs.filter(r => r.status === "pending").length;
  const approved = reqs.filter(r => r.status === "approved").length;
  const returned = reqs.filter(r => r.status === "returned").length;

  document.getElementById("summaryText").innerHTML = `
    <div>Students: <strong>${totalStudents}</strong></div>
    <div>Inventory items: <strong>${items.length}</strong></div>
    <div>Pending requests: <strong>${pending}</strong></div>
    <div>Approved (currently borrowed): <strong>${approved}</strong></div>
    <div>Returned: <strong>${returned}</strong></div>
  `;

  // Top borrowed based on approved + returned totals
  const counts = new Map();
  reqs.forEach(r => {
    if (r.status === "approved" || r.status === "returned") {
      counts.set(r.itemName, (counts.get(r.itemName) || 0) + r.qty);
    }
  });

  const top = [...counts.entries()].sort((a,b) => b[1] - a[1]).slice(0, 6);
  document.getElementById("topItems").innerHTML = top.length
    ? top.map(([name, qty]) => `<div>${escapeHtml(name)} — <strong>${qty}</strong></div>`).join("")
    : `<div class="muted">No usage yet.</div>`;
}

document.getElementById("exportBtn").addEventListener("click", () => {
  const data = {
    exportedAt: new Date().toISOString(),
    users: DB.getUsers().map(u => ({ id: u.id, role: u.role, name: u.name, email: u.email })),
    items: DB.getItems(),
    requests: DB.getRequests()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `sis_report_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById("clearDemoBtn").addEventListener("click", () => {
  // reset all keys then init again
  localStorage.removeItem(DB.keys.users);
  localStorage.removeItem(DB.keys.items);
  localStorage.removeItem(DB.keys.requests);
  localStorage.removeItem(DB.keys.session);
  DB.init();
  setMsg(invMsg, "Demo data re-seeded.", true);
  renderInventory();
  renderRequests();
  renderReports();
});

function statusLabel(status) {
  const map = {
    pending: `<span class="pill">Pending</span>`,
    approved: `<span class="pill" style="border-color:#bbf7d0;color:#166534">Approved</span>`,
    rejected: `<span class="pill" style="border-color:#fecaca;color:#b91c1c">Rejected</span>`,
    returned: `<span class="pill" style="border-color:#e5e7eb;color:#374151">Returned</span>`
  };
  return map[status] || `<span class="pill">${escapeHtml(status)}</span>`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[m]));
}

// initial render
renderInventory();
renderRequests();
renderReports();
