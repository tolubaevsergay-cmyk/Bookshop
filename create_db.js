// init_db.js

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'eshop.db');
const db = new Database(dbPath);

// Включаем поддержку внешних ключей
db.pragma('foreign_keys = ON');

// Начинаем транзакцию
const createTables = db.transaction(() => {
    // Удаляем таблицы, если они существуют (в правильном порядке, учитывая внешние ключи)
    db.exec(`
        DROP TABLE IF EXISTS ordered_items;
        DROP TABLE IF EXISTS orders;
        DROP TABLE IF EXISTS catalog;
        DROP TABLE IF EXISTS admins;
    `);

    // 1. Создаём таблицу catalog
    db.exec(`
        CREATE TABLE catalog (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title VARCHAR(255),
            author VARCHAR(255),
            price INTEGER,
            pubyear INTEGER
        );
    `);

    // 2. Создаём таблицу orders
    db.exec(`
        CREATE TABLE orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id VARCHAR(50) UNIQUE,
            customer VARCHAR(50),
            email VARCHAR(50),
            phone VARCHAR(50),
            address VARCHAR(255),
            created DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 3. Создаём таблицу ordered_items
    db.exec(`
        CREATE TABLE ordered_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id VARCHAR(50),
            item_id INTEGER,
            quantity INTEGER,
            FOREIGN KEY (order_id) REFERENCES orders(order_id) 
                ON DELETE NO ACTION ON UPDATE CASCADE,
            FOREIGN KEY (item_id) REFERENCES catalog(id) 
                ON DELETE NO ACTION ON UPDATE CASCADE
        );
    `);

    // 4. Создаём таблицу admins
    db.exec(`
        CREATE TABLE admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            login VARCHAR(255),
            password VARCHAR(255),
            email VARCHAR(50),
            created DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);
});

// Выполняем транзакцию
try {
    createTables();
    console.log('Таблицы пересозданы');
} catch (err) {
    console.error('Ошибка создания таблиц:', err.message);
} finally {
    db.close();
}
// При каждом запуске скрипта таблицы удаляются (если есть) и создаются заново с чистой структурой. Порядок удаления важен: сначала `ordered_items` (дочерняя), потом `orders` и `catalog` (родительские).