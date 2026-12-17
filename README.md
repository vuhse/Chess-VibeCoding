# Knight's Move Chess

[Русская версия README](README-RU.md)

A free chess game and learning site built with Django, Django REST Framework, and `python-chess`. Play locally or online, challenge Stockfish, solve generated puzzles, and switch between English and Russian.

## Features

- Play against another person on the same device or challenge Stockfish 19.
- Choose from four bot difficulty levels and play as either color; the board flips automatically.
- Customize the board with three color themes, saved in your browser.
- Make moves by clicking or tapping squares. Django validates moves and stores the game in your session.
- Learn the rules with beginner lessons and practice with a chess puzzle.
- Create an account with JWT authentication or use Google sign-in when OAuth credentials are configured.
- Match with another player in real time, reconnect to active games, and earn Elo rating changes. View the online leaderboard.
- Solve dynamically generated mate-in-one puzzles. Puzzle positions are stored uniquely and are not repeated for the same account or anonymous browser session.
- Switch the interface between English and Russian; signed-in users keep their language preference on their profile.
- Play locally without an account. Stockfish runs in your browser using WebAssembly; its first launch loads about 1.8 MB of engine files from this site.

## Requirements

- Python 3.10 or newer
- pip
- Docker Compose (for Redis-backed online play and WebSockets)

## Run locally

In PowerShell, from the project directory:

```powershell
docker compose up -d redis
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
uvicorn chess_site.asgi:application --reload
```

Open http://127.0.0.1:8000. Run the tests with:

```powershell
python manage.py test
```

Online play requires Redis. The Compose service exposes Redis on `127.0.0.1:6379`; override `REDIS_URL` or `REDIS_CACHE_URL` when using a different Redis instance.

To enable Google sign-in, set `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` and add `http://127.0.0.1:8000/accounts/google/login/callback/` to the Google OAuth client's authorized redirect URIs.

## Production settings

Run the ASGI application with Uvicorn behind a TLS-terminating reverse proxy, and provide Redis for cache, matchmaking, and Channels. Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, and `DJANGO_ALLOWED_HOSTS` in the environment. Production mode redirects HTTP to HTTPS and enables HSTS for one year; use it only after HTTPS is fully configured for your domain. Adjust the HSTS duration with `DJANGO_HSTS_SECONDS` if needed. The application will not start in production without an explicit secret key.

## Third-party assets and licenses

- The Cburnett chess pieces are from the [Lichess piece set](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett). Author, source, and CC BY-SA 3.0 / GFDL 1.2+ attribution details are in [ATTRIBUTION.txt](static/chess_app/pieces/ATTRIBUTION.txt).
- The bundled engine is the unmodified Stockfish.js 19.0.2 Lite single-threaded build, licensed under GPL-3.0. See [Copying.txt](static/vendor/stockfish/19/Copying.txt), [AUTHORS](static/vendor/stockfish/19/AUTHORS), and [NOTICE.txt](static/vendor/stockfish/19/NOTICE.txt). The corresponding [upstream source](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) is available online.
