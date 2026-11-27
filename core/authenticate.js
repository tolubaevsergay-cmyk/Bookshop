module.exports = async function (request, reply) {
    try {
        await request.jwtVerify();
    } catch (err) {
        return reply.redirect('/admin/login');
    }
};