# Шахматы «Ход конём»

[Read this README in English](README.md)

Бесплатный сайт для игры и обучения шахматам на Django и `python-chess`. Играйте вдвоём за одним устройством, бросьте вызов Stockfish или изучите основы игры.

## Возможности

- Играйте вдвоём за одним устройством или против Stockfish 19.
- Выбирайте один из четырёх уровней сложности и сторону; при игре чёрными доска автоматически переворачивается.
- Меняйте цветовую тему доски — выбор сохраняется в браузере.
- Делайте ходы нажатием или касанием. Django проверяет ходы и хранит партию в сессии.
- Изучайте правила в коротких уроках и тренируйте тактику на шахматной задаче.
- Играйте без регистрации. Stockfish запускается локально в браузере через WebAssembly; при первом запуске с сайта загружается около 1,8 МБ файлов движка.

## Требования

- Python версии 3.10 или новее
- pip

## Локальный запуск

В PowerShell из каталога проекта выполните:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Откройте http://127.0.0.1:8000. Чтобы запустить тесты:

```powershell
python manage.py test
```

## Настройки production

Задайте в окружении переменные `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0` и `DJANGO_ALLOWED_HOSTS`. Production-режим перенаправляет HTTP на HTTPS и включает HSTS на один год. Используйте его, только когда для домена полностью настроен HTTPS. При необходимости срок HSTS можно изменить через `DJANGO_HSTS_SECONDS`. В production приложение не запустится без явно заданного секретного ключа.

## Сторонние материалы и лицензии

- Шахматные фигуры Cburnett взяты из [набора фигур Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett). Автор, источник и сведения об атрибуции по лицензиям CC BY-SA 3.0 / GFDL 1.2+ указаны в [ATTRIBUTION.txt](static/chess_app/pieces/ATTRIBUTION.txt).
- В проект включена неизменённая однопоточная Lite-сборка Stockfish.js 19.0.2 под лицензией GPL-3.0. См. [Copying.txt](static/vendor/stockfish/19/Copying.txt), [AUTHORS](static/vendor/stockfish/19/AUTHORS) и [NOTICE.txt](static/vendor/stockfish/19/NOTICE.txt). [Исходный код версии](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) доступен на GitHub.
