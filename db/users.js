const users = [];

module.exports = {
    users,

    findByIdentifier(identifier) {
        return users.find(
            (u) => u.login === identifier || u.email === identifier
        ) || null;
    },

    findByLogin(login) {
        return users.find((u) => u.login === login) || null;
    },

    findByEmail(email) {
        return users.find((u) => u.email === email) || null;
    },

    create(userData) {
        const newUser = {
            id: users.length + 1,
            login: userData.login,
            password: userData.password,
            email: userData.email,
            role: userData.role || 'user',
            created: new Date().toISOString()
        };
        users.push(newUser);
        return newUser;
    }
};