const express = require('express');
const router = express.Router();
const Task = require('../models/Task');

// Главная страница - список задач
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.getAll();
    res.render('index', { tasks, message: null });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.render('index', { tasks: [], message: { type: 'error', text: 'Ошибка загрузки задач' } });
  }
});

// Страница создания задачи
router.get('/tasks/new', (req, res) => {
  res.render('task-form', { task: null, action: 'create' });
});

// Создание новой задачи
router.post('/tasks', async (req, res) => {
  try {
    await Task.create(req.body);
    res.redirect('/');
  } catch (error) {
    console.error('Error creating task:', error);
    res.redirect('/?error=create');
  }
});

// Страница редактирования задачи
router.get('/tasks/:id/edit', async (req, res) => {
  try {
    const task = await Task.getById(req.params.id);
    if (!task) {
      return res.redirect('/');
    }
    res.render('task-form', { task, action: 'edit' });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.redirect('/');
  }
});

// Обновление задачи
router.post('/tasks/:id', async (req, res) => {
  try {
    await Task.update(req.params.id, req.body);
    res.redirect('/');
  } catch (error) {
    console.error('Error updating task:', error);
    res.redirect('/?error=update');
  }
});

// Удаление задачи
router.post('/tasks/:id/delete', async (req, res) => {
  try {
    await Task.delete(req.params.id);
    res.redirect('/');
  } catch (error) {
    console.error('Error deleting task:', error);
    res.redirect('/?error=delete');
  }
});

// API для получения задачи (используется для модального окна email)
router.get('/api/tasks/:id', async (req, res) => {
  try {
    const task = await Task.getById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
