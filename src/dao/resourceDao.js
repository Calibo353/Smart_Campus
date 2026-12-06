import { getDb } from '../db/database.js';

export const resourceDao = {
  findAll() {
    return getDb()
      .prepare(`
        SELECT r.*, u.name AS uploader_name
        FROM resources r
        LEFT JOIN users u ON r.uploaded_by = u.user_id
        ORDER BY r.is_bookable DESC, r.upload_date DESC
      `)
      .all();
  },

  findById(resourceId) {
    return getDb().prepare('SELECT * FROM resources WHERE resource_id = ?').get(resourceId);
  },

  create({ title, category, department, filePath, description, uploadedBy, isBookable, bookingFee }) {
    const res = getDb()
      .prepare(
        `INSERT INTO resources (title, category, department, file_path, description, uploaded_by, is_bookable, booking_fee)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        category,
        department,
        filePath || '',
        description || '',
        uploadedBy || null,
        isBookable ? 1 : 0,
        Number(bookingFee || 0)
      );
    return this.findById(Number(res.lastInsertRowid));
  },

  findBookings(studentId = null) {
    if (studentId) {
      return getDb()
        .prepare(`
          SELECT b.*, r.title AS resource_title, r.category, r.file_path AS location,
                 s.first_name || ' ' || s.last_name AS student_name, s.roll_number
          FROM bookings b
          JOIN resources r ON b.resource_id = r.resource_id
          JOIN students s ON b.student_id = s.student_id
          WHERE b.student_id = ?
          ORDER BY b.booking_date DESC, b.booking_id DESC
        `)
        .all(studentId);
    }
    return getDb()
      .prepare(`
        SELECT b.*, r.title AS resource_title, r.category, r.file_path AS location,
               s.first_name || ' ' || s.last_name AS student_name, s.roll_number
        FROM bookings b
        JOIN resources r ON b.resource_id = r.resource_id
        JOIN students s ON b.student_id = s.student_id
        ORDER BY b.booking_date DESC, b.booking_id DESC
      `)
      .all();
  },

  createBooking({ studentId, resourceId, bookingDate, timeSlot, feeAmount, paymentStatus, paymentRef }) {
    const res = getDb()
      .prepare(
        `INSERT INTO bookings (student_id, resource_id, booking_date, time_slot, status, fee_amount, payment_status, payment_ref)
         VALUES (?, ?, ?, ?, 'Confirmed', ?, ?, ?)`
      )
      .run(
        Number(studentId),
        Number(resourceId),
        bookingDate,
        timeSlot,
        Number(feeAmount || 0),
        paymentStatus || 'Paid',
        paymentRef || `TXN-SC-${Date.now().toString().slice(-5)}`
      );
    return getDb().prepare('SELECT * FROM bookings WHERE booking_id = ?').get(Number(res.lastInsertRowid));
  }
};
