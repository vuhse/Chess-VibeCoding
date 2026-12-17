import json
from json import JSONDecodeError

import chess
from django.http import HttpRequest, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST


@ensure_csrf_cookie
def home(request: HttpRequest):
    return render(request, "chess_app/home.html")


def _game_data(board: chess.Board, last_move: str | None = None) -> dict:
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
    }


@require_GET
def new_game(_: HttpRequest) -> JsonResponse:
    return JsonResponse(_game_data(chess.Board()))


@require_POST
def make_move(request: HttpRequest) -> JsonResponse:
    try:
        payload = json.loads(request.body)
    except (JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Ожидается корректный JSON."}, status=400)

    if not isinstance(payload, dict):
        return JsonResponse({"error": "Тело запроса должно быть JSON-объектом."}, status=400)

    fen = payload.get("fen")
    uci = payload.get("move")
    if not isinstance(fen, str) or not isinstance(uci, str):
        return JsonResponse(
            {"error": "Укажите позицию fen и ход move в формате UCI."},
            status=400,
        )

    try:
        board = chess.Board(fen)
    except ValueError:
        return JsonResponse({"error": "Некорректная шахматная позиция."}, status=400)

    try:
        move = chess.Move.from_uci(uci)
    except ValueError:
        return JsonResponse({"error": "Некорректный формат хода."}, status=400)

    if move not in board.legal_moves:
        return JsonResponse({"error": "Этот ход нельзя сделать в данной позиции."}, status=400)

    san = board.san(move)
    board.push(move)
    response = _game_data(board, last_move=san)
    response["lastMoveUci"] = uci
    return JsonResponse(response)
