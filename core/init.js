const path = require('path');
const fs = require('fs');

const ERROR_MSG = 'Срочно обратитесь к администратору! admin@email.info';

const CORE_DIR = path.join(__dirname, '..', 'core');
const VIEWS_DIR = path.join(__dirname, '..', 'views');
const ADMIN_DIR = path.join(CORE_DIR, 'admin');
const ERROR_LOG = path.join(ADMIN_DIR, 'error.log');

const STATIC_PATHS = ['/styles', '/images', '/css', '/.well-known'];

const PUBLIC_PATHS = [
    '/admin/login',
    '/admin/register',
    '/admin/save_user',
    ...STATIC_PATHS
];

module.paths.push(CORE_DIR, VIEWS_DIR, ADMIN_DIR);

global.errors_log = function (msg, file, line) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${msg} в файле ${file} на строке ${line}\n`;

    const logDir = path.dirname(ERROR_LOG);
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
    }

    fs.appendFileSync(ERROR_LOG, logMessage, 'utf8');
    console.error(ERROR_MSG);
};

process.on('uncaughtException', (err) => {
    console.log(err);
    errors_log(err.message, err.fileName || 'unknown', err.lineNumber || 'unknown');
    console.error(ERROR_MSG);
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    errors_log(String(reason), 'unhandledRejection', '');
    console.error(ERROR_MSG);
});

global.DB_PATH = path.join(__dirname, '..', 'db');

global.Cleaner = require(path.join(CORE_DIR, 'Cleaner'));
global.Book    = require(path.join(CORE_DIR, 'Book'));
global.Basket  = require(path.join(CORE_DIR, 'Basket'));
global.Order   = require(path.join(CORE_DIR, 'Order'));
global.User    = require(path.join(CORE_DIR, 'User'));
global.Eshop   = require(path.join(CORE_DIR, 'Eshop'));

module.exports = function (fastify) {
    fastify.register(require('@fastify/cookie'));

    fastify.register(require('@fastify/formbody'));

    fastify.register(require('@fastify/jwt'), {
        secret: process.env.JWT_SECRET,
        cookie: {
            cookieName: 'token',
            signed: false
        }
    });

    fastify.register(require('@fastify/static'), {
        root: path.join(__dirname, '..', 'assets'),
        prefix: '/',
        decorateReply: false
    });

    const EJS = require('ejs');
    fastify.register(require('@fastify/view'), {
        engine: { ejs: EJS },
        root: VIEWS_DIR,
        viewExt: 'ejs',
        layout: 'main.ejs'
    });

    fastify.addHook('preHandler', async (request, reply) => {
        const url = request.url.split('?')[0];

        const isPublic = PUBLIC_PATHS.some(
            (p) => url === p || url.startsWith(p + '/')
        );

        if (!isPublic) {
            try {
                await request.jwtVerify();
            } catch (err) {
                return reply.redirect('/admin/login');
            }
        }

        const isStatic = STATIC_PATHS.some((sp) => url.startsWith(sp));
        if (!isStatic) {
            Basket.init(request, reply);
        }
    });

    const DB_CONFIG = {
        HOST: '',
        USER: '',
        PASS: '',
        NAME: 'eshop'
    };
    Eshop.init(DB_CONFIG);

    console.log('Система инициализирована');
};
