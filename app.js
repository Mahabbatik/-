
"use strict";

const library = new Library();

window.addEventListener("resize", () => {
  console.log("window.innerWidth =", window.innerWidth);
});

//5.1.3
let savedTitle = document.title; 
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    savedTitle = document.title; 
    document.title = "Вернись!";
  } else {
    document.title = savedTitle; 
  }
});

//5.3
async function init() {
  try {
    await library.load();
    refresh();
  } catch (e) {
    const errBox = document.querySelector("#load-error");
    errBox.textContent = "Не удалось загрузить данные: " + e.message;
    errBox.classList.remove("hidden");
  }
}

let sortKey = null;
let sortDir = 1;

function refresh() {
  renderAuth();
  renderCatalog();
  renderMyBooks();
  document.querySelector("#year").textContent = new Date().getFullYear();
}

function renderAuth() {
  const auth = document.querySelector("#auth");
  const loginSection = document.querySelector("#login");
  auth.innerHTML = "";
  const user = library.currentUser;
  if (user) {
    loginSection.classList.add("hidden");
    auth.append(document.createTextNode(user.name + ". "));
    const out = document.createElement("button");
    out.type = "button";
    out.textContent = "Выйти";
    out.addEventListener("click", () => {
      library.logout();
      refresh();
    });
    auth.append(out);
  } else {
    auth.append(document.createTextNode("Гость. "));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "login-btn";
    btn.textContent = "Войти";
    btn.addEventListener("click", () => loginSection.classList.toggle("hidden"));
    auth.append(btn);
  }
}

function renderCatalog() {
  const form = document.querySelector("#search-form");
  const q = form.elements.q.value;
  const genre = form.elements.genre.value;
  let list = library.search(q, genre);

  if (sortKey) {
    list = [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      const cmp = typeof va === "number"
        ? va - vb
        : String(va).localeCompare(String(vb), "ru");
      return cmp * sortDir;
    });
  }

  const tbody = document.querySelector("#books tbody");
  tbody.innerHTML = "";
  for (const b of list) {
    const tr = document.createElement("tr");
    tr.className = "book" + (b.available ? "" : " unavailable");
    tr.dataset.id = b.id;
    tr.dataset.genre = b.genre;
    tr.dataset.available = b.available;

    const cells = ["title", "author", "year", "genre", "rating"];
    for (const key of cells) {
      const td = document.createElement("td");
      td.className = key;
      td.textContent = b[key];
      tr.append(td);
    }
    const tdAction = document.createElement("td");
    const btn = document.createElement("button");
    btn.className = "take";
    btn.type = "button";
    btn.disabled = !b.available;
    btn.textContent = b.available ? "Взять" : "Выдана";
    tdAction.append(btn);
    tr.append(tdAction);
    tbody.append(tr);
  }
}

function renderMyBooks() {
  const ul = document.querySelector("#my-list");
  ul.innerHTML = "";
  const user = library.currentUser;
  if (!user) {
    const li = document.createElement("li");
    li.textContent = "Войдите, чтобы увидеть свои книги.";
    ul.append(li);
    return;
  }

  const active = library.myLoans();
  if (!active.length) {
    const li = document.createElement("li");
    li.textContent = "У вас нет книг на руках.";
    ul.append(li);
  }
  for (const loan of active) {
    const li = document.createElement("li");
    li.dataset.bookId = loan.bookId;
    const due = new Date(loan.takenAt);
    due.setDate(due.getDate() + 28);
    const dueStr = due.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
    li.append(document.createTextNode((loan.book ? loan.book.title : "Книга #" + loan.bookId) + " "));
    const span = document.createElement("span");
    span.className = "due";
    span.textContent = "вернуть до " + dueStr;
    li.append(span, " ");
    const back = document.createElement("button");
    back.type = "button";
    back.className = "return";
    back.textContent = "Вернуть";
    li.append(back);
    ul.append(li);
  }

  const history = library.myHistory();
  for (const loan of history) {
    const li = document.createElement("li");
    li.append(document.createTextNode((loan.book ? loan.book.title : "Книга #" + loan.bookId) + " — возвращена, оценка: "));
    const select = document.createElement("select");
    select.className = "rate";
    select.dataset.loanId = loan.id;
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "—";
    select.append(empty);
    for (let r = 1; r <= 5; r++) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      select.append(opt);
    }
    if (loan.rating !== null) select.value = String(loan.rating);
    li.append(select);
    ul.append(li);
  }
}

document.querySelector("#login-form").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  try {
    library.login(f.elements.login.value.trim(), f.elements.password.value);
    f.reset();
    document.querySelector("#login-error").textContent = "";
    document.querySelector("#login").classList.add("hidden");
    refresh();
  } catch (err) {
    document.querySelector("#login-error").textContent = err.message;
  }
});

document.querySelector("#search-form").addEventListener("submit", e => {
  e.preventDefault();
  renderCatalog();
});

document.querySelectorAll("#books th[data-sort]").forEach(th => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (sortKey === key) {
      sortDir = -sortDir;
    } else {
      sortKey = key;
      sortDir = 1;
    }
    renderCatalog();
  });
});

document.querySelector("#books tbody").addEventListener("click", e => {
  const btn = e.target.closest("button.take");
  if (!btn) return;
  const tr = btn.closest("tr.book");
  try {
    library.takeBook(Number(tr.dataset.id));
    refresh();
  } catch (err) {
    alert(err.message);
  }
});

document.querySelector("#my-list").addEventListener("click", e => {
  const btn = e.target.closest("button.return");
  if (!btn) return;
  const li = btn.closest("li");
  try {
    library.returnBook(Number(li.dataset.bookId));
    refresh();
  } catch (err) {
    alert(err.message);
  }
});

document.querySelector("#my-list").addEventListener("change", e => {
  const select = e.target.closest("select.rate");
  if (!select || !select.value) return;
  try {
    library.rateLoan(Number(select.dataset.loanId), Number(select.value));
    refresh();
  } catch (err) {
    alert(err.message);
  }
});

document.querySelector("#add-form").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  const errBox = document.querySelector("#add-error");
  const data = {
    title: f.elements.title.value.trim(),
    author: f.elements.author.value.trim(),
    year: f.elements.year.value,
    genre: f.elements.genre.value,
    available: f.elements.available.checked
  };
  if (data.title.length < 2) {
    errBox.textContent = "Название должно быть не короче 2 символов";
    return;
  }
  if (!data.author || !data.genre) {
    errBox.textContent = "Заполните автора и жанр";
    return;
  }
  if (data.year && (Number(data.year) < 1450 || Number(data.year) > 2026)) {
    errBox.textContent = "Год должен быть от 1450 до 2026";
    return;
  }
  try {
    library.addBook(data);
    errBox.textContent = "";
    f.reset();
    refresh();
  } catch (err) {
    errBox.textContent = err.message;
  }
});

init();
