import json
from json import JSONDecodeError
from typing import TypedDict

import chess
from django.conf import settings
from django.contrib.auth import get_user_model
from django.http import HttpRequest, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken

from chess_app.models import ChessPuzzle
from chess_app.puzzle_services import (
    PuzzleGenerationError,
    get_next_puzzle,
    mark_puzzle_solved,
    new_anonymous_session_hash,
)

GAME_SESSION_KEY = "chess_game"


class StoredGame(TypedDict):
    fen: str
    moves: list[str]
    mode: str
    puzzle_id: int | None


@ensure_csrf_cookie
def home(request: HttpRequest):
    return render(request, "chess_app/home.html", {"google_oauth_enabled": settings.GOOGLE_OAUTH_ENABLED})


def _load_game(request: HttpRequest) -> tuple[chess.Board, list[str], StoredGame] | None:
    stored_game = request.session.get(GAME_SESSION_KEY)
    if stored_game is None:
        return None
    if not isinstance(stored_game, dict):
        raise ValueError("Сохранённая партия повреждена.")

    fen = stored_game.get("fen")
    moves = stored_game.get("moves")
    mode = stored_game.get("mode")
    puzzle_id = stored_game.get("puzzle_id")
    if (
        not isinstance(fen, str)
        or not isinstance(moves, list)
        or not isinstance(mode, str)
        or mode not in {"game", "puzzle"}
        or (mode == "puzzle" and not isinstance(puzzle_id, int))
    ):
        raise ValueError("Сохранённая партия повреждена.")
    if not all(isinstance(move_text, str) for move_text in moves):
        raise ValueError("Сохранённая партия повреждена.")

    moves_uci = [move_text for move_text in moves if isinstance(move_text, str)]
    try:
        board = chess.Board(fen)
        if not board.is_valid():
            raise ValueError("Некорректная шахматная позиция.")

        history = []
        for move_text in moves:
            move = chess.Move.from_uci(move_text)
            if move not in board.legal_moves:
                raise ValueError("В сохранённой партии найден нелегальный ход.")
            history.append(board.san(move))
            board.push(move)
    except ValueError as exc:
        raise ValueError("Сохранённая партия повреждена.") from exc

    game: StoredGame = {
        "fen": fen,
        "moves": moves_uci,
        "mode": mode,
        "puzzle_id": puzzle_id,
    }
    return board, history, game


def _save_game(request: HttpRequest, fen: str, mode: str, puzzle_id: int | None = None) -> StoredGame:
    game: StoredGame = {"fen": fen, "moves": [], "mode": mode, "puzzle_id": puzzle_id}
    request.session[GAME_SESSION_KEY] = game
    return game


def _game_data(
    board: chess.Board,
    history: list[str],
    mode: str,
    last_move: str | None = None,
    puzzle_id: int | None = None,
    puzzle_color: str | None = None,
) -> dict:
    outcome = board.outcome(claim_draw=True)
    if outcome is None:
        status = "check" if board.is_check() else "active"
        result = None
    else:
        status = "checkmate" if board.is_checkmate() else "draw"
        result = outcome.result()

    return {
        "fen": board.fen(),
        "turn": "white" if board.turn == chess.WHITE else "black",
        "legalMoves": [move.uci() for move in board.legal_moves],
        "status": status,
        "result": result,
        "lastMove": last_move,
        "history": history,
        "mode": mode,
        "puzzleId": puzzle_id,
        "puzzleColor": puzzle_color,
    }


def _puzzle_metadata(puzzle_id: int) -> tuple[int, str]:
    puzzle = ChessPuzzle.objects.get(pk=puzzle_id)
    board = chess.Board(puzzle.fen)
    return puzzle.pk, "white" if board.turn == chess.WHITE else "black"


def _puzzle_user(request: HttpRequest):
    if request.user.is_authenticated:
        return request.user
    raw_token = request.COOKIES.get("chess_access")
    if not raw_token:
        return None
    try:
        token = AccessToken(raw_token)
        return get_user_model().objects.filter(pk=token["user_id"], is_active=True).first()
    except (TokenError, KeyError):
        return None


def _session_hash(request: HttpRequest) -> str:
    session_key = request.session.session_key
    if session_key is None:
        request.session.create()
        session_key = request.session.session_key
    if session_key is None:
        raise RuntimeError("Django did not create an anonymous puzzle session.")
    return new_anonymous_session_hash(session_key)


