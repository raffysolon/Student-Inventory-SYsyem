// js/auth.js
import { DB } from "./db.js";
import { setMsg } from "./ui.js";

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const pass = document.getElementById("loginPass").value;

    const msg = document.getElementById("loginMsg");
    const users = DB.getUsers();
    const u = users.find(x => x.email.toLowerCase() === email && x.pass === pass);

    if (!u) return setMsg(msg, "Invalid email or password.", false);

    DB.setSession({ userId: u.id, role: u.role, name: u.name, email: u.email });

    window.location.href = u.role === "admin" ? "./admin/dashboard.html" : "./user/dashboard.html";
  });
}

if (signupForm) {
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const pass = document.getElementById("pass").value;

    const msg = document.getElementById("signupMsg");
    const users = DB.getUsers();

    if (users.some(x => x.email.toLowerCase() === email)) {
      return setMsg(msg, "Email already exists. Try logging in.", false);
    }

    users.push({ id: DB.uid(), role: "student", name, email, pass });
    DB.setUsers(users);
    setMsg(msg, "Account created! You can log in now.", true);
    signupForm.reset();
  });
}
