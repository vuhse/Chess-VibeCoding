# Ход конём

Бесплатный русскоязычный сайт для игры и обучения шахматам. Партии проходят локально за одним экраном, а сервер проверяет каждый ход по правилам шахмат. В приложении есть уроки для начинающих и задача на мат в один ход.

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
