import hashlib
import secrets

import chess
from django.db import IntegrityError, transaction
from django.utils import timezone

from chess_app.models import ChessPuzzle, PuzzleAttempt

MAX_GENERATION_GAMES = 32
MAX_PLIES_PER_GAME = 100
MAX_PUZZLE_SELECTIONS = 24
random_source = secrets.SystemRandom()


class PuzzleGenerationError(Exception):
    pass


def _generate_mate_in_one():
    for _ in range(MAX_GENERATION_GAMES):
        board = chess.Board()
        for ply in range(MAX_PLIES_PER_GAME):
            if ply >= 10:
                solutions = []
                for move in list(board.legal_moves):
                    board.push(move)
                    if board.is_checkmate():
                        solutions.append(move.uci())
                    board.pop()
                if solutions:
                    fen = board.fen()
                    position_hash = hashlib.sha256(board.epd().encode()).hexdigest()
                    puzzle, _ = ChessPuzzle.objects.get_or_create(
                        position_hash=position_hash,
                        defaults={"fen": fen, "solutions_uci": solutions},
                    )
                    return puzzle

            moves = list(board.legal_moves)
            if not moves:
                break
            board.push(random_source.choice(moves))
    raise PuzzleGenerationError("Could not generate a fresh mate-in-one puzzle.")


def _unseen_puzzles(user, session_hash):
    puzzles = ChessPuzzle.objects.all()
    if user is not None and user.is_authenticated:
        seen_ids = PuzzleAttempt.objects.filter(user=user).values("puzzle_id")
    else:
        seen_ids = PuzzleAttempt.objects.filter(
            user__isnull=True,
            session_hash=session_hash,
        ).values("puzzle_id")
    return puzzles.exclude(pk__in=seen_ids)


def get_next_puzzle(user=None, session_hash=""):
    if (user is None or not user.is_authenticated) and not session_hash:
        raise ValueError("Anonymous puzzle sessions require a session hash.")

    for _ in range(MAX_PUZZLE_SELECTIONS):
        puzzle = _unseen_puzzles(user, session_hash).order_by("?").first()
        if puzzle is None:
            puzzle = _generate_mate_in_one()

        try:
            with transaction.atomic():
                PuzzleAttempt.objects.create(
                    user=user if user is not None and user.is_authenticated else None,
                    session_hash="" if user is not None and user.is_authenticated else session_hash,
                    puzzle=puzzle,
                )
        except IntegrityError:
            continue
        return puzzle
    raise PuzzleGenerationError("Could not select an unseen chess puzzle.")


def mark_puzzle_solved(user, session_hash, puzzle_id):
    attempts = PuzzleAttempt.objects.filter(puzzle_id=puzzle_id, solved=False)
    if user is not None and user.is_authenticated:
        attempts = attempts.filter(user=user)
    else:
        attempts = attempts.filter(user__isnull=True, session_hash=session_hash)
    attempts.update(solved=True, solved_at=timezone.now())


def new_anonymous_session_hash(session_key):
    return hashlib.sha256(session_key.encode()).hexdigest()
