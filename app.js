const library = new Library({ books, users, loans });

const state = { query: "", genre: "", sortKey: null, sortDir: 1 };

const tbody = document.querySelector("#books tbody");
const myList = document.querySelector("#my-list");
const historyList = document.querySelector("#history-list");
const auth = document.querySelector("#auth");
const loginSection = document.querySelector("#login");
const loginError = document.querySelector("#login-error");
const addForm = document.querySelector("#add-form");
const addError = document.querySelector("#add-error");

function showMessage(text) {
  const el = document.querySelector("#messages");
  if (el) el.textContent = text;
}

function act(fn) {
  try {
    fn();
    showMessage("");
    refresh();
  } catch (e) {
    showMessage(e.message);
  }
}

function createRow(book) {
  const tr = document.createElement("tr");
  tr.className = "book";
  tr.dataset.id = book.id;
  tr.dataset.genre = book.genre;
  tr.dataset.available = book.available;

  tr.innerHTML = `
    <td class="title"></td>
    <td class="author"></td>
    <td class="year"></td>
    <td class="genre"></td>
    <td class="rating"></td>
  `;
  tr.querySelector(".title").textContent = book.title;
  tr.querySelector(".author").textContent = book.author;
  tr.querySelector(".year").textContent = book.year;
  tr.querySelector(".genre").textContent = book.genre;
  tr.querySelector(".rating").textContent = book.rating ?? "—";

  const td = document.createElement("td");
  const btn = document.createElement("button");
  btn.className = "take";
  btn.type = "button";
  if (book.available) {
    btn.textContent = "Взять";
  } else {
    btn.textContent = "Выдана";
    btn.disabled = true;
  }
  td.append(btn);
  tr.append(td);

  return tr;
}

function renderCatalog(list) {
  tbody.replaceChildren(...list.map(createRow));
}

function refresh() {
  renderCatalog(library.find(state));
  renderMyBooks();
}

function renderAuth() {
  auth.replaceChildren();
  if (library.currentUser) {
    auth.append(document.createTextNode(library.currentUser.name + " "));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Выйти";
    btn.addEventListener("click", () => {
      library.logout();
      loginSection.classList.add("hidden");
      renderAuth();
      refresh();
    });
    auth.append(btn);
    loginSection.classList.add("hidden");
  } else {
    auth.append(document.createTextNode("Гость. "));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Войти";
    btn.addEventListener("click", () => loginSection.classList.toggle("hidden"));
    auth.append(btn);
  }
}

function renderMyBooks() {
  myList.replaceChildren();
  historyList.replaceChildren();
  if (!library.currentUser) return;

  for (const loan of library.getActiveLoans(library.currentUser.id)) {
    const book = library.books.find(b => b.id === loan.bookId);
    if (!book) continue;
    const li = document.createElement("li");
    li.dataset.loanId = loan.id;
    const span = document.createElement("span");
    span.textContent = book.title;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "return";
    btn.textContent = "Вернуть";
    li.append(span, " ", btn);
    myList.append(li);
  }

  for (const loan of library.getHistory(library.currentUser.id)) {
    const book = library.books.find(b => b.id === loan.bookId);
    if (!book) continue;
    const li = document.createElement("li");
    li.dataset.loanId = loan.id;
    const span = document.createElement("span");
    span.textContent = `${book.title} (возвращена ${loan.returnedAt}) `;
    const select = document.createElement("select");
    select.className = "rate";
    for (let i = 1; i <= 5; i++) {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = "★".repeat(i);
      select.append(opt);
    }
    select.value = loan.rating ?? 5;
    if (loan.rating !== null) select.disabled = true;
    li.append(span, select);
    historyList.append(li);
  }
}

document.querySelector('#search-form input[name="q"]').addEventListener("input", e => {
  state.query = e.target.value;
  refresh();
});

document.querySelector('#search-form select[name="genre"]').addEventListener("change", e => {
  state.genre = e.target.value;
  refresh();
});

document.querySelector("#search-form").addEventListener("submit", e => {
  e.preventDefault();
  refresh();
});

//4.2
tbody.addEventListener("click", e => {
  const btn = e.target.closest("button.take");
  if (!btn || btn.disabled) return;
  const tr = btn.closest("tr.book");
  if (!tr) return;
  act(() => library.takeBook(Number(tr.dataset.id)));
});

//4.2
document.querySelector("#books thead").addEventListener("click", e => {
  const th = e.target.closest("th[data-sort]");
  if (!th) return;
  const key = th.dataset.sort;
  if (state.sortKey === key) {
    state.sortDir = -state.sortDir;
  } else {
    state.sortKey = key;
    state.sortDir = 1;
  }
  refresh();
});

//4.3
document.querySelector("#login-form").addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    library.login(data.login, data.password);
    loginError.textContent = "";
    e.target.reset();
    renderAuth();
    refresh();
  } catch (err) {
    loginError.textContent = err.message;
  }
});

//4.4
addForm.addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  data.available = form.elements.available.checked;
  try {
    library.addBook(data);
    addError.textContent = "";
    form.reset();
    refresh();
  } catch (err) {
    addError.textContent = err.message;
  }
});

//4.5
myList.addEventListener("click", e => {
  const btn = e.target.closest("button.return");
  if (!btn) return;
  const loanId = Number(btn.closest("li").dataset.loanId);
  act(() => library.returnBook(loanId));
});

historyList.addEventListener("change", e => {
  const select = e.target.closest("select.rate");
  if (!select || select.disabled) return;
  const loanId = Number(select.closest("li").dataset.loanId);
  act(() => library.rateLoan(loanId, select.value));
});

renderAuth();
refresh();
