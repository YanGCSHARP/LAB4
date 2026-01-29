const Imap = require('imap');
const { simpleParser } = require('mailparser');

/**
 * IMAP Service - для получения и управления электронной почтой
 * 
 * IMAP (Internet Message Access Protocol) - протокол для доступа к почте на сервере.
 * Позволяет работать с письмами, не скачивая их на локальный компьютер.
 * 
 * Преимущества IMAP:
 * - Письма хранятся на сервере
 * - Синхронизация между устройствами
 * - Возможность работы с папками
 * - Поддержка поиска на сервере
 * 
 * Основные команды IMAP:
 * - LOGIN - аутентификация
 * - SELECT - выбор почтового ящика
 * - FETCH - получение писем
 * - SEARCH - поиск писем
 * - STORE - изменение флагов писем
 * - LOGOUT - завершение сессии
 * 
 * Порт: 993 (SSL/TLS), 143 (без шифрования)
 */

class IMAPService {
  constructor() {
    this.config = {
      user: process.env.IMAP_USER,
      password: process.env.IMAP_PASS,
      host: process.env.IMAP_HOST,
      port: parseInt(process.env.IMAP_PORT) || 993,
      tls: true,
      tlsOptions: { rejectUnauthorized: false }
    };
  }

  /**
   * Создание IMAP соединения
   */
  createConnection() {
    return new Imap(this.config);
  }

  /**
   * Получение списка писем из папки INBOX
   * @param {number} limit - максимальное количество писем
   */
  async getEmails(limit = 10) {
    return new Promise((resolve, reject) => {
      const imap = this.createConnection();
      const emails = [];

      imap.once('ready', () => {
        console.log('IMAP: Connection ready');
        
        imap.openBox('INBOX', true, (err, box) => {
          if (err) {
            imap.end();
            return reject(err);
          }

          console.log(`IMAP: Mailbox opened. Total messages: ${box.messages.total}`);

          if (box.messages.total === 0) {
            imap.end();
            return resolve([]);
          }

          // Получаем последние N писем
          const start = Math.max(1, box.messages.total - limit + 1);
          const range = `${start}:${box.messages.total}`;

          const fetch = imap.seq.fetch(range, {
            bodies: '',
            struct: true
          });

          fetch.on('message', (msg, seqno) => {
            let buffer = '';

            msg.on('body', (stream) => {
              stream.on('data', (chunk) => {
                buffer += chunk.toString('utf8');
              });
            });

            msg.once('end', () => {
              simpleParser(buffer)
                .then(parsed => {
                  emails.push({
                    seqno,
                    from: parsed.from?.text || 'Unknown',
                    to: parsed.to?.text || 'Unknown',
                    subject: parsed.subject || 'No Subject',
                    date: parsed.date,
                    text: parsed.text?.substring(0, 500) || '',
                    html: parsed.html ? true : false
                  });
                })
                .catch(err => console.error('IMAP: Parse error:', err));
            });
          });

          fetch.once('error', (err) => {
            console.error('IMAP: Fetch error:', err);
            imap.end();
            reject(err);
          });

          fetch.once('end', () => {
            console.log('IMAP: Fetch completed');
            imap.end();
            resolve(emails.sort((a, b) => b.seqno - a.seqno));
          });
        });
      });

      imap.once('error', (err) => {
        console.error('IMAP: Connection error:', err);
        reject(err);
      });

      imap.once('end', () => {
        console.log('IMAP: Connection ended');
      });

      imap.connect();
    });
  }

  /**
   * Получение списка папок
   */
  async getMailboxes() {
    return new Promise((resolve, reject) => {
      const imap = this.createConnection();

      imap.once('ready', () => {
        imap.getBoxes((err, boxes) => {
          imap.end();
          if (err) reject(err);
          else resolve(boxes);
        });
      });

      imap.once('error', reject);
      imap.connect();
    });
  }

  /**
   * Проверка подключения к IMAP серверу
   */
  async verifyConnection() {
    return new Promise((resolve) => {
      const imap = this.createConnection();
      
      const timeout = setTimeout(() => {
        imap.end();
        resolve({ success: false, message: 'Connection timeout' });
      }, 10000);

      imap.once('ready', () => {
        clearTimeout(timeout);
        console.log('IMAP: Connection verified successfully');
        imap.end();
        resolve({ success: true, message: 'IMAP connection verified' });
      });

      imap.once('error', (err) => {
        clearTimeout(timeout);
        console.error('IMAP: Connection verification failed:', err);
        resolve({ success: false, message: err.message });
      });

      imap.connect();
    });
  }

  /**
   * Поиск писем по теме
   * @param {string} subject - тема для поиска
   */
  async searchBySubject(subject) {
    return new Promise((resolve, reject) => {
      const imap = this.createConnection();
      const emails = [];

      imap.once('ready', () => {
        imap.openBox('INBOX', true, (err) => {
          if (err) {
            imap.end();
            return reject(err);
          }

          imap.search([['SUBJECT', subject]], (err, results) => {
            if (err) {
              imap.end();
              return reject(err);
            }

            if (!results || results.length === 0) {
              imap.end();
              return resolve([]);
            }

            const fetch = imap.fetch(results, { bodies: '', struct: true });

            fetch.on('message', (msg, seqno) => {
              let buffer = '';

              msg.on('body', (stream) => {
                stream.on('data', (chunk) => {
                  buffer += chunk.toString('utf8');
                });
              });

              msg.once('end', () => {
                simpleParser(buffer)
                  .then(parsed => {
                    emails.push({
                      seqno,
                      from: parsed.from?.text || 'Unknown',
                      subject: parsed.subject || 'No Subject',
                      date: parsed.date,
                      text: parsed.text?.substring(0, 500) || ''
                    });
                  })
                  .catch(console.error);
              });
            });

            fetch.once('end', () => {
              imap.end();
              resolve(emails);
            });

            fetch.once('error', (err) => {
              imap.end();
              reject(err);
            });
          });
        });
      });

      imap.once('error', reject);
      imap.connect();
    });
  }
}

module.exports = new IMAPService();
module.exports.IMAPService = IMAPService;
