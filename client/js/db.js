// js/db.js
export const DB = {
  keys: {
    users: "sis_users",
    items: "sis_items",
    requests: "sis_requests",
    session: "sis_session"
  },

  init() {
    // Users seed (admin + student demo)
    if (!localStorage.getItem(this.keys.users)) {
      const users = [
        { id: this.uid(), role: "admin", name: "System Admin", email: "admin@school.com", pass: "admin123" },
        { id: this.uid(), role: "student", name: "Demo Student", email: "student@school.com", pass: "student123" }
      ];
      localStorage.setItem(this.keys.users, JSON.stringify(users));
    }

    // Inventory seed
    if (!localStorage.getItem(this.keys.items)) {
      const items = [
        { id: this.uid(), name: "HDMI Cable", qty: 12, note: "IT Lab" },
        { id: this.uid(), name: "Projector Remote", qty: 4, note: "AV Room" },
        { id: this.uid(), name: "USB Flash Drive 32GB", qty: 20, note: "Office" }
      ];
      localStorage.setItem(this.keys.items, JSON.stringify(items));
    }

    // Requests seed
    if (!localStorage.getItem(this.keys.requests)) {
      localStorage.setItem(this.keys.requests, JSON.stringify([]));
    }
  },

  uid() {
    return Math.random().toString(16).slice(2) + Date.now().toString(16);
  },

  getUsers() { return JSON.parse(localStorage.getItem(this.keys.users) || "[]"); },
  setUsers(users) { localStorage.setItem(this.keys.users, JSON.stringify(users)); },

  getItems() { return JSON.parse(localStorage.getItem(this.keys.items) || "[]"); },
  setItems(items) { localStorage.setItem(this.keys.items, JSON.stringify(items)); },

  getRequests() { return JSON.parse(localStorage.getItem(this.keys.requests) || "[]"); },
  setRequests(reqs) { localStorage.setItem(this.keys.requests, JSON.stringify(reqs)); },

  getSession() { return JSON.parse(localStorage.getItem(this.keys.session) || "null"); },
  setSession(session) { localStorage.setItem(this.keys.session, JSON.stringify(session)); },
  clearSession() { localStorage.removeItem(this.keys.session); }
};

DB.init();