# Шахматы «Ход конём»

[Read this README in English](README.md)

Бесплатный сайт для игры и обучения шахматам на Django, Django REST Framework и `python-chess`. Играйте локально или онлайн, тренируйтесь против Stockfish и решайте генерируемые задачи; интерфейс доступен на русском и английском.

## Возможности

- Играйте вдвоём за одним устройством или против Stockfish 19.
- Выбирайте один из четырёх уровней сложности и сторону; при игре чёрными доска автоматически переворачивается.
- Меняйте цветовую тему доски — выбор сохраняется в браузере.
- Делайте ходы нажатием или касанием. Django проверяет ходы и хранит партию в сессии.
- Создавайте аккаунт с JWT-аутентификацией или входите через Google, если настроены OAuth-данные.
- Ищите соперника для онлайн-партии в реальном времени, возвращайтесь в активные игры и получайте изменения рейтинга Elo. Доступна таблица лидеров.
- Решайте генерируемые задачи «мат в один ход». Позиции хранятся с уникальными идентификаторами и не повторяются для аккаунта или анонимной сессии браузера.
- Переключайте интерфейс на русский или английский; выбранный язык сохраняется в профиле.
- Играйте локально без регистрации. Stockfish работает в браузере через WebAssembly; при первом запуске с сайта загружается около 1,8 МБ файлов движка.

## Требования

- Python версии 3.10 или новее
- pip
- Docker Compose (для Redis, онлайн-игр и WebSocket)

## Локальный запуск

В PowerShell из каталога проекта выполните:

```powershell
docker compose up -d redis
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
uvicorn chess_site.asgi:application --reload
```

Откройте http://127.0.0.1:8000. Чтобы запустить тесты:

```powershell
python manage.py test
```

Для онлайн-игры необходим Redis. Сервис из Compose доступен по адресу `127.0.0.1:6379`; при использовании другого экземпляра задайте `REDIS_URL` или `REDIS_CACHE_URL`.

Чтобы включить вход через Google, задайте `GOOGLE_OAUTH_CLIENT_ID` и `GOOGLE_OAUTH_CLIENT_SECRET`, а в настройках OAuth-клиента Google добавьте URI перенаправления `http://127.0.0.1:8000/accounts/google/login/callback/`.

## Настройки production

Запускайте ASGI-приложение через Uvicorn за TLS-терминирующим обратным прокси; для кэша, подбора соперников и Channels необходим Redis. Задайте в окружении переменные `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0` и `DJANGO_ALLOWED_HOSTS`. Production-режим перенаправляет HTTP на HTTPS и включает HSTS на один год. Используйте его, только когда для домена полностью настроен HTTPS. При необходимости срок HSTS можно изменить через `DJANGO_HSTS_SECONDS`. В production приложение не запустится без явно заданного секретного ключа.

## Сторонние материалы и лицензии

- Шахматные фигуры Cburnett взяты из [набора фигур Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett). Автор, источник и сведения об атрибуции по лицензиям CC BY-SA 3.0 / GFDL 1.2+ указаны в [ATTRIBUTION.txt](static/chess_app/pieces/ATTRIBUTION.txt).
- В проект включена неизменённая однопоточная Lite-сборка Stockfish.js 19.0.2 под лицензией GPL-3.0. См. [Copying.txt](static/vendor/stockfish/19/Copying.txt), [AUTHORS](static/vendor/stockfish/19/AUTHORS) и [NOTICE.txt](static/vendor/stockfish/19/NOTICE.txt). [Исходный код версии](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) доступен на GitHub.
