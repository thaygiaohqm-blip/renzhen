window.GT = { books: [], add: function (b) { this.books.push(b); this.books.sort(function (a, c) { return a.o - c.o; }); } };
