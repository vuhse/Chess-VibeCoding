# Ход конём

Бесплатный русскоязычный сайт для игры и обучения шахматам. Можно играть вдвоём за одним экраном или против Stockfish, разбирать уроки и решать задачу дня.

## Возможности

- Играй вдвоём или против Stockfish 19 с четырьмя уровнями сложности.
- Выбирай цвет для игры против компьютера; доска автоматически разворачивается.
- Меняй цветовую тему доски — выбор сохраняется в браузере.
- Делай ходы мышью или касанием; сервер проверяет правила и хранит состояние партии в Django-сессии.
- Открывай короткие уроки и решай тактическую задачу.

Stockfish работает локально в браузере через Web Worker и WebAssembly. Первый запуск движка загружает около 1,8 МБ файлов с этого же сайта; сервер не вызывает внешние шахматные сервисы.

## Запуск

Требуется Python 3.10 или новее.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Откройте http://127.0.0.1:8000. Для проверки запустите `python manage.py test`.

Для production задайте переменные окружения `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0` и `DJANGO_ALLOWED_HOSTS`. Production-режим перенаправляет HTTP на HTTPS и включает HSTS на год; включайте его только для домена, который уже полностью обслуживается по HTTPS. При необходимости срок можно задать через `DJANGO_HSTS_SECONDS`. Без явного секретного ключа приложение в production не запустится.

## Сторонние материалы и лицензии

- Фигуры Cburnett взяты из [набора фигур Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett). Автор, исходный источник и лицензии CC BY-SA 3.0 / GFDL 1.2+ указаны в [ATTRIBUTION.txt](static/chess_app/pieces/ATTRIBUTION.txt).
- Движок — неизменённая однопоточная Lite-сборка Stockfish.js 19.0.2 под GPL-3.0. Условия и сведения об авторах находятся в [Copying.txt](static/vendor/stockfish/19/Copying.txt), [AUTHORS](static/vendor/stockfish/19/AUTHORS) и [NOTICE.txt](static/vendor/stockfish/19/NOTICE.txt). [Исходный код версии](https://github.com/nmrugg/stockfish.js/tree/v19.0.2).
