class Basket {
    static #basket = {};
    static #count = 0;
    static #orderId = null;
    static #NAME = 'basket';
    static #request = null;
    static #reply = null;

    static size() {
        return Basket.#count;
    }

    static getOrderId() {
        return Basket.#orderId;
    }

    static get() {
        return Basket.#basket;
    }
    
    static init(request, reply) {
        Basket.#request = request;
        Basket.#reply = reply;
        
        const cookie = request.cookies ? request.cookies[Basket.#NAME] : null;
        
        if (cookie) {
            Basket.#read(cookie);
        } else {
            Basket.#create();
        }
    }

    static #create() {
        Basket.#orderId = require('crypto').randomBytes(8).toString('hex');
        Basket.#save();
    }

    static #save() {
        // Добавляем order_id в корзину
        Basket.#basket['order-id'] = Basket.#orderId;
        
        // Сериализуем и кодируем в base64
        const json = JSON.stringify(Basket.#basket);
        const encoded = Buffer.from(json).toString('base64');
        
        // Отправляем куку
        Basket.#reply.setCookie(Basket.#NAME, encoded, {
            path: '/',
            httpOnly: true,
            maxAge: 60 * 60 * 24 * 7
        });
    }

    static #read(encoded) {
        const json = Buffer.from(encoded, 'base64').toString('utf8');
        Basket.#basket = JSON.parse(json);
        
        Basket.#orderId = Basket.#basket['order-id'];
        delete Basket.#basket['order-id'];
        Basket.#count = Object.keys(Basket.#basket).length;
    }

    static add(id, quantity = 1) {
        Basket.#basket[id] = quantity;
        Basket.#save();
    }

    static remove(id) {
        if (Basket.#basket[id]) {
            delete Basket.#basket[id];
            Basket.#save();
        }
    }

    static clear() {
        Basket.#basket = {};
        Basket.#count = 0;
        Basket.#orderId = null;
        Basket.#reply.clearCookie(Basket.#NAME, { path: '/' });
    }

    static quantity(id) {
        return Basket.#basket[id];
    }
}

module.exports = Basket;