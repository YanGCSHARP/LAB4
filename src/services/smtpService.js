const nodemailer = require('nodemailer');

/**
 * SMTP Service - для отправки электронных писем
 * 
 * SMTP (Simple Mail Transfer Protocol) - протокол для передачи электронной почты.
 * Используется для отправки писем от клиента к серверу и между серверами.
 * 
 * Основные команды SMTP:
 * - HELO/EHLO - приветствие сервера
 * - MAIL FROM - указание отправителя
 * - RCPT TO - указание получателя
 * - DATA - начало передачи данных письма
 * - QUIT - завершение сессии
 * 
 * Порты:
 * - 25 - стандартный порт (часто блокируется)
 * - 587 - порт для отправки с аутентификацией (STARTTLS)
 * - 465 - порт для SSL/TLS соединения
 */

class SMTPService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  /**
   * Отправка письма через SMTP
   * @param {Object} options - параметры письма
   * @param {string} options.to - получатель
   * @param {string} options.subject - тема письма
   * @param {string} options.text - текстовое содержимое
   * @param {string} options.html - HTML содержимое
   */
  async sendMail(options) {
    const mailOptions = {
      from: process.env.SMTP_USER,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('SMTP: Email sent successfully. Message ID:', info.messageId);
      return {
        success: true,
        messageId: info.messageId,
        protocol: 'SMTP'
      };
    } catch (error) {
      console.error('SMTP: Error sending email:', error);
      throw error;
    }
  }

  /**
   * Проверка подключения к SMTP серверу
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('SMTP: Connection verified successfully');
      return { success: true, message: 'SMTP connection verified' };
    } catch (error) {
      console.error('SMTP: Connection verification failed:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Формирование HTML шаблона для задачи
   */
  static createTaskEmailHTML(task) {
    const statusColors = {
      pending: '#ffc107',
      'in-progress': '#17a2b8',
      completed: '#28a745'
    };

    const priorityColors = {
      low: '#6c757d',
      medium: '#17a2b8',
      high: '#dc3545'
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #007bff; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f8f9fa; }
          .task-card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
          .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; color: white; font-size: 12px; }
          .footer { text-align: center; padding: 20px; color: #6c757d; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📋 Task Manager</h1>
          </div>
          <div class="content">
            <div class="task-card">
              <h2>${task.title}</h2>
              <p><strong>Описание:</strong> ${task.description || 'Нет описания'}</p>
              <p>
                <strong>Статус:</strong> 
                <span class="badge" style="background: ${statusColors[task.status] || '#6c757d'}">
                  ${task.status}
                </span>
              </p>
              <p>
                <strong>Приоритет:</strong> 
                <span class="badge" style="background: ${priorityColors[task.priority] || '#6c757d'}">
                  ${task.priority}
                </span>
              </p>
              ${task.due_date ? `<p><strong>Срок:</strong> ${new Date(task.due_date).toLocaleDateString('ru-RU')}</p>` : ''}
              <p><strong>Создано:</strong> ${new Date(task.created_at).toLocaleString('ru-RU')}</p>
            </div>
          </div>
          <div class="footer">
            <p>Это письмо отправлено автоматически из Task Manager</p>
            <p>Протокол: SMTP | Дата: ${new Date().toLocaleString('ru-RU')}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new SMTPService();
module.exports.SMTPService = SMTPService;
