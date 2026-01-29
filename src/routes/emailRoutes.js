const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const EmailLog = require('../models/EmailLog');
const smtpService = require('../services/smtpService');
const { SMTPService } = require('../services/smtpService');
const imapService = require('../services/imapService');
const pop3Service = require('../services/pop3Service');

// Страница управления почтой
router.get('/', async (req, res) => {
  try {
    const logs = await EmailLog.getAll();
    res.render('email', { logs, message: null });
  } catch (error) {
    console.error('Error fetching email logs:', error);
    res.render('email', { logs: [], message: { type: 'error', text: 'Ошибка загрузки логов' } });
  }
});

// Отправка задачи по email (SMTP)
router.post('/send', async (req, res) => {
  try {
    const { taskId, recipient, subject } = req.body;
    
    // Получаем задачу
    const task = await Task.getById(taskId);
    if (!task) {
      return res.json({ success: false, error: 'Задача не найдена' });
    }

    // Формируем HTML письмо
    const html = SMTPService.createTaskEmailHTML(task);
    const text = `Задача: ${task.title}\n\nОписание: ${task.description || 'Нет описания'}\nСтатус: ${task.status}\nПриоритет: ${task.priority}`;

    // Отправляем через SMTP
    const result = await smtpService.sendMail({
      to: recipient,
      subject: subject || `Задача: ${task.title}`,
      text,
      html
    });

    // Записываем лог
    await EmailLog.create({
      task_id: taskId,
      recipient,
      subject: subject || `Задача: ${task.title}`,
      status: 'sent',
      protocol: 'SMTP'
    });

    res.json({ 
      success: true, 
      message: 'Письмо успешно отправлено!',
      messageId: result.messageId 
    });
  } catch (error) {
    console.error('Error sending email:', error);
    res.json({ success: false, error: error.message });
  }
});

// Проверка подключения SMTP
router.get('/verify/smtp', async (req, res) => {
  try {
    const result = await smtpService.verifyConnection();
    res.json(result);
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

// Проверка подключения IMAP
router.get('/verify/imap', async (req, res) => {
  try {
    const result = await imapService.verifyConnection();
    res.json(result);
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

// Проверка подключения POP3
router.get('/verify/pop3', async (req, res) => {
  try {
    const result = await pop3Service.verifyConnection();
    res.json(result);
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

// Получение писем через IMAP
router.get('/inbox/imap', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const emails = await imapService.getEmails(limit);
    res.json({ 
      success: true, 
      emails,
      protocol: 'IMAP',
      count: emails.length
    });
  } catch (error) {
    console.error('IMAP Error:', error);
    res.json({ success: false, error: error.message, protocol: 'IMAP' });
  }
});

// Получение статистики через POP3
router.get('/inbox/pop3/stats', async (req, res) => {
  try {
    const stats = await pop3Service.getMailboxStats();
    res.json(stats);
  } catch (error) {
    console.error('POP3 Error:', error);
    res.json({ success: false, error: error.message, protocol: 'POP3' });
  }
});

// Получение списка писем через POP3
router.get('/inbox/pop3', async (req, res) => {
  try {
    const result = await pop3Service.getEmailList();
    res.json(result);
  } catch (error) {
    console.error('POP3 Error:', error);
    res.json({ success: false, error: error.message, protocol: 'POP3' });
  }
});

// Получение конкретного письма через POP3
router.get('/inbox/pop3/:id', async (req, res) => {
  try {
    const result = await pop3Service.getEmail(req.params.id);
    res.json(result);
  } catch (error) {
    console.error('POP3 Error:', error);
    res.json({ success: false, error: error.message, protocol: 'POP3' });
  }
});

// Поиск писем через IMAP
router.get('/search/imap', async (req, res) => {
  try {
    const { subject } = req.query;
    if (!subject) {
      return res.json({ success: false, error: 'Укажите тему для поиска' });
    }
    const emails = await imapService.searchBySubject(subject);
    res.json({ success: true, emails, protocol: 'IMAP' });
  } catch (error) {
    console.error('IMAP Search Error:', error);
    res.json({ success: false, error: error.message, protocol: 'IMAP' });
  }
});

// Страница входящих писем
router.get('/inbox', async (req, res) => {
  res.render('inbox', { message: null });
});

// API информация о протоколах
router.get('/protocols/info', (req, res) => {
  res.json({
    SMTP: {
      name: 'Simple Mail Transfer Protocol',
      purpose: 'Отправка писем',
      ports: [25, 587, 465],
      description: 'Протокол для передачи электронной почты между серверами и от клиента к серверу.',
      commands: ['HELO/EHLO', 'MAIL FROM', 'RCPT TO', 'DATA', 'QUIT']
    },
    IMAP: {
      name: 'Internet Message Access Protocol',
      purpose: 'Получение и управление письмами',
      ports: [143, 993],
      description: 'Протокол для доступа к почте на сервере. Письма хранятся на сервере.',
      commands: ['LOGIN', 'SELECT', 'FETCH', 'SEARCH', 'STORE', 'LOGOUT']
    },
    POP3: {
      name: 'Post Office Protocol v3',
      purpose: 'Получение писем',
      ports: [110, 995],
      description: 'Простой протокол для скачивания почты с сервера.',
      commands: ['USER', 'PASS', 'STAT', 'LIST', 'RETR', 'DELE', 'QUIT']
    }
  });
});

module.exports = router;
