import { getDb } from '../db/database.js';

export const orderDao = {
  findCatalog() {
    return getDb()
      .prepare('SELECT * FROM campus_items WHERE is_available = 1 ORDER BY category ASC, name ASC')
      .all();
  },

  findItemById(itemId) {
    return getDb().prepare('SELECT * FROM campus_items WHERE item_id = ?').get(Number(itemId));
  },

  decrementStock(itemId, quantity) {
    getDb()
      .prepare('UPDATE campus_items SET stock = MAX(0, stock - ?) WHERE item_id = ?')
      .run(Number(quantity), Number(itemId));
  },

  findOrders(studentId = null) {
    if (studentId) {
      return getDb()
        .prepare(`
          SELECT o.*, ci.name AS item_name, ci.category AS item_category, ci.price AS unit_price,
                 s.first_name || ' ' || s.last_name AS student_name, s.roll_number
          FROM orders o
          JOIN campus_items ci ON o.item_id = ci.item_id
          JOIN students s ON o.student_id = s.student_id
          WHERE o.student_id = ?
          ORDER BY o.order_id DESC
        `)
        .all(Number(studentId));
    }
    return getDb()
      .prepare(`
        SELECT o.*, ci.name AS item_name, ci.category AS item_category, ci.price AS unit_price,
               s.first_name || ' ' || s.last_name AS student_name, s.roll_number
        FROM orders o
        JOIN campus_items ci ON o.item_id = ci.item_id
        JOIN students s ON o.student_id = s.student_id
        ORDER BY o.order_id DESC
      `)
      .all();
  },

  findOrderById(orderId) {
    return getDb()
      .prepare(`
        SELECT o.*, ci.name AS item_name, ci.category AS item_category, ci.price AS unit_price,
               s.first_name || ' ' || s.last_name AS student_name, s.roll_number, s.user_id
        FROM orders o
        JOIN campus_items ci ON o.item_id = ci.item_id
        JOIN students s ON o.student_id = s.student_id
        WHERE o.order_id = ?
      `)
      .get(Number(orderId));
  },

  createOrder({ studentId, itemId, quantity, totalAmount, paymentMethod, paymentStatus, paymentRef, notes }) {
    const res = getDb()
      .prepare(`
        INSERT INTO orders (student_id, item_id, quantity, total_amount, payment_method, payment_status, payment_ref, order_status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Placed', ?)
      `)
      .run(
        Number(studentId),
        Number(itemId),
        Number(quantity),
        Number(totalAmount),
        paymentMethod || 'UPI',
        paymentStatus || 'Paid',
        paymentRef || `TXN-SC-ORD${Date.now().toString().slice(-5)}`,
        notes || ''
      );
    return this.findOrderById(Number(res.lastInsertRowid));
  },

  updateOrderStatus(orderId, orderStatus) {
    getDb()
      .prepare('UPDATE orders SET order_status = ? WHERE order_id = ?')
      .run(orderStatus, Number(orderId));
    return this.findOrderById(Number(orderId));
  }
};
