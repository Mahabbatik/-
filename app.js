// Часть 6.1

$(function () {
  const state = {
    user: null,
    sortKey: null,
    sortAsc: true,
  };

  renderCatalog(books);
  renderMyBooks();
  $("#year").text(new Date().getFullYear());

  $("header").on("click", "#login-btn", function () {
    if (state.user) {
      state.user = null;
      $("#auth").html('Гость. <button id="login-btn" type="button">Войти</button>');
      $("#login").slideDown(200);
      renderMyBooks();
    } else {
      $("#login").slideToggle(200);
    }
  });

  $("#login-form").on("submit", function (e) {
    e.preventDefault();
    const login = $(this).find('[name="login"]').val().trim();
    const password = $(this).find('[name="password"]').val();
    const user = users.find(u => u.login === login && u.password === password);
    if (!user) {
      $("#login-error").text("Неверный логин или пароль");
      return;
    }
    state.user = user;
    $("#login-error").empty();
    $("#login").slideUp(200);
    $("#auth").html(`${user.name}. <button id="login-btn" type="button">Выйти</button>`);
    renderMyBooks();
  });

  $("#search-form").on("submit", function (e) {
    e.preventDefault();
    const q = $(this).find('[name="q"]').val().trim().toLowerCase();
    const genre = $(this).find('[name="genre"]').val();
    const filtered = books.filter(b =>
      (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) &&
      (!genre || b.genre === genre)
    );
    renderCatalog(filtered);
  });

  $("#books thead").on("click", "th[data-sort]", function () {
    const key = $(this).data("sort");
    state.sortAsc = state.sortKey === key ? !state.sortAsc : true;
    state.sortKey = key;
    renderCatalog(getVisibleBooks());
  });

  $("#books tbody").on("click", "button.take", function () {
    const $row = $(this).closest("tr");
    const bookId = $row.data("id");
    const book = books.find(b => b.id === bookId);
    if (!state.user) {
      $("#login").slideDown(200);
      return;
    }
    book.available = false;
    loans.push({
      id: loans.length + 1,
      userId: state.user.id,
      bookId,
      takenAt: new Date().toISOString().slice(0, 10),
      returnedAt: null,
      rating: null,
    });
    renderCatalog(getVisibleBooks());
    renderMyBooks();
  });

  $("#add-form").on("submit", function (e) {
    e.preventDefault();
    const title = $(this).find('[name="title"]').val().trim();
    const author = $(this).find('[name="author"]').val().trim();
    const year = Number($(this).find('[name="year"]').val());
    const genre = $(this).find('[name="genre"]').val();
    if (!title || !author || !genre || year < 1450 || year > 2026) {
      $("#add-error").text("Проверьте поля: все обязательны, год от 1450 до 2026");
      return;
    }
    books.push({
      id: books.length + 1,
      title,
      author,
      year,
      genre,
      available: $(this).find('[name="available"]').prop("checked"),
      rating: 0,
    });
    $("#add-error").empty();
    this.reset();
    renderCatalog(getVisibleBooks());
  });

  $("#my-list").on("click", "li", function () {
    const bookId = $(this).data("book-id");
    const loan = loans.find(l => l.bookId === bookId && l.returnedAt === null);
    if (loan) loan.returnedAt = new Date().toISOString().slice(0, 10);
    const book = books.find(b => b.id === bookId);
    if (book) book.available = true;
    $(this).fadeOut(300, function () {
      renderCatalog(getVisibleBooks());
      renderMyBooks();
    });
  });

  // Часть 6.2

  function getVisibleBooks() {
    const q = $('#search-form [name="q"]').val().trim().toLowerCase();
    const genre = $('#search-form [name="genre"]').val();
    let list = books.filter(b =>
      (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) &&
      (!genre || b.genre === genre)
    );
    if (state.sortKey) {
      list = [...list].sort((a, b) => {
        const va = a[state.sortKey];
        const vb = b[state.sortKey];
        const cmp = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), "ru");
        return state.sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }

  function renderCatalog(list) {
    const $tbody = $("#books tbody").empty();
    list.forEach(book => {
      const $tr = $("<tr>", {
        class: "book" + (book.available ? "" : " unavailable"),
        "data-id": book.id,
        "data-genre": book.genre,
        "data-available": book.available,
      });
      $tr.append($("<td>", { class: "title", text: book.title }));
      $tr.append($("<td>", { class: "author", text: book.author }));
      $tr.append($("<td>", { class: "year", text: book.year }));
      $tr.append($("<td>", { class: "genre", text: book.genre }));
      $tr.append($("<td>", { class: "rating", text: book.rating.toFixed(1) }));
      const $btn = $("<button>", {
        class: "take",
        type: "button",
        text: book.available ? "Взять" : "Выдана",
        disabled: !book.available,
      });
      $tr.append($("<td>").append($btn));
      $tbody.append($tr);
    });
  }

  function renderMyBooks() {
    const $list = $("#my-list").empty();
    if (!state.user) {
      $list.append($("<li>", { text: "Войдите, чтобы увидеть свои книги" }));
      return;
    }
    const active = loans.filter(l => l.userId === state.user.id && l.returnedAt === null);
    if (!active.length) {
      $list.append($("<li>", { text: "Нет книг на руках" }));
      return;
    }
    active.forEach(loan => {
      const book = books.find(b => b.id === loan.bookId);
      const due = new Date(loan.takenAt);
      due.setDate(due.getDate() + 14);
      const $li = $("<li>", { "data-book-id": book.id, text: book.title + " " });
      $li.append($("<span>", {
        class: "due",
        text: "вернуть до " + due.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }),
      }));
      $list.append($li);
    });
  }
});
