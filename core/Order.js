class Order {
    constructor(data = {}) {
        this.id = data.id || null;
        this.order_id = data.order_id || null;
        this.customer = data.customer || '';
        this.email = data.email || '';
        this.phone = data.phone || '';
        this.address = data.address || '';
        this.created = data.created || null;
        this.items = data.items || [];
        this.total = data.total || 0;
    }
}

module.exports = Order;