# Knight's Move Chess

[Русская версия README](README-RU.md)

A free chess game and learning site built with Django and `python-chess`. Play a local game, challenge Stockfish, or practice chess basics.

## Features

- Play against another person on the same device or challenge Stockfish 19.
- Choose from four bot difficulty levels and play as either color; the board flips automatically.
- Customize the board with three color themes, saved in your browser.
- Make moves by clicking or tapping squares. Django validates moves and stores the game in your session.
- Learn the rules with beginner lessons and practice with a chess puzzle.
- Play without an account. Stockfish runs locally in your browser using WebAssembly; its first launch loads about 1.8 MB of engine files from this site.

## Requirements

- Python 3.10 or newer
- pip

## Run locally

In PowerShell, from the project directory:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Open http://127.0.0.1:8000. Run the tests with:

```powershell
python manage.py test
```

## Production settings

Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, and `DJANGO_ALLOWED_HOSTS` in the environment. Production mode redirects HTTP to HTTPS and enables HSTS for one year; use it only after HTTPS is fully configured for your domain. Adjust the HSTS duration with `DJANGO_HSTS_SECONDS` if needed. The application will not start in production without an explicit secret key.

## Third-party assets and licenses

- The Cburnett chess pieces are from the [Lichess piece set](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett). Author, source, and CC BY-SA 3.0 / GFDL 1.2+ attribution details are in [ATTRIBUTION.txt](static/chess_app/pieces/ATTRIBUTION.txt).
- The bundled engine is the unmodified Stockfish.js 19.0.2 Lite single-threaded build, licensed under GPL-3.0. See [Copying.txt](static/vendor/stockfish/19/Copying.txt), [AUTHORS](static/vendor/stockfish/19/AUTHORS), and [NOTICE.txt](static/vendor/stockfish/19/NOTICE.txt). The corresponding [upstream source](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) is available online.