def _invalid_session_response(request: HttpRequest) -> JsonResponse:
    request.session.pop(GAME_SESSION_KEY, None)
    return JsonResponse(
        {"error": "Сохранённая партия повреждена. Начните новую партию."},
        status=409,
    )


@require_GET
def current_game(request: HttpRequest) -> JsonResponse:
    try:
        game = _load_game(request)
    except ValueError:
        return _invalid_session_response(request)

    if game is None:
        stored_game = _save_game(request, chess.STARTING_FEN, "game")
        board = chess.Board(stored_game["fen"])
        return JsonResponse(_game_data(board, [], stored_game["mode"]))

    board, history, stored_game = game
    puzzle_id = stored_game["puzzle_id"]
    try:
        puzzle_id, puzzle_color = _puzzle_metadata(puzzle_id) if puzzle_id else (None, None)
    except ChessPuzzle.DoesNotExist:
        return _invalid_session_response(request)
    return JsonResponse(
        _game_data(
            board,
            history,
            stored_game["mode"],
            puzzle_id=puzzle_id,
            puzzle_color=puzzle_color,
        )
    )


@require_POST
def new_game(request: HttpRequest) -> JsonResponse:
    stored_game = _save_game(request, chess.STARTING_FEN, "game")
    board = chess.Board(stored_game["fen"])
    return JsonResponse(_game_data(board, [], stored_game["mode"]))


@require_POST
def start_puzzle(request: HttpRequest) -> JsonResponse:
    user = _puzzle_user(request)
    session_hash = _session_hash(request) if user is None else ""
    try:
        puzzle = get_next_puzzle(user, session_hash)
    except PuzzleGenerationError as exc:
        return JsonResponse({"error": str(exc)}, status=503)
    stored_game = _save_game(request, puzzle.fen, "puzzle", puzzle.pk)
    board = chess.Board(stored_game["fen"])
    color = "white" if board.turn == chess.WHITE else "black"
    return JsonResponse(
        _game_data(
            board,
            [],
            stored_game["mode"],
            puzzle_id=puzzle.pk,
            puzzle_color=color,
        )
    )


@require_POST
def make_move(request: HttpRequest) -> JsonResponse:
    try:
        payload = json.loads(request.body)
    except (JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Ожидается корректный JSON."}, status=400)

    if not isinstance(payload, dict):
        return JsonResponse({"error": "Тело запроса должно быть JSON-объектом."}, status=400)
    if "fen" in payload:
        return JsonResponse(
            {"error": "Позиция партии хранится на сервере и не принимается от клиента."},
            status=400,
        )

    uci = payload.get("move")
    if not isinstance(uci, str):
        return JsonResponse({"error": "Укажите ход move в формате UCI."}, status=400)

    try:
        game = _load_game(request)
    except ValueError:
        return _invalid_session_response(request)
    if game is None:
        return JsonResponse(
            {"error": "Партия не найдена. Обновите страницу и начните заново."},
            status=409,
        )

    board, history, stored_game = game
    try:
        move = chess.Move.from_uci(uci)
    except ValueError:
        return JsonResponse({"error": "Некорректный формат хода."}, status=400)

    if move not in board.legal_moves:
        return JsonResponse({"error": "Этот ход нельзя сделать в данной позиции."}, status=400)
    puzzle = None
    puzzle_color = None
    if stored_game["mode"] == "puzzle":
        try:
            puzzle = ChessPuzzle.objects.get(pk=stored_game["puzzle_id"])
        except ChessPuzzle.DoesNotExist:
            return _invalid_session_response(request)
        puzzle_board = chess.Board(puzzle.fen)
        puzzle_color = "white" if puzzle_board.turn == chess.WHITE else "black"
        if not history and uci not in puzzle.solutions_uci:
            return JsonResponse({"error": "Не тот ход. Попробуйте найти мат."}, status=400)

    san = board.san(move)
    board.push(move)
    stored_game: StoredGame = {
        "fen": stored_game["fen"],
        "moves": stored_game["moves"] + [uci],
        "mode": stored_game["mode"],
        "puzzle_id": stored_game["puzzle_id"],
    }
    request.session[GAME_SESSION_KEY] = stored_game
    if puzzle is not None and board.is_checkmate():
        user = _puzzle_user(request)
        session_hash = _session_hash(request) if user is None else ""
        mark_puzzle_solved(user, session_hash, puzzle.pk)
    response = _game_data(
        board,
        history + [san],
        stored_game["mode"],
        last_move=san,
        puzzle_id=stored_game["puzzle_id"],
        puzzle_color=puzzle_color,
    )
    response["lastMoveUci"] = uci
    return JsonResponse(response)
