// user/user.js
import { DB } from "../js/db.js";
import { requireAuth, logout, setMsg, fmtDate } from "../js/ui.js";

const session = requireAuth("student");
if (!session) throw new Error("No session");

document.getElementById("who").textContent = `${session.name} • ${session.email}`;
document.getElementById("logoutBtn").addEventListener("click", logout);

const itemsTableBody = document.querySelector("#itemsTable tbody");
const reqTableBody = document.querySelector("#reqTable tbody");
const itemMsg = document.getElementById("itemMsg");
const reqMsg = document.getElementById("reqMsg");

function renderItems() {
  const items = DB.getItems().sort((a,b) => a.name.localeCompare(b.name));
  document.getElementById("itemsCount").textContent = `${items.length} items`;

  itemsTableBody.innerHTML = items.map(it => {
    const disabled = it.qty <= 0 ? "disabled" : "";
    return `
      <tr>
        <td>
          <div><strong>${escapeHtml(it.name)}</strong></div>
          <div class="muted small">${escapeHtml(it.note || "")}</div>
        </td>
        <td>${it.qty}</td>
        <td class="right">
          <button class="btn primary" data-action="request" data-id="${it.id}" ${disabled}>
            Request
          </button>
        </td>
      </tr>
    `;
  }).join("");

  itemsTableBody.querySelectorAll("button[data-action='request']").forEach(btn => {
    btn.addEventListener("click", () => openRequest(btn.dataset.id));
  });
}

function openRequest(itemId) {
  const items = DB.getItems();
  const it = items.find(x => x.id === itemId);
  if (!it) return;

  const qtyStr = prompt(`Request "${it.name}"\nAvailable: ${it.qty}\nEnter quantity:`, "1");
  if (qtyStr === null) return;

  const qty = Number(qtyStr);
  if (!Number.isFinite(qty) || qty <= 0) return setMsg(itemMsg, "Invalid quantity.", false);
  if (qty > it.qty) return setMsg(itemMsg, "Quantity exceeds available stock.", false);

  // Create request (pending)
  const reqs = DB.getRequests();
  reqs.push({
    id: DB.uid(),
    userId: session.userId,
    userName: session.name,
    itemId: it.id,
    itemName: it.name,
    qty,
    status: "pending",          // pending | approved | rejected | returned
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  DB.setRequests(reqs);

  setMsg(itemMsg, "Request submitted. Waiting for admin approval.", true);
  renderRequests();
}

function renderRequests() {
  const reqs = DB.getRequests()
    .filter(r => r.userId === session.userId)
    .sort((a,b) => b.createdAt - a.createdAt);

  document.getElementById("reqCount").textContent = `${reqs.length} requests`;

  reqTableBody.innerHTML = reqs.map(r => {
    const statusPill = statusLabel(r.status);
    const canReturn = r.status === "approved";
    return `
      <tr>
        <td>
          <div><strong>${escapeHtml(r.itemName)}</strong></div>
          <div class="muted small">Requested: ${fmtDate(r.createdAt)}</div>
        </td>
        <td>${r.qty}</td>
        <td>${statusPill}</td>
        <td class="right">
          <button class="btn ok" data-action="return" data-id="${r.id}" ${canReturn ? "" : "disabled"}>
            Return
          </button>
        </td>
      </tr>
    `;
  }).join("");

  reqTableBody.querySelectorAll("button[data-action='return']").forEach(btn => {
    btn.addEventListener("click", () => returnItem(btn.dataset.id));
  });
}

function returnItem(reqId) {
  const reqs = DB.getRequests();
  const r = reqs.find(x => x.id === reqId && x.userId === session.userId);
  if (!r) return;

  if (r.status !== "approved") return setMsg(reqMsg, "Only approved items can be returned.", false);

  // Update status to returned and add stock back
  r.status = "returned";
  r.updatedAt = Date.now();
  DB.setRequests(reqs);

  const items = DB.getItems();
  const it = items.find(x => x.id === r.itemId);
  if (it) {
    it.qty += r.qty;
    DB.setItems(items);
  }

  setMsg(reqMsg, "Returned successfully. Inventory updated.", true);
  renderItems();
  renderRequests();
}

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

renderItems();
renderRequests();
