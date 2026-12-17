from django.conf import settings
from django.db import models
from django.db.models import Q


class PlayerProfile(models.Model):
    class Language(models.TextChoices):
        ENGLISH = "en", "English"
        RUSSIAN = "ru", "Русский"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chess_profile",
    )
    rating = models.PositiveIntegerField(default=1200)
    language = models.CharField(max_length=2, choices=Language.choices, default=Language.RUSSIAN)
    games_played = models.PositiveIntegerField(default=0)
    wins = models.PositiveIntegerField(default=0)
    losses = models.PositiveIntegerField(default=0)
    draws = models.PositiveIntegerField(default=0)

    def __str__(self) -> str:
        return f"{self.user.get_username()} ({self.rating})"


class OnlineGame(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        FINISHED = "finished", "Finished"

    class Result(models.TextChoices):
        WHITE_WINS = "1-0", "White wins"
        BLACK_WINS = "0-1", "Black wins"
        DRAW = "1/2-1/2", "Draw"

    white_player = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="online_games_as_white",
    )
    black_player = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="online_games_as_black",
    )
    fen = models.TextField(default="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
    moves = models.JSONField(default=list)
    status = models.CharField(max_length=8, choices=Status.choices, default=Status.ACTIVE)
    result = models.CharField(max_length=7, choices=Result.choices, blank=True)
    white_rating_before = models.PositiveIntegerField(default=1200)
    black_rating_before = models.PositiveIntegerField(default=1200)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.white_player} vs {self.black_player} ({self.status})"


class ChessPuzzle(models.Model):
    fen = models.TextField()
    solutions_uci = models.JSONField(default=list)
    position_hash = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class PuzzleAttempt(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="chess_puzzle_attempts",
    )
    session_hash = models.CharField(max_length=64, blank=True)
    puzzle = models.ForeignKey(
        ChessPuzzle,
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    solved = models.BooleanField(default=False)
    attempted_at = models.DateTimeField(auto_now_add=True)
    solved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "puzzle"],
                condition=Q(user__isnull=False),
                name="unique_user_chess_puzzle_attempt",
            ),
            models.UniqueConstraint(
                fields=["session_hash", "puzzle"],
                condition=Q(user__isnull=True),
                name="unique_session_chess_puzzle_attempt",
            ),
        ]
