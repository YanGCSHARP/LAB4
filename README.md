# Task Manager с интеграцией Email (IMAP, POP3, SMTP)

## Лабораторная работа №4

Веб-приложение для управления задачами с функционалом отправки и получения электронной почты.

## Технологии

- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **View Engine:** EJS
- **Email:** Nodemailer (SMTP), IMAP, POP3
- **Containerization:** Docker, Docker Compose

## Структура проекта

```
LAB4/
├── src/
│   ├── config/
│   │   └── database.js       # Конфигурация PostgreSQL
│   ├── models/
│   │   ├── Task.js           # Модель задачи
│   │   └── EmailLog.js       # Модель лога email
│   ├── routes/
│   │   ├── taskRoutes.js     # Маршруты задач
│   │   └── emailRoutes.js    # Маршруты email
│   ├── services/
│   │   ├── smtpService.js    # SMTP сервис
│   │   ├── imapService.js    # IMAP сервис
│   │   └── pop3Service.js    # POP3 сервис
│   ├── views/
│   │   ├── index.ejs         # Список задач
│   │   ├── task-form.ejs     # Форма задачи
│   │   ├── email.ejs         # Логи email
│   │   └── inbox.ejs         # Входящие письма
│   └── server.js             # Точка входа
├── docker-compose.yml
├── Dockerfile
├── package.json
└── README.md
```

## Установка и запуск

### Локальный запуск

1. **Клонируйте репозиторий и установите зависимости:**
   ```bash
   npm install
   ```

2. **Создайте файл `.env` на основе `.env.example`:**
   ```bash
   cp .env.example .env
   ```

3. **Настройте переменные окружения в `.env`:**
   - Укажите данные для подключения к PostgreSQL
   - Настройте SMTP, IMAP, POP3 (см. раздел "Настройка почты")

4. **Запустите PostgreSQL** (если не используется Docker)

5. **Запустите приложение:**
   ```bash
   npm start
   # или для разработки
   npm run dev
   ```

6. **Откройте в браузере:** http://localhost:3000

### Запуск через Docker

```bash
# Создайте .env файл с настройками почты
cp .env.example .env
# Отредактируйте .env файл

# Запустите все сервисы
docker-compose up -d

# Для просмотра логов
docker-compose logs -f app
```

## Настройка почты

### Gmail

Для использования Gmail необходимо:

1. Включить двухфакторную аутентификацию в Google аккаунте
2. Создать "Пароль приложения" (App Password):
   - Перейдите в Google Account → Security → 2-Step Verification → App passwords
   - Создайте пароль для "Mail"
   - Используйте этот пароль в настройках SMTP/IMAP/POP3

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

IMAP_HOST=imap.gmail.com
IMAP_PORT=993
IMAP_USER=your-email@gmail.com
IMAP_PASS=your-app-password

POP3_HOST=pop.gmail.com
POP3_PORT=995
POP3_USER=your-email@gmail.com
POP3_PASS=your-app-password
```

### Yandex

```env
SMTP_HOST=smtp.yandex.ru
SMTP_PORT=587
IMAP_HOST=imap.yandex.ru
IMAP_PORT=993
POP3_HOST=pop.yandex.ru
POP3_PORT=995
```

### Mail.ru

```env
SMTP_HOST=smtp.mail.ru
SMTP_PORT=465
SMTP_SECURE=true
IMAP_HOST=imap.mail.ru
IMAP_PORT=993
POP3_HOST=pop.mail.ru
POP3_PORT=995
```

### Локальное тестирование с MailHog

Для тестирования без реального почтового сервера используйте MailHog:

```bash
docker-compose up mailhog
```

Настройки для MailHog:
```env
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

Web-интерфейс MailHog: http://localhost:8025

## API Endpoints

### Задачи

| Method | Endpoint | Описание |
|--------|----------|----------|
| GET | `/` | Список задач |
| GET | `/tasks/new` | Форма создания задачи |
| POST | `/tasks` | Создать задачу |
| GET | `/tasks/:id/edit` | Форма редактирования |
| POST | `/tasks/:id` | Обновить задачу |
| POST | `/tasks/:id/delete` | Удалить задачу |
| GET | `/api/tasks/:id` | Получить задачу (JSON) |

### Email

| Method | Endpoint | Описание |
|--------|----------|----------|
| GET | `/email` | Страница логов email |
| POST | `/email/send` | Отправить задачу по email (SMTP) |
| GET | `/email/inbox` | Страница входящих |
| GET | `/email/inbox/imap` | Получить письма через IMAP |
| GET | `/email/inbox/pop3` | Получить список писем через POP3 |
| GET | `/email/inbox/pop3/stats` | Статистика ящика (POP3) |
| GET | `/email/inbox/pop3/:id` | Получить письмо через POP3 |
| GET | `/email/search/imap` | Поиск писем (IMAP) |
| GET | `/email/verify/smtp` | Проверка SMTP соединения |
| GET | `/email/verify/imap` | Проверка IMAP соединения |
| GET | `/email/verify/pop3` | Проверка POP3 соединения |
| GET | `/email/protocols/info` | Информация о протоколах |

## Почтовые протоколы

### SMTP (Simple Mail Transfer Protocol)

**Назначение:** Отправка электронной почты

**Порты:**
- 25 - стандартный (часто блокируется)
- 587 - с STARTTLS шифрованием
- 465 - с SSL/TLS шифрованием

**Основные команды:**
- `HELO/EHLO` - приветствие сервера
- `MAIL FROM` - указание отправителя
- `RCPT TO` - указание получателя
- `DATA` - начало передачи данных
- `QUIT` - завершение сессии

### IMAP (Internet Message Access Protocol)

**Назначение:** Получение и управление почтой на сервере

**Порты:**
- 143 - без шифрования
- 993 - с SSL/TLS

**Особенности:**
- Письма хранятся на сервере
- Поддержка папок
- Синхронизация между устройствами
- Поиск на стороне сервера

**Основные команды:**
- `LOGIN` - аутентификация
- `SELECT` - выбор почтового ящика
- `FETCH` - получение писем
- `SEARCH` - поиск писем
- `STORE` - изменение флагов
- `LOGOUT` - завершение сессии

### POP3 (Post Office Protocol v3)

**Назначение:** Скачивание почты с сервера

**Порты:**
- 110 - без шифрования
- 995 - с SSL/TLS

**Особенности:**
- Письма скачиваются локально
- Простой протокол
- Нет поддержки папок
- Не подходит для синхронизации

**Основные команды:**
- `USER` - имя пользователя
- `PASS` - пароль
- `STAT` - статистика ящика
- `LIST` - список писем
- `RETR` - получение письма
- `DELE` - удаление письма
- `QUIT` - завершение сессии

## Скриншоты

### Список задач с кнопкой отправки по Email
![Tasks List](screenshots/tasks.png)

### Модальное окно отправки Email
![Send Email](screenshots/send-email.png)

### Страница логов Email
![Email Logs](screenshots/email-logs.png)

### Входящие письма (IMAP/POP3)
![Inbox](screenshots/inbox.png)

## Лицензия

MIT
