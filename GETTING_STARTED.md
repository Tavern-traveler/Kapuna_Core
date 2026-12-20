# Getting Started / Начало работы

## English

### Project status

Kapuna_Core is an experimental assistant core, not a finished consumer application. It is being prepared for a future LLM provider connection. **No real LLM provider is connected at this stage.** The default configuration keeps LLM features disabled.

### Requirements

- Windows, Linux, or macOS.
- Node.js 22 or later.
- npm (installed with Node.js).
- A terminal such as PowerShell, Windows Terminal, or a shell on Linux/macOS.

### Setup

1. Download or clone the repository.
2. Open a terminal in the project directory.
3. Install the exact dependencies from the lockfile:

```sh
npm ci
```

4. Run the test suite:

```sh
npm test
```

5. Start the core with the default safe configuration:

```sh
npm start
```

The default `config/llm.json` has `enabled: false`. Starting the core does not connect to a real model or make an LLM network request.

### Local mock profile

For development and tests only, an explicit local mock profile is available:

```sh
npm run start:mock
```

This profile uses the built-in Mock provider. It is not a real language model and does not require an API key or network connection. The ordinary `npm start` command remains disabled by default.

### Useful commands

- `npm test` — run automated tests.
- `npm start` — start with the safe default configuration (LLM disabled).
- `npm run start:mock` — explicitly start with the local Mock profile.

### Before changing configuration

Read [Configuration and secret handling](config/README.md) and [Safety notes](SAFETY.md). Never commit API keys, passwords, access tokens, private logs, or personal runtime memory.

## Русский

### Состояние проекта

Kapuna_Core — экспериментальное ядро помощника, а не готовое пользовательское приложение. Сейчас проект подготавливается к будущему подключению LLM-провайдера. **На этом этапе реальный LLM-провайдер не подключён.** По умолчанию функции LLM отключены.

### Требования

- Windows, Linux или macOS.
- Node.js версии 22 или новее.
- npm (устанавливается вместе с Node.js).
- Терминал: PowerShell, Windows Terminal или командная оболочка Linux/macOS.

### Установка и запуск

1. Скачайте или клонируйте репозиторий.
2. Откройте терминал в каталоге проекта.
3. Установите точные версии зависимостей из lock-файла:

```sh
npm ci
```

4. Запустите набор тестов:

```sh
npm test
```

5. Запустите ядро с безопасной конфигурацией по умолчанию:

```sh
npm start
```

В стандартном файле `config/llm.json` параметр `enabled` имеет значение `false`. Запуск ядра не подключается к реальной модели и не выполняет сетевые запросы к LLM.

### Локальный mock-профиль

Только для разработки и тестирования предусмотрен отдельный локальный mock-профиль:

```sh
npm run start:mock
```

Он использует встроенный Mock-провайдер. Это не настоящая языковая модель; API-ключ и подключение к сети не требуются. Обычная команда `npm start` по-прежнему запускается с отключённой LLM.

### Полезные команды

- `npm test` — запуск автоматических тестов.
- `npm start` — запуск с безопасной конфигурацией по умолчанию (LLM отключена).
- `npm run start:mock` — явный запуск с локальным Mock-профилем.

### Перед изменением конфигурации

Прочитайте [правила конфигурации и работы с секретами](config/README.md) и [заметки по безопасности](SAFETY.md). Никогда не добавляйте в Git API-ключи, пароли, токены доступа, приватные журналы или личные рабочие данные памяти.
