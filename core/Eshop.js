const path = require('path');
const bcrypt = require('bcrypt');

class Eshop {
    static #db = null;

    static init(DB_CONFIG) {
        const db = require(path.join(global.DB_PATH, 'db.js'));
        Eshop.#db = db.init(path.join(global.DB_PATH, DB_CONFIG.NAME + '.db'));
    }

    static addItemToCatalog(book) {
        const title = Cleaner.str(book.title);
        const author = Cleaner.str(book.author);
        const price = Cleaner.uint(book.price);
        const pubyear = Cleaner.uint(book.pubyear);
        return Eshop.#db.prepare(
            'INSERT INTO catalog (title, author, price, pubyear) VALUES (?,?,?,?)'
        ).run(title, author, price, pubyear);
    }

    static getItemsFromCatalog() {
        const rows = Eshop.#db.prepare(
            'SELECT id, title, author, price, pubyear FROM catalog ORDER BY id'
        ).all();
        return rows.map((row) => new Book(row));
    }

    static addItemToBasket(id) {
        id = Cleaner.uint(id);
        if (!id) return false;
        Basket.add(id);
        return true;
    }

    static getItemsFromBasket() {
        const basket = Basket.get();
        const ids = Object.keys(basket).map((x) => parseInt(x, 10));
        if (ids.length === 0) return [];
        const placeholders = ids.map(() => '?').join(',');
        const rows = Eshop.#db.prepare(
            `SELECT id, title, author, price, pubyear FROM catalog WHERE id IN (${placeholders})`
        ).all(ids);
        return rows.map((item) => {
            item.quantity = basket[String(item.id)] || 0;
            return item;
        });
    }

    static removeItemFromBasket(id) {
        id = Cleaner.uint(id);
        if (!id) return false;
        Basket.remove(id);
        return true;
    }

    static saveOrder(orderData) {
        const order_id = Basket.getOrderId();
        Eshop.#db.prepare(
            'INSERT INTO orders (order_id, customer, email, phone, address) VALUES (?,?,?,?,?)'
        ).run(order_id, orderData.customer, orderData.email, orderData.phone, orderData.address);

        const basket = Basket.get();
        const insItem = Eshop.#db.prepare(
            'INSERT INTO ordered_items (order_id, item_id, quantity) VALUES (?,?,?)'
        );
        for (const [item_id, quantity] of Object.entries(basket)) {
            insItem.run(order_id, parseInt(item_id, 10), quantity);
        }
        Basket.clear();
        return order_id;
    }

    static getOrders() {
        const ordersData = Eshop.#db.prepare(
            'SELECT id, order_id, customer, email, phone, address, unixepoch(created) AS created FROM orders ORDER BY created DESC'
        ).all();
        const orders = [];
        for (const od of ordersData) {
            const items = Eshop.#db.prepare(`
                SELECT oi.id, oi.order_id, oi.item_id, oi.quantity,
                       c.title, c.author, c.price
                FROM ordered_items oi
                JOIN catalog c ON oi.item_id = c.id
                WHERE oi.order_id = ?
            `).all(od.order_id);
            const order = new Order(od);
            order.items = items.map((it) => new Book(it));
            order.total = items.reduce((s, it) => s + it.price * it.quantity, 0);
            orders.push(order);
        }
        return orders;
    }

    static #getUserRow(identifier) {
        return Eshop.#db.prepare(
            'SELECT id, login, password, email, created FROM admins WHERE login = ? OR email = ?'
        ).get(identifier, identifier);
    }

    static async userAdd(userData) {
        const password = userData.password
            ? await Eshop.createHash(userData.password)
            : '';
        const info = Eshop.#db.prepare(
            'INSERT INTO admins (login, password, email) VALUES (?,?,?)'
        ).run(userData.login, password, userData.email);
        return Eshop.#getUserRow(userData.login) || { id: info.lastInsertRowid };
    }

    static async userCheck(identifier) {
        return !!Eshop.#getUserRow(identifier);
    }

    static async userGet(identifier) {
        return Eshop.#getUserRow(identifier) || null;
    }

    static async createHash(password) {
        return bcrypt.hash(password, 10);
    }

    static isAdmin(request) {
        if (!request.user) return false;
        return request.user.role === 'admin';
    }

    static async logIn(identifier, password) {
        const user = Eshop.#getUserRow(identifier);
        if (!user) throw new Error('Неверный логин или пароль');
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) throw new Error('Неверный логин или пароль');
        return {
            userId: user.id,
            login: user.login,
            email: user.email,
            role: 'admin'
        };
    }

    static async logOut() {
        return { success: true, message: 'Выход выполнен' };
    }
}

module.exports = Eshop;