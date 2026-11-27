require('dotenv').config();
const fastify = require('fastify')();

require('./core/init')(fastify);
require('./core/router')(fastify);

const start = async () => {
    try {
        await fastify.listen({ port: process.env.PORT || 3000 });
        console.log(`Сервер запущен на http://localhost:${process.env.PORT || 3000}`);
    } catch (err) {
        console.error('Ошибка запуска сервера:', err);
        process.exit(1);
    }
};
start();