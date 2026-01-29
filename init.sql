-- Инициализация базы данных для Task Manager

-- Создание таблицы задач
CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'pending',
    priority VARCHAR(20) DEFAULT 'medium',
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Создание таблицы логов email
CREATE TABLE IF NOT EXISTS email_logs (
    id SERIAL PRIMARY KEY,
    task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(255),
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'sent',
    protocol VARCHAR(10) DEFAULT 'SMTP'
);

-- Индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_email_logs_task_id ON email_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON email_logs(sent_at);

-- Тестовые данные
INSERT INTO tasks (title, description, status, priority, due_date) VALUES
    ('Настроить SMTP сервер', 'Настроить отправку писем через Gmail SMTP', 'completed', 'high', '2026-02-01'),
    ('Реализовать IMAP клиент', 'Добавить возможность получения писем через IMAP протокол', 'in-progress', 'high', '2026-02-05'),
    ('Добавить POP3 поддержку', 'Интеграция с POP3 протоколом для скачивания почты', 'pending', 'medium', '2026-02-10'),
    ('Написать документацию', 'Подготовить README и отчет по лабораторной работе', 'pending', 'low', '2026-02-15'),
    ('Тестирование приложения', 'Провести тестирование всех почтовых протоколов', 'pending', 'medium', NULL);
