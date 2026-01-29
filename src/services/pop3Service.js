const net = require('net');
const tls = require('tls');

/**
 * POP3 Service - для получения электронной почты
 * 
 * POP3 (Post Office Protocol version 3) - протокол для получения почты.
 * В отличие от IMAP, POP3 скачивает письма на локальный компьютер.
 * 
 * Особенности POP3:
 * - Простой протокол, легко реализовать
 * - Письма скачиваются и обычно удаляются с сервера
 * - Нет поддержки папок (только INBOX)
 * - Не подходит для синхронизации между устройствами
 * 
 * Основные команды POP3:
 * - USER - имя пользователя
 * - PASS - пароль
 * - STAT - статистика ящика (количество и размер)
 * - LIST - список писем
 * - RETR - получение письма
 * - DELE - пометка письма на удаление
 * - QUIT - завершение сессии
 * 
 * Порт: 995 (SSL/TLS), 110 (без шифрования)
 */

class POP3Service {
  constructor() {
    this.host = process.env.POP3_HOST;
    this.port = parseInt(process.env.POP3_PORT) || 995;
    this.user = process.env.POP3_USER;
    this.pass = process.env.POP3_PASS;
  }

  /**
   * Создание TLS соединения с POP3 сервером
   */
  connect() {
    return new Promise((resolve, reject) => {
      const socket = tls.connect({
        host: this.host,
        port: this.port,
        rejectUnauthorized: false
      }, () => {
        console.log('POP3: TLS connection established');
      });

      socket.setEncoding('utf8');
      
      let connected = false;
      
      socket.on('data', (data) => {
        if (!connected && data.startsWith('+OK')) {
          connected = true;
          resolve(socket);
        }
      });

      socket.on('error', (err) => {
        console.error('POP3: Connection error:', err);
        reject(err);
      });

      setTimeout(() => {
        if (!connected) {
          socket.destroy();
          reject(new Error('POP3: Connection timeout'));
        }
      }, 10000);
    });
  }

  /**
   * Отправка команды и получение ответа
   */
  sendCommand(socket, command) {
    return new Promise((resolve, reject) => {
      let response = '';
      let isMultiLine = false;
      const multiLineCommands = ['LIST', 'RETR', 'TOP', 'UIDL'];
      
      // Определяем, ожидается ли многострочный ответ
      const cmd = command.split(' ')[0].toUpperCase();
      isMultiLine = multiLineCommands.includes(cmd);

      const dataHandler = (data) => {
        response += data;
        
        if (isMultiLine) {
          // Многострочный ответ заканчивается на \r\n.\r\n
          if (response.includes('\r\n.\r\n') || response.endsWith('\n.\r\n')) {
            socket.removeListener('data', dataHandler);
            resolve(response);
          }
        } else {
          // Однострочный ответ
          if (response.includes('\r\n')) {
            socket.removeListener('data', dataHandler);
            resolve(response.trim());
          }
        }
      };

      socket.on('data', dataHandler);
      socket.write(command + '\r\n');

      setTimeout(() => {
        socket.removeListener('data', dataHandler);
        if (response) {
          resolve(response);
        } else {
          reject(new Error('POP3: Command timeout'));
        }
      }, 10000);
    });
  }

  /**
   * Аутентификация на сервере
   */
  async authenticate(socket) {
    const userResponse = await this.sendCommand(socket, `USER ${this.user}`);
    if (!userResponse.startsWith('+OK')) {
      throw new Error('POP3: USER command failed: ' + userResponse);
    }

    const passResponse = await this.sendCommand(socket, `PASS ${this.pass}`);
    if (!passResponse.startsWith('+OK')) {
      throw new Error('POP3: PASS command failed: ' + passResponse);
    }

    console.log('POP3: Authentication successful');
    return true;
  }

  /**
   * Получение статистики почтового ящика
   */
  async getMailboxStats() {
    let socket;
    try {
      socket = await this.connect();
      await this.authenticate(socket);

      const statResponse = await this.sendCommand(socket, 'STAT');
      await this.sendCommand(socket, 'QUIT');
      socket.end();

      // Парсинг ответа: +OK n m (n - количество, m - размер)
      const match = statResponse.match(/\+OK\s+(\d+)\s+(\d+)/);
      if (match) {
        return {
          success: true,
          count: parseInt(match[1]),
          size: parseInt(match[2]),
          protocol: 'POP3'
        };
      }

      return { success: true, raw: statResponse, protocol: 'POP3' };
    } catch (error) {
      if (socket) socket.destroy();
      throw error;
    }
  }

  /**
   * Получение списка писем
   */
  async getEmailList() {
    let socket;
    try {
      socket = await this.connect();
      await this.authenticate(socket);

      const listResponse = await this.sendCommand(socket, 'LIST');
      await this.sendCommand(socket, 'QUIT');
      socket.end();

      // Парсинг списка писем
      const lines = listResponse.split('\r\n');
      const emails = [];
      
      for (const line of lines) {
        const match = line.match(/^(\d+)\s+(\d+)$/);
        if (match) {
          emails.push({
            id: parseInt(match[1]),
            size: parseInt(match[2])
          });
        }
      }

      return {
        success: true,
        emails,
        protocol: 'POP3'
      };
    } catch (error) {
      if (socket) socket.destroy();
      throw error;
    }
  }

  /**
   * Получение конкретного письма
   */
  async getEmail(messageId) {
    let socket;
    try {
      socket = await this.connect();
      await this.authenticate(socket);

      const retrResponse = await this.sendCommand(socket, `RETR ${messageId}`);
      await this.sendCommand(socket, 'QUIT');
      socket.end();

      // Парсинг письма
      const lines = retrResponse.split('\r\n');
      let headers = {};
      let body = [];
      let inHeaders = true;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line === '.') break;
        
        if (inHeaders) {
          if (line === '') {
            inHeaders = false;
            continue;
          }
          
          const headerMatch = line.match(/^([^:]+):\s*(.*)$/);
          if (headerMatch) {
            headers[headerMatch[1].toLowerCase()] = headerMatch[2];
          }
        } else {
          body.push(line);
        }
      }

      return {
        success: true,
        email: {
          id: messageId,
          from: headers.from || 'Unknown',
          to: headers.to || 'Unknown',
          subject: headers.subject || 'No Subject',
          date: headers.date,
          body: body.join('\n').substring(0, 1000)
        },
        protocol: 'POP3'
      };
    } catch (error) {
      if (socket) socket.destroy();
      throw error;
    }
  }

  /**
   * Проверка подключения
   */
  async verifyConnection() {
    try {
      const stats = await this.getMailboxStats();
      return {
        success: true,
        message: `POP3 connection verified. Messages: ${stats.count}`,
        ...stats
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }
}

module.exports = new POP3Service();
module.exports.POP3Service = POP3Service;
