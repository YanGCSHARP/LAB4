const { pool } = require('../config/database');

class Task {
  // Получить все задачи
  static async getAll() {
    const result = await pool.query(
      'SELECT * FROM tasks ORDER BY created_at DESC'
    );
    return result.rows;
  }

  // Получить задачу по ID
  static async getById(id) {
    const result = await pool.query(
      'SELECT * FROM tasks WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  // Создать новую задачу
  static async create(taskData) {
    const { title, description, status, priority, due_date } = taskData;
    const result = await pool.query(
      `INSERT INTO tasks (title, description, status, priority, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, description, status || 'pending', priority || 'medium', due_date || null]
    );
    return result.rows[0];
  }

  // Обновить задачу
  static async update(id, taskData) {
    const { title, description, status, priority, due_date } = taskData;
    const result = await pool.query(
      `UPDATE tasks 
       SET title = $1, description = $2, status = $3, priority = $4, due_date = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *`,
      [title, description, status, priority, due_date, id]
    );
    return result.rows[0];
  }

  // Удалить задачу
  static async delete(id) {
    await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
  }

  // Поиск задач
  static async search(query) {
    const result = await pool.query(
      `SELECT * FROM tasks 
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${query}%`]
    );
    return result.rows;
  }
}

module.exports = Task;
