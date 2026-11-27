class User {
    constructor(data = {}) {
        this.id = data.id || null;
        this.login = data.login || '';
        this.password = data.password || '';
        this.email = data.email || '';
        this.created = data.created || '';
    }
}

module.exports = User;