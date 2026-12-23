// ---------- Supabase ----------
const SUPABASE_URL = "https://xprsjhxabngaswgsbozp.supabase.co";
const SUPABASE_KEY = "sb_publishable_O8g5i7nvWxeHGFr6ydHXGQ_qNjtQlA4";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

async function loadMenu() {
  const { data, error } = await db.from("dishes").select("*").order("id");
  if (error) {
    console.error("Could not load menu:", error.message);
    return getData("menu", defaultMenu);      // fall back to the old data
  }
  return data;
}
// Each dish is an object; the menu is an array of them
const defaultMenu = [
  { name: "Aloo Paratha", day: "Mon", meal: "Breakfast", type: "Vegetarian" },
  { name: "Curd", day: "Mon", meal: "Breakfast", type: "Vegetarian" },
  { name: "Dal", day: "Mon", meal: "Lunch", type: "Vegetarian" },
  { name: "Rice", day: "Mon", meal: "Lunch", type: "Vegetarian" },
  { name: "Samosa", day: "Mon", meal: "Snacks", type: "Vegetarian" },
  { name: "Paneer Butter Masala", day: "Mon", meal: "Dinner", type: "Vegetarian", special: true },
  { name: "Chicken Curry", day: "Tue", meal: "Dinner", type: "Non-Vegetarian" },
  { name: "Pasta", day: "Wed", meal: "Lunch", type: "Vegetarian" },
  { name: "Gulab Jamun", day: "Sun", meal: "Dinner", type: "Dessert" },
  { name: "Poha", day: "Tue", meal: "Breakfast", type: "Vegetarian" }
];
let menu = await loadMenu();   // load from Supabase or use default
// Older dishes have no id yet; give each one so we can edit and delete it
// ---------- Current user (from Supabase Auth) ----------
async function loadCurrentUser() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;

  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", session.user.id)
    .maybeSingle();

  return {
    id: session.user.id,
    email: session.user.email,
    role: profile ? profile.role : "student"
  };
}

let currentUser = await loadCurrentUser();
function getCurrentUser() { return currentUser; }

menu.forEach((d, i) => { if (!d.id) d.id = i + 1; });

const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];
let selectedDay = "Mon";

const foodEmoji = { "Vegetarian": "🥗", "Non-Vegetarian": "🍗", "Dessert": "🍮" };
const dotClass = { "Vegetarian": "veg", "Non-Vegetarian": "nonveg", "Dessert": "dessert" };

function cardHTML(d, showWhere) {
  const visual = d.image
    ? `<img src="${escapeHTML(d.image)}" alt="${escapeHTML(d.name)}">`
    : `<div class="dish-emoji">${foodEmoji[d.type] || "🍽️"}</div>`;

  return `
    <div class="dish-card">
      ${visual}
      <h3>${escapeHTML(d.name)}</h3>
      <p class="diet"><span class="dot ${dotClass[d.type] || ""}"></span>${d.type}</p>
      ${d.description ? `<p><small>${escapeHTML(d.description)}</small></p>` : ""}
      ${showWhere ? `<p class="diet">${d.day} · ${d.meal}</p>` : ""}
      ${d.special ? '<span class="badge">⭐ Special</span>' : ""}
    </div>`;
}

function renderMenu() {
  const container = document.getElementById("menu-container");
  if (!container) return;

  const query = document.getElementById("search").value.trim().toLowerCase();
  const mealFilter = document.getElementById("filter-meal").value;
  const typeFilter = document.getElementById("filter-type").value;

  // Search mode: look through the whole week
  if (query) {
    const results = menu.filter(d =>
      d.name.toLowerCase().includes(query) &&
      (!mealFilter || d.meal === mealFilter) &&
      (!typeFilter || d.type === typeFilter)
    );

    if (results.length === 0) {
      container.innerHTML = `<section><p>No dish found for "${query}".</p></section>`;
      return;
    }
    container.innerHTML = `<section><h2>Search results</h2>
      <div class="dish-grid">${results.map(d => cardHTML(d, true)).join("")}</div></section>`;
    return;
  }

  // Normal mode: show the selected day
  container.innerHTML = "";
  meals.filter(m => !mealFilter || m === mealFilter).forEach(meal => {
    const dishes = menu.filter(d =>
      d.day === selectedDay && d.meal === meal &&
      (!typeFilter || d.type === typeFilter)
    );
    container.innerHTML += `<section><h2>${meal}</h2>${dishes.length
      ? `<div class="dish-grid">${dishes.map(d => cardHTML(d, false)).join("")}</div>`
      : "<p>Nothing listed.</p>"
      }</section>`;
  });
}

document.querySelectorAll(".day-tabs button").forEach(btn => {
  btn.addEventListener("click", () => {
    selectedDay = btn.dataset.day;
    renderMenu();
  });
});
["search", "filter-meal", "filter-type"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("input", renderMenu);
});

renderMenu();
// ---------- Storage helpers (every page uses these) ----------
function getData(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- Ratings ----------
function getAverages() {
  const ratings = getData("ratings", []);
  const names = [...new Set(menu.map(d => d.name))];   // unique dish names

  return names.map(name => {
    const mine = ratings.filter(r => r.dish === name);
    const total = mine.reduce((sum, r) => sum + r.stars, 0);
    return { name, count: mine.length, avg: mine.length ? total / mine.length : 0 };
  });
}
// Read-only stars, filled to match an average (e.g. 3.6 fills 72%)
function starsHTML(avg) {
  const pct = Math.round((avg / 5) * 100);
  return `<span class="stars-static" style="--pct:${pct}%" aria-label="${avg.toFixed(1)} out of 5">★★★★★</span>`;
}

// Clickable stars: returns functions to read and reset the choice
function setupStarInput(box) {
  let chosen = 0;
  box.innerHTML = [1, 2, 3, 4, 5].map(n =>
    `<button type="button" data-value="${n}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`
  ).join("");

  const stars = [...box.querySelectorAll("button")];
  const paint = upTo => stars.forEach((s, i) => s.classList.toggle("on", i < upTo));

  stars.forEach((s, i) => {
    s.addEventListener("mouseenter", () => paint(i + 1));      // preview on hover
    s.addEventListener("click", () => { chosen = i + 1; paint(chosen); });
  });
  box.addEventListener("mouseleave", () => paint(chosen));     // back to the real choice

  return { get: () => chosen, reset: () => { chosen = 0; paint(0); } };
}

function renderRatings() {
  const list = document.getElementById("dish-ratings");
  if (!list) return;

  const rated = getAverages()
    .filter(d => d.count > 0)
    .sort((a, b) => b.avg - a.avg);

  document.getElementById("top-dish").innerHTML = rated.length
    ? `${escapeHTML(rated[0].name)} ${starsHTML(rated[0].avg)} <strong>${rated[0].avg.toFixed(1)}</strong>`
    : "No ratings yet";

  list.innerHTML = rated.map((d, i) => {
    let tag = "";
    if (i === 0) tag = " 🔥 Popular";
    else if (i === rated.length - 1) tag = " 👎 Least rated";
    return `<li>${escapeHTML(d.name)} ${starsHTML(d.avg)}
      <strong>${d.avg.toFixed(1)}</strong>
      (${d.count} rating${d.count === 1 ? "" : "s"})${tag}</li>`;
  }).join("");
}

const dishSelect = document.getElementById("dish");
if (dishSelect) {
  [...new Set(menu.map(d => d.name))].forEach(name => {
    dishSelect.innerHTML += `<option>${escapeHTML(name)}</option>`;
  });

  const starInput = setupStarInput(document.getElementById("star-input"));
  const msg = document.getElementById("rating-msg");

  document.getElementById("rating-form").addEventListener("submit", e => {
    e.preventDefault();
    if (!starInput.get()) {
      msg.textContent = "Please pick a star rating first.";
      return;
    }
    const ratings = getData("ratings", []);
    ratings.push({ dish: dishSelect.value, stars: starInput.get() });
    saveData("ratings", ratings);

    msg.textContent = `Thanks! You rated ${dishSelect.value} ${starInput.get()} ★`;
    starInput.reset();
    renderRatings();
  });

  renderRatings();
}

// ---------- Login, register, logout ----------
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const msg = document.getElementById("login-msg");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");

  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    msg.textContent = "Signing in...";

    const { data, error } = await db.auth.signInWithPassword({
      email: emailInput.value.trim().toLowerCase(),
      password: passwordInput.value
    });
    if (error) {
      msg.textContent = error.message;
      return;
    }

    const { data: profile } = await db
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    location.href = profile && profile.role === "admin" ? "admin.html" : "index.html";
  });

  const registerBtn = document.getElementById("register-btn");
  if (registerBtn) registerBtn.addEventListener("click", async () => {
    if (!loginForm.reportValidity()) return;
    msg.textContent = "Creating account...";

    const { data, error } = await db.auth.signUp({
      email: emailInput.value.trim().toLowerCase(),
      password: passwordInput.value
    });
    if (error) {
      msg.textContent = error.message;
      return;
    }

    if (data.session) {
      location.href = "index.html";           // confirmation is off: already logged in
    } else {
      msg.textContent = "Check your email to confirm your account, then log in.";
    }
  });
}

// Nav: turn "Login" into "Logout" when someone is signed in
const loginLink = document.querySelector('nav a[href="login.html"]');
if (loginLink && currentUser) {
  loginLink.textContent = "Logout";
  loginLink.href = "#";
  loginLink.addEventListener("click", async e => {
    e.preventDefault();
    await db.auth.signOut();
    location.href = "login.html";
  });
}

// Admin page logout button
const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await db.auth.signOut();
    location.href = "login.html";
  });
}

// Admin page guard
if (document.body.dataset.page === "admin") {
  if (!currentUser || currentUser.role !== "admin") location.href = "login.html";
}
// ---------- Polls ----------
const defaultPolls = [
  {
    id: 1,
    question: "Which dessert should we have on Sunday?",
    options: [
      { text: "Gulab Jamun", votes: 0 },
      { text: "Ice Cream", votes: 0 },
      { text: "Rasgulla", votes: 0 }
    ],
    voters: []
  }
];

function getPolls() { return getData("polls", defaultPolls); }

function renderPolls() {
  const box = document.getElementById("poll-container");
  if (!box) return;

  const polls = getPolls();
  const user = getCurrentUser();

  if (polls.length === 0) {
    box.innerHTML = "<p>No active polls right now.</p>";
    return;
  }

  box.innerHTML = polls.map(poll => {
    const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
    const best = Math.max(...poll.options.map(o => o.votes));
    const hasVoted = user && poll.voters.includes(user.email);

    const results = poll.options.map(o => {
      const pct = total ? Math.round((o.votes / total) * 100) : 0;
      const crown = total && o.votes === best ? " 🏆" : "";
      return `<p>${o.text}: ${pct}% (${o.votes} vote${o.votes === 1 ? "" : "s"})${crown}</p>
            <progress value="${pct}" max="100"></progress>`;
    }).join("");

    let voteUI;
    if (!user) {
      voteUI = `<p><a href="login.html">Login</a> to vote.</p>`;
    } else if (hasVoted) {
      voteUI = `<p>You have already voted. ✅</p>`;
    } else {
      voteUI = `<form class="poll-form" data-poll="${poll.id}">` +
        poll.options.map((o, i) =>
          `<input type="radio" name="opt" id="p${poll.id}o${i}" value="${i}" required>
           <label for="p${poll.id}o${i}">${o.text}</label><br>`
        ).join("") +
        `<button type="submit">Vote</button></form>`;
    }

    return `<div><h3>${poll.question}</h3>${voteUI}${results}</div>`;
  }).join("");

  box.querySelectorAll(".poll-form").forEach(form => {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const allPolls = getPolls();
      const poll = allPolls.find(p => p.id === Number(form.dataset.poll));
      const choice = Number(form.querySelector("input[name=opt]:checked").value);

      if (poll.voters.includes(user.email)) return;   // block repeat votes

      poll.options[choice].votes++;
      poll.voters.push(user.email);
      saveData("polls", allPolls);
      renderPolls();
    });
  });
}

renderPolls();
// ---------- Feedback ----------
const defaultFeedback = [
  { id: 1, category: "Variety", message: "Please add more variety in breakfast.", author: "Anonymous", status: "Pending", date: "2026-12-10" },
  { id: 2, category: "Hygiene", message: "Tables need cleaning.", author: "Anonymous", status: "Resolved", date: "2026-12-08" }
];

function getFeedback() { return getData("feedback", defaultFeedback); }

// Stops user-typed text from being treated as HTML
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderFeedback() {
  const board = document.getElementById("feedback-board");
  if (!board) return;

  const items = getFeedback().slice().reverse();     // newest first
  board.innerHTML = items.length
    ? items.map(f => `
        <li>
          <strong>${escapeHTML(f.category)}</strong>
          <span class="status status-${f.status.toLowerCase()}">${f.status}</span><br>
          ${escapeHTML(f.message)}<br>
          <small>${escapeHTML(f.author)} · ${f.date}</small>
        </li>`).join("")
    : "<li>No feedback yet.</li>";
}

const feedbackForm = document.getElementById("feedback-form");
if (feedbackForm) {
  feedbackForm.addEventListener("submit", e => {
    e.preventDefault();
    const user = getCurrentUser();
    const anonymous = document.getElementById("anon").checked;
    const all = getFeedback();

    all.push({
      id: Date.now(),
      category: document.getElementById("category").value,
      message: document.getElementById("message").value.trim(),
      author: anonymous || !user ? "Anonymous" : user.email,
      status: "Pending",
      date: new Date().toISOString().slice(0, 10)
    });

    saveData("feedback", all);
    feedbackForm.reset();
    renderFeedback();
  });
}

renderFeedback();
// ---------- Home page ----------
function renderHome() {
  const specialBox = document.getElementById("today-special");
  if (!specialBox) return;                       // not the Home page

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = days[new Date().getDay()];

  const specials = menu.filter(d => d.day === today && d.special);
  specialBox.innerHTML = specials.length
    ? `<div class="dish-grid">${specials.map(d => cardHTML(d, true)).join("")}</div>`
    : "<p>No special meal today.</p>";

  const top = getAverages()
    .filter(d => d.count > 0)
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 3);
  document.getElementById("top-dishes").innerHTML = top.length
    ? top.map(d => `<li>${escapeHTML(d.name)} ${starsHTML(d.avg)} ${d.avg.toFixed(1)}</li>`).join("")
    : "<li>No ratings yet.</li>";

  const polls = getPolls();
  document.getElementById("home-polls").innerHTML = polls.length
    ? polls.map(p => `<p>${escapeHTML(p.question)}</p>`).join("") +
    `<a href="community.html">Vote now</a>`
    : "<p>No active polls right now.</p>";
}

renderHome();
// ---------- Admin: stats and feedback ----------
function renderAdminStats() {
  const box = document.getElementById("admin-stats");
  if (!box) return;

  const ratings = getData("ratings", []);
  const avg = ratings.length
    ? (ratings.reduce((s, r) => s + r.stars, 0) / ratings.length).toFixed(1)
    : "No ratings yet";

  const feedback = getFeedback();
  const countStatus = s => feedback.filter(f => f.status === s).length;

  const rated = getAverages().filter(d => d.count > 0).sort((a, b) => b.avg - a.avg);
  const topDish = rated.length ? `${rated[0].name} (${rated[0].avg.toFixed(1)} ★)` : "No ratings yet";

  const pollLines = getPolls().map(p => {
    const total = p.options.reduce((s, o) => s + o.votes, 0);
    const leader = p.options.reduce((a, b) => (b.votes > a.votes ? b : a));
    return `<li>Poll "${escapeHTML(p.question)}": ${total} votes` +
      (total ? `, leading: ${escapeHTML(leader.text)}` : "") + `</li>`;
  }).join("");

  box.innerHTML = `
    <li>Total dishes: ${new Set(menu.map(d => d.name)).size}</li>
    <li>Average rating: ${avg}</li>
    <li>Total feedback: ${feedback.length}</li>
    <li>Pending: ${countStatus("Pending")} · Reviewed: ${countStatus("Reviewed")} · Resolved: ${countStatus("Resolved")}</li>
    <li>Most popular dish: ${topDish}</li>
    ${pollLines}`;
}

function renderAdminFeedback() {
  const box = document.getElementById("admin-feedback");
  if (!box) return;

  const all = getFeedback();

  box.innerHTML = all.length
    ? all.slice().reverse().map(f => `
        <div class="fb-item">
          <strong>${escapeHTML(f.category)}</strong>
          <small>· ${escapeHTML(f.author)} · ${f.date}</small><br>
          ${escapeHTML(f.message)}<br>
          <select data-id="${f.id}">
            ${["Pending", "Reviewed", "Resolved"].map(s =>
      `<option ${s === f.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>`).join("")
    : "<p>No feedback yet.</p>";

  // Trends: how many feedback entries per category
  const counts = {};
  all.forEach(f => { counts[f.category] = (counts[f.category] || 0) + 1; });
  document.getElementById("admin-trends").innerHTML =
    Object.entries(counts).map(([cat, n]) => `<li>${cat}: ${n}</li>`).join("") ||
    "<li>No data yet.</li>";

  box.querySelectorAll("select").forEach(sel => {
    sel.addEventListener("change", () => {
      const list = getFeedback();
      const item = list.find(f => f.id === Number(sel.dataset.id));
      item.status = sel.value;
      saveData("feedback", list);
      renderAdminStats();            // keep the counts in sync
    });
  });
}



renderAdminStats();
renderAdminFeedback();
// ---------- Admin: menu management ----------
let editingId = null;
const dishForm = document.getElementById("dish-form");

function renderAdminMenu() {
  const box = document.getElementById("admin-menu");
  if (!box) return;

  box.innerHTML = menu.map(d => `
    <div class="fb-item">
      <strong>${escapeHTML(d.name)}</strong>
      ${d.special ? '<span class="badge">Special</span>' : ""}<br>
      <small>${d.day} · ${d.meal} · ${d.type}</small><br>
      <button data-edit="${d.id}">Edit</button>
      <button data-del="${d.id}">Delete</button>
    </div>`).join("") || "<p>No dishes yet.</p>";

  box.querySelectorAll("[data-edit]").forEach(btn => {
    btn.addEventListener("click", () => {
      const d = menu.find(x => x.id === Number(btn.dataset.edit));
      editingId = d.id;
      document.getElementById("dishName").value = d.name;
      document.getElementById("dishDay").value = d.day;
      document.getElementById("mealType").value = d.meal;
      document.getElementById("foodType").value = d.type;
      document.getElementById("dishImage").value = d.image || "";
      document.getElementById("dishDesc").value = d.description || "";
      document.getElementById("special").checked = !!d.special;
      document.getElementById("dish-submit").textContent = "Save Changes";
      dishForm.scrollIntoView({ behavior: "smooth" });
    });
  });

  box.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (!confirm("Delete this dish?")) return;
      const { error } = await db.from("dishes").delete().eq("id", Number(btn.dataset.del));
      if (error) { alert(error.message); return; }
      menu = await loadMenu();
      renderAdminMenu();
      renderAdminStats();
    });
  });
}

if (dishForm) {
  dishForm.addEventListener("submit", async e => {
    e.preventDefault();
    const data = {
      name: document.getElementById("dishName").value.trim(),
      day: document.getElementById("dishDay").value,
      meal: document.getElementById("mealType").value,
      type: document.getElementById("foodType").value,
      image: document.getElementById("dishImage").value.trim(),
      description: document.getElementById("dishDesc").value.trim(),
      special: document.getElementById("special").checked
    };

    let error;
    if (editingId) {
      ({ error } = await db.from("dishes").update(data).eq("id", editingId));
    } else {
      ({ error } = await db.from("dishes").insert(data));
    }
    if (error) { alert(error.message); return; }

    editingId = null;
    document.getElementById("dish-submit").textContent = "Add Dish";
    menu = await loadMenu();
    dishForm.reset();
    renderAdminMenu();
    renderAdminStats();
  });
}

renderAdminMenu();

// ---------- Admin: poll management ----------
function renderAdminPolls() {
  const box = document.getElementById("admin-polls");
  if (!box) return;

  const polls = getPolls();
  box.innerHTML = polls.map(p => {
    const total = p.options.reduce((s, o) => s + o.votes, 0);
    const best = Math.max(...p.options.map(o => o.votes));
    const rows = p.options.map((o, i) => `
      <li>${escapeHTML(o.text)}: ${o.votes} vote${o.votes === 1 ? "" : "s"}
        ${total && o.votes === best ? "🏆" : ""}
        <button data-act="rename" data-poll="${p.id}" data-opt="${i}">Rename</button>
      </li>`).join("");

    return `<div class="fb-item">
      <strong>${escapeHTML(p.question)}</strong> <small>(${total} total votes)</small>
      <ul>${rows}</ul>
      <button data-act="add" data-poll="${p.id}">Add option</button>
      <button data-act="delete" data-poll="${p.id}">Delete poll</button>
    </div>`;
  }).join("") || "<p>No polls yet.</p>";

  box.querySelectorAll("[data-act]").forEach(btn => {
    btn.addEventListener("click", () => {
      let all = getPolls();
      const id = Number(btn.dataset.poll);
      const poll = all.find(p => p.id === id);
      const act = btn.dataset.act;

      if (act === "delete") {
        if (!confirm("Delete this poll?")) return;
        all = all.filter(p => p.id !== id);
      } else if (act === "add") {
        const text = prompt("New option:");
        if (!text || !text.trim()) return;
        poll.options.push({ text: text.trim(), votes: 0 });
      } else if (act === "rename") {
        const i = Number(btn.dataset.opt);
        const text = prompt("Rename option:", poll.options[i].text);
        if (!text || !text.trim()) return;
        poll.options[i].text = text.trim();
      }

      saveData("polls", all);
      renderAdminPolls();
      renderAdminStats();
    });
  });
}

const pollForm = document.getElementById("poll-form");
if (pollForm) {
  pollForm.addEventListener("submit", e => {
    e.preventDefault();
    const lines = document.getElementById("poll-options").value
      .split("\n").map(s => s.trim()).filter(s => s);

    if (lines.length < 2) {
      alert("Please enter at least 2 options, one per line.");
      return;
    }

    const all = getPolls();
    all.push({
      id: Date.now(),
      question: document.getElementById("question").value.trim(),
      options: lines.map(text => ({ text, votes: 0 })),
      voters: []
    });
    saveData("polls", all);
    pollForm.reset();
    renderAdminPolls();
    renderAdminStats();
  });
}

renderAdminPolls();
// ---------- Nav polish ----------
const navEl = document.querySelector("nav");
if (navEl) {
  const here = location.pathname.split("/").pop() || "index.html";
  navEl.querySelectorAll("a").forEach(a => {
    if (a.getAttribute("href") === here) a.classList.add("active");
  });

  const brand = document.createElement("a");
  brand.href = "index.html";
  brand.className = "brand";
  brand.textContent = "🍽️ HallBite";
  navEl.prepend(brand);
}
// ---------- Dark mode ----------
let theme = localStorage.getItem("theme") || "light";
document.documentElement.setAttribute("data-theme", theme);

const navBar = document.querySelector("nav");
if (navBar) {
  const toggle = document.createElement("button");
  toggle.className = "theme-toggle";
  toggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";

  toggle.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
    toggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
  });

  navBar.appendChild(toggle);
}