// core/router.js
const authenticate = require('./authenticate');
const msgs = require('./messages');

module.exports = function (fastify) {
    fastify.get('/', (request, reply) => reply.redirect('/catalog'));

    fastify.get('/catalog', (request, reply) => {
        try {
            const books = Eshop.getItemsFromCatalog();
            reply.view('catalog', {
                books,
                message: books.length === 0 ? msgs.CATALOG_SHOW_EMPTY : '',
                basketCount: Basket.size()
            });
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('catalog', { books: [], message: msgs.CATALOG_SHOW_ERROR, basketCount: 0 });
        }
    });

    fastify.get('/basket', (request, reply) => {
        try {
            const items = Eshop.getItemsFromBasket();
            const total = items.reduce((s, it) => s + it.price * it.quantity, 0);
            reply.view('basket', {
                items,
                message: items.length === 0 ? msgs.BASKET_SHOW_EMPTY : '',
                total
            });
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('basket', { items: [], message: msgs.BASKET_SHOW_ERROR, total: 0 });
        }
    });

    fastify.get('/admin', { preHandler: [authenticate] }, (request, reply) => {
        reply.view('admin');
    });

    fastify.get('/admin/add_item_to_catalog', { preHandler: [authenticate] }, (request, reply) => {
        reply.view('add_item_to_catalog');
    });

    fastify.post('/admin/save_item_to_catalog', { preHandler: [authenticate] }, (request, reply) => {
        try {
            Eshop.addItemToCatalog(new Book(request.body));
            reply.header('Refresh', '3; url=/admin/add_item_to_catalog');
            reply.send(msgs.CATALOG_ITEM_ADD_OK);
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.CATALOG_ITEM_ADD_ERROR);
        }
    });

    fastify.get('/add_item_to_basket', (request, reply) => {
        try {
            if (Eshop.addItemToBasket(request.query.id)) {
                reply.header('Refresh', '3; url=/catalog');
                reply.send(msgs.BASKET_ITEM_ADD_OK);
            } else {
                reply.status(400).send(msgs.BASKET_ITEM_ADD_ERROR);
            }
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.BASKET_ITEM_ADD_ERROR);
        }
    });

    fastify.get('/remove_item_from_basket', (request, reply) => {
        try {
            if (Eshop.removeItemFromBasket(request.query.id)) {
                reply.header('Refresh', '3; url=/basket');
                reply.send(msgs.BASKET_ITEM_REMOVED_OK);
            } else {
                reply.status(400).send(msgs.BASKET_ITEM_REMOVED_ERROR);
            }
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.BASKET_ITEM_REMOVED_ERROR);
        }
    });

    fastify.get('/create_order', (request, reply) => {
        try {
            if (Basket.size() === 0) {
                reply.header('Refresh', '3; url=/catalog');
                return reply.send('Корзина пуста! Через 3 секунды вы будете перенаправлены в каталог.');
            }
            reply.view('create_order');
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.ORDER_SAVED_ERROR);
        }
    });

    fastify.post('/save_order', (request, reply) => {
        try {
            const orderData = {
                customer: Cleaner.str(request.body.customer),
                email: Cleaner.str(request.body.email),
                phone: Cleaner.str(request.body.phone),
                address: Cleaner.str(request.body.address)
            };
            if (!orderData.customer || !orderData.email || !orderData.phone || !orderData.address) {
                return reply.status(400).send('Все поля обязательны для заполнения');
            }
            Eshop.saveOrder(orderData);
            reply.header('Refresh', '3; url=/catalog');
            reply.send(msgs.ORDER_SAVED_OK);
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.ORDER_SAVED_ERROR);
        }
    });

    fastify.get('/admin/orders', { preHandler: [authenticate] }, (request, reply) => {
        try {
            reply.view('orders', { orders: Eshop.getOrders() });
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('orders', { orders: [] });
        }
    });

    fastify.get('/admin/create_user', { preHandler: [authenticate] }, (request, reply) => {
        reply.view('create_user');
    });

    fastify.post('/admin/save_user', async (request, reply) => {
        const { login, password, email } = request.body;
        if (await Eshop.userCheck(login) || await Eshop.userCheck(email)) {
            return reply.code(400).send({ error: 'Пользователь уже существует' });
        }
        const newUser = await Eshop.userAdd({ login, password, email });
        return reply.code(201).send({
            message: 'Администратор создан',
            user: {
                id: newUser.id,
                login: newUser.login,
                email: newUser.email,
                created: newUser.created
            }
        });
    });

    fastify.get('/admin/login', (request, reply) => {
    return reply.view('login');
    });

    fastify.post('/admin/login', async (request, reply) => {
    const { login, password } = request.body;

    try {
        const payload = await Eshop.logIn(login, password);
        const token = fastify.jwt.sign(payload, { expiresIn: '1h' });

        reply.setCookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 3600
        });

        const wantsJson = (request.headers.accept || '').includes('application/json');
        if (wantsJson) {
            return reply.send({
                message: 'Вход выполнен',
                access_token: token,
                user: payload
            });
        }
        return reply.redirect('/catalog');
    } catch (err) {
        return reply.view('login', { error: err.message });
    }
    });

    fastify.get('/admin/logout', async (request, reply) => {
        await Eshop.logOut();
        reply.clearCookie('token', { path: '/' });
        return reply.redirect('/admin/login');
    });

    fastify.post('/admin/logout', async (request, reply) => {
        await Eshop.logOut();
        reply.clearCookie('token', { path: '/' });
        return reply.send({ message: 'Выход выполнен' });
    });

    fastify.setNotFoundHandler((request, reply) => {
        reply.status(404).send('404 - Страница не найдена');
    });

    fastify.get('/admin/register', (request, reply) => {
    reply.view('register');
    });

    fastify.post('/admin/register', async (request, reply) => {
        const { login, password, email } = request.body;

        if (await Eshop.userCheck(login) || await Eshop.userCheck(email)) {
            return reply.view('register', { error: 'Пользователь с таким логином или email уже существует' });
        }

        try {
            await Eshop.userAdd({ login, password, email, role: 'user' });
            return reply.redirect('/admin/login');
        } catch (err) {
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            return reply.view('register', { error: 'Ошибка регистрации' });
        }
    });
};