class Library {
  constructor({ books = [], users = [], loans = [] }) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = null;
  }

  find({ query = "", genre = "", sortKey = null, sortDir = 1 }) {
    const q = query.trim().toLowerCase();
    let list = this.books.filter(b =>
      (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) &&
      (!genre || b.genre === genre)
    );
    if (sortKey) {
      list = [...list].sort((a, b) => {
        if (a[sortKey] < b[sortKey]) return -sortDir;
        if (a[sortKey] > b[sortKey]) return sortDir;
        return 0;
      });
    }
    return list;
  }

  getActiveLoans(userId) {
    return this.loans.filter(l => l.userId === userId && l.returnedAt === null);
  }

  getHistory(userId) {
    return this.loans.filter(l => l.userId === userId && l.returnedAt !== null);
  }

  login(login, password) {
    const user = this.users.find(u => u.login === login && u.password === password);
    if (!user) throw new Error("Неверный логин или пароль");
    this.currentUser = user;
    return user;
  }

  logout() {
    this.currentUser = null;
  }

  takeBook(bookId) {
    if (!this.currentUser) throw new Error("Сначала выполните вход");
    const book = this.books.find(b => b.id === bookId);
    if (!book) throw new Error("Книга не найдена");
    if (!book.available) throw new Error("Книга уже выдана");
    const already = this.loans.find(l => l.userId === this.currentUser.id && l.bookId === bookId && l.returnedAt === null);
    if (already) throw new Error("Эта книга уже у вас на руках");
    book.available = false;
    const id = this.loans.length ? Math.max(...this.loans.map(l => l.id)) + 1 : 1;
    const loan = { id, userId: this.currentUser.id, bookId, takenAt: new Date().toISOString().slice(0, 10), returnedAt: null, rating: null };
    this.loans.push(loan);
    return loan;
  }

  returnBook(loanId) {
    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Запись о выдаче не найдена");
    if (loan.returnedAt !== null) throw new Error("Книга уже возвращена");
    loan.returnedAt = new Date().toISOString().slice(0, 10);
    const book = this.books.find(b => b.id === loan.bookId);
    if (book) book.available = true;
    return loan;
  }

  rateLoan(loanId, rating) {
    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Запись о выдаче не найдена");
    rating = Number(rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("Оценка — целое число от 1 до 5");
    loan.rating = rating;
    const rated = this.loans.filter(l => l.bookId === loan.bookId && l.rating !== null);
    const book = this.books.find(b => b.id === loan.bookId);
    if (book) book.rating = Math.round(rated.reduce((s, l) => s + l.rating, 0) / rated.length * 10) / 10;
    return loan;
  }

  addBook(data) {
    const title = (data.title || "").trim();
    const author = (data.author || "").trim();
    const year = Number(data.year);
    const genres = ["Роман", "Фантастика", "Повесть"];
    if (title.length < 2) throw new Error("Название — от 2 символов");
    if (!author) throw new Error("Автор не указан");
    if (!Number.isInteger(year) || year < 1450 || year > 2026) throw new Error("Год — целое число от 1450 до 2026");
    if (!genres.includes(data.genre)) throw new Error("Жанр должен быть из списка");
    const id = this.books.length ? Math.max(...this.books.map(b => b.id)) + 1 : 1;
    const book = {
      id, title, author, year,
      genre: data.genre,
      available: data.available === undefined ? true : Boolean(data.available),
      rating: null
    };
    this.books.push(book);
    return book;
  }
}
