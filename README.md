# Ход конём

Бесплатный русскоязычный сайт для игры и обучения шахматам. Партии проходят локально за одним экраном, а сервер проверяет каждый ход по правилам шахмат. В приложении есть уроки для начинающих и задача на мат в один ход.

## Запуск

Требуется Python 3.10 или новее.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py runserver
```

Откройте http://127.0.0.1:8000. Для проверки запустите `python manage.py test`.

> Перед публикацией замените `SECRET_KEY`, настройте `DEBUG`, `ALLOWED_HOSTS` и параметры production-сервера в `chess_site/settings.py`.
