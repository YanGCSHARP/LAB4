const { pool } = require('../config/database');

class EmailLog {
  // Записать лог отправки email
  static async create(logData) {
    const { task_id, recipient, subject, status, protocol } = logData;
    const result = await pool.query(
      `INSERT INTO email_logs (task_id, recipient, subject, status, protocol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [task_id, recipient, subject, status || 'sent', protocol || 'SMTP']
    );
    return result.rows[0];
  }

  // Получить все логи
  static async getAll() {
    const result = await pool.query(
      `SELECT el.*, t.title as task_title 
       FROM email_logs el
       LEFT JOIN tasks t ON el.task_id = t.id
       ORDER BY el.sent_at DESC`
    );
    return result.rows;
  }

  // Получить логи по задаче
  static async getByTaskId(taskId) {
    const result = await pool.query(
      'SELECT * FROM email_logs WHERE task_id = $1 ORDER BY sent_at DESC',
      [taskId]
    );
    return result.rows;
  }
}

module.exports = EmailLog;
