class Book {
    constructor(data = {}) {
        this.id = data.id || null;
        this.title = data.title || '';
        this.author = data.author || '';
        this.price = data.price || 0;
        this.pubyear = data.pubyear || 0;
        this.quantity = data.quantity || 0;
    }
}

module.exports = Book;