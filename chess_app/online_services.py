import secrets

import chess
import redis
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from chess_app.models import OnlineGame, PlayerProfile

QUEUE_KEY = "chess:matchmaking:waiting"
QUEUE_LOCK_KEY = "chess:matchmaking:lock"
QUEUE_TTL_SECONDS = 120
GAME_TTL_SECONDS = 24 * 60 * 60
ELO_K_FACTOR = 32


def get_redis_client():
    return redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)


def _game_group_name(game_id):
    return f"chess_game_{game_id}"


def _history_for_game(game):
    board = chess.Board()
    history = []
    for uci in game.moves:
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise ValueError("The stored online game contains an illegal move.")
        history.append(board.san(move))
        board.push(move)
    if board.fen() != game.fen:
        raise ValueError("The stored online game position does not match its move history.")
    return history


def game_snapshot(game, user_id):
    board = chess.Board(game.fen)
    if not board.is_valid():
        raise ValueError("The stored online game position is invalid.")
    history = _history_for_game(game)
    return {
        "type": "game",
        "gameId": str(game.pk),
        "fen": board.fen(),
        "turn": "white" if board.turn == chess.WHITE else "black",
        "legalMoves": [move.uci() for move in board.legal_moves],
        "status": "active" if game.status == OnlineGame.Status.ACTIVE else "finished",
        "result": game.result or None,
        "lastMove": history[-1] if history else None,
        "lastMoveUci": game.moves[-1] if game.moves else None,
        "history": history,
        "mode": "online",
        "whitePlayer": {
            "id": game.white_player_id,
            "username": game.white_player.get_username(),
            "rating": game.white_player.chess_profile.rating,
        },
        "blackPlayer": {
            "id": game.black_player_id,
            "username": game.black_player.get_username(),
            "rating": game.black_player.chess_profile.rating,
        },
        "yourColor": (
            "white" if game.white_player_id == user_id else "black"
        ),
    }


def _active_game_for(user_id):
    return (
        OnlineGame.objects.filter(status=OnlineGame.Status.ACTIVE)
        .filter(Q(white_player_id=user_id) | Q(black_player_id=user_id))
        .select_related("white_player__chess_profile", "black_player__chess_profile")
        .first()
    )


def _queue_user_key(user_id):
    return f"chess:matchmaking:user:{user_id}"


def _game_user_key(user_id):
    return f"chess:matchmaking:game:{user_id}"


def _clear_waiting_user(client, user_id):
    client.delete(_queue_user_key(user_id))
    if client.get(QUEUE_KEY) == str(user_id):
        client.delete(QUEUE_KEY)


def queue_for_match(user):
    client = get_redis_client()
    try:
        client.ping()
        with client.lock(QUEUE_LOCK_KEY, timeout=10, blocking_timeout=3):
            active_game = _active_game_for(user.pk)
            if active_game is not None:
                client.set(_game_user_key(user.pk), str(active_game.pk), ex=GAME_TTL_SECONDS)
                return {"status": "matched", "game": game_snapshot(active_game, user.pk)}

            waiting_user_id = client.get(QUEUE_KEY)
            if waiting_user_id and waiting_user_id != str(user.pk):
                waiting_user_is_queued = client.get(_queue_user_key(waiting_user_id))
                waiting_user = (
                    get_user_model().objects.filter(pk=waiting_user_id, is_active=True).first()
                    if waiting_user_is_queued
                    else None
                )
                waiting_user_game = _active_game_for(waiting_user.pk) if waiting_user else None
                if waiting_user and waiting_user_game is None:
                    first, second = secrets.SystemRandom().sample([waiting_user, user], 2)
                    with transaction.atomic():
                        white_profile, _ = PlayerProfile.objects.get_or_create(user=first)
                        black_profile, _ = PlayerProfile.objects.get_or_create(user=second)
                        game = OnlineGame.objects.create(
                            white_player=first,
                            black_player=second,
                            white_rating_before=white_profile.rating,
                            black_rating_before=black_profile.rating,
                        )
                    _clear_waiting_user(client, waiting_user.pk)
                    client.set(_game_user_key(first.pk), str(game.pk), ex=GAME_TTL_SECONDS)
                    client.set(_game_user_key(second.pk), str(game.pk), ex=GAME_TTL_SECONDS)
                    game = OnlineGame.objects.select_related(
                        "white_player__chess_profile",
                        "black_player__chess_profile",
                    ).get(pk=game.pk)
                    return {"status": "matched", "game": game_snapshot(game, user.pk)}

                if waiting_user_id:
                    _clear_waiting_user(client, waiting_user_id)

            client.set(_queue_user_key(user.pk), "waiting", ex=QUEUE_TTL_SECONDS)
            client.set(QUEUE_KEY, str(user.pk), ex=QUEUE_TTL_SECONDS)
            return {"status": "waiting"}
    finally:
        client.close()


