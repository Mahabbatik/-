
"use strict";

class Library {
  constructor() {
    this.books = [];
    this.users = [];
    this.loans = [];
    this.currentUserId = null; 
  }

  // 5.3
  async load() {
    const saved = localStorage.getItem("library");
    if (saved) {
      const data = JSON.parse(saved);
      this.books = data.books || [];
      this.users = data.users || [];
      this.loans = data.loans || [];
      this.currentUserId = data.currentUserId ?? null;
      return;
    }

    const res = await fetch("seed.json");
    if (!res.ok) {
      throw new Error("Ошибка HTTP: " + res.status);
    }
    const data = await res.json();
    this.books = data.books || [];
    this.users = data.users || [];
    this.loans = data.loans || [];
    this.currentUserId = null;
  }

  // 5.4
  save() {
    localStorage.setItem("library", JSON.stringify({
      books: this.books,
      users: this.users,
      loans: this.loans,
      currentUserId: this.currentUserId
    }));
  }

  get currentUser() {
    return this.users.find(u => u.id === this.currentUserId) || null;
  }

  _nextId(items) {
    return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  }

  _today() {
    return new Date().toISOString().slice(0, 10);
  }

  login(login, password) {
    const user = this.users.find(u => u.login === login && u.password === password);
    if (!user) throw new Error("Неверный логин или пароль");
    this.currentUserId = user.id;
    this.save();
    return user;
  }

  logout() {
    this.currentUserId = null;
    this.save();
  }

  addBook({ title, author, year, genre, available = true }) {
    const book = {
      id: this._nextId(this.books),
      title,
      author,
      year: Number(year),
      genre,
      available: Boolean(available),
      rating: 0
    };
    this.books.push(book);
    this.save();
    return book;
  }

  takeBook(bookId) {
    if (!this.currentUser) throw new Error("Сначала войдите в систему");
    const book = this.books.find(b => b.id === bookId);
    if (!book) throw new Error("Книга не найдена");
    if (!book.available) throw new Error("Книга уже выдана");
    book.available = false;
    const loan = {
      id: this._nextId(this.loans),
      userId: this.currentUserId,
      bookId: book.id,
      takenAt: this._today(),
      returnedAt: null,
      rating: null
    };
    this.loans.push(loan);
    this.save();
    return loan;
  }

  returnBook(bookId) {
    const loan = this.loans.find(l =>
      l.bookId === bookId && l.userId === this.currentUserId && l.returnedAt === null
    );
    if (!loan) throw new Error("У вас нет этой книги");
    loan.returnedAt = this._today();
    const book = this.books.find(b => b.id === bookId);
    if (book) book.available = true;
    this.save();
    return loan;
  }

  rateLoan(loanId, rating) {
    const loan = this.loans.find(l => l.id === loanId && l.userId === this.currentUserId);
    if (!loan) throw new Error("Выдача не найдена");
    rating = Number(rating);
    if (!(rating >= 1 && rating <= 5)) throw new Error("Оценка должна быть от 1 до 5");
    loan.rating = rating;
    const rated = this.loans.filter(l => l.bookId === loan.bookId && l.rating !== null);
    const book = this.books.find(b => b.id === loan.bookId);
    if (book && rated.length) {
      book.rating = Math.round(rated.reduce((s, l) => s + l.rating, 0) / rated.length * 10) / 10;
    }
    this.save();
    return loan;
  }

  myLoans() {
    return this.loans
      .filter(l => l.userId === this.currentUserId && l.returnedAt === null)
      .map(l => ({ ...l, book: this.books.find(b => b.id === l.bookId) }));
  }

  myHistory() {
    return this.loans
      .filter(l => l.userId === this.currentUserId && l.returnedAt !== null)
      .map(l => ({ ...l, book: this.books.find(b => b.id === l.bookId) }));
  }

  search(query = "", genre = "") {
    const q = query.trim().toLowerCase();
    return this.books.filter(b =>
      (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) &&
      (!genre || b.genre === genre)
    );
  }
}