def matchmaking_status(user):
    active_game = _active_game_for(user.pk)
    if active_game is not None:
        return {"status": "matched", "game": game_snapshot(active_game, user.pk)}

    client = get_redis_client()
    try:
        client.ping()
        if client.get(_queue_user_key(user.pk)):
            return {"status": "waiting"}
        return {"status": "idle"}
    finally:
        client.close()


def cancel_matchmaking(user):
    client = get_redis_client()
    try:
        client.ping()
        with client.lock(QUEUE_LOCK_KEY, timeout=10, blocking_timeout=3):
            _clear_waiting_user(client, user.pk)
    finally:
        client.close()


def _rating_after_game(rating, opponent_rating, score):
    expected_score = 1 / (1 + 10 ** ((opponent_rating - rating) / 400))
    return max(100, round(rating + ELO_K_FACTOR * (score - expected_score)))


def _finish_game(game, result):
    if game.status != OnlineGame.Status.ACTIVE:
        return
    white_profile = PlayerProfile.objects.select_for_update().get(user_id=game.white_player_id)
    black_profile = PlayerProfile.objects.select_for_update().get(user_id=game.black_player_id)
    white_rating = white_profile.rating
    black_rating = black_profile.rating
    game.white_rating_before = white_rating
    game.black_rating_before = black_rating

    white_score = {"1-0": 1.0, "0-1": 0.0, "1/2-1/2": 0.5}[result]
    black_score = 1.0 - white_score
    white_profile.rating = _rating_after_game(white_rating, black_rating, white_score)
    black_profile.rating = _rating_after_game(black_rating, white_rating, black_score)
    white_profile.games_played += 1
    black_profile.games_played += 1
    if result == OnlineGame.Result.WHITE_WINS:
        white_profile.wins += 1
        black_profile.losses += 1
    elif result == OnlineGame.Result.BLACK_WINS:
        black_profile.wins += 1
        white_profile.losses += 1
    else:
        white_profile.draws += 1
        black_profile.draws += 1
    white_profile.save()
    black_profile.save()

    game.status = OnlineGame.Status.FINISHED
    game.result = result
    game.finished_at = timezone.now()
    game.save(
        update_fields=[
            "status",
            "result",
            "finished_at",
            "updated_at",
            "white_rating_before",
            "black_rating_before",
        ]
    )


def _load_locked_game(game_id, user_id):
    return (
        OnlineGame.objects.select_for_update()
        .select_related("white_player__chess_profile", "black_player__chess_profile")
        .filter(pk=game_id)
        .filter(Q(white_player_id=user_id) | Q(black_player_id=user_id))
        .first()
    )


def apply_online_move(game_id, user_id, move_uci):
    client = get_redis_client()
    try:
        with client.lock(f"chess:game:{game_id}:lock", timeout=10, blocking_timeout=3):
            with transaction.atomic():
                game = _load_locked_game(game_id, user_id)
                if game is None:
                    return None, "Game not found."
                if game.status != OnlineGame.Status.ACTIVE:
                    return None, "This game has already ended."
                board = chess.Board(game.fen)
                expected_player_id = game.white_player_id if board.turn else game.black_player_id
                if expected_player_id != user_id:
                    return None, "It is not your turn."
                try:
                    move = chess.Move.from_uci(move_uci)
                except ValueError:
                    return None, "The move must be valid UCI notation."
                if move not in board.legal_moves:
                    return None, "That move is not legal in this position."

                board.push(move)
                game.fen = board.fen()
                game.moves = [*game.moves, move.uci()]
                outcome = board.outcome(claim_draw=True)
                if outcome is not None:
                    _finish_game(game, outcome.result())
                else:
                    game.save(update_fields=["fen", "moves", "updated_at"])
                game = OnlineGame.objects.select_related(
                    "white_player__chess_profile",
                    "black_player__chess_profile",
                ).get(pk=game.pk)
                return game_snapshot(game, user_id), None
    finally:
        client.close()


def resign_online_game(game_id, user_id):
    client = get_redis_client()
    try:
        with client.lock(f"chess:game:{game_id}:lock", timeout=10, blocking_timeout=3):
            with transaction.atomic():
                game = _load_locked_game(game_id, user_id)
                if game is None:
                    return None, "Game not found."
                if game.status != OnlineGame.Status.ACTIVE:
                    return None, "This game has already ended."
                result = (
                    OnlineGame.Result.BLACK_WINS
                    if game.white_player_id == user_id
                    else OnlineGame.Result.WHITE_WINS
                )
                _finish_game(game, result)
                game = OnlineGame.objects.select_related(
                    "white_player__chess_profile",
                    "black_player__chess_profile",
                ).get(pk=game.pk)
                return game_snapshot(game, user_id), None
    finally:
        client.close()
