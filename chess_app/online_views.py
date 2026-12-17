import redis
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from chess_app.models import OnlineGame, PlayerProfile
from chess_app.online_services import (
    cancel_matchmaking,
    game_snapshot,
    matchmaking_status,
    queue_for_match,
)


class MatchmakingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            result = queue_for_match(request.user)
        except redis.RedisError:
            return Response(
                {"detail": "Online matchmaking is temporarily unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(result, status=status.HTTP_200_OK)

    def get(self, request):
        try:
            result = matchmaking_status(request.user)
        except redis.RedisError:
            return Response(
                {"detail": "Online matchmaking is temporarily unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(result)

    def delete(self, request):
        try:
            cancel_matchmaking(request.user)
        except redis.RedisError:
            return Response(
                {"detail": "Online matchmaking is temporarily unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class CurrentOnlineGameView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        game = (
            OnlineGame.objects.filter(status=OnlineGame.Status.ACTIVE)
            .filter(white_player=request.user)
            .select_related("white_player__chess_profile", "black_player__chess_profile")
            .first()
        )
        if game is None:
            game = (
                OnlineGame.objects.filter(status=OnlineGame.Status.ACTIVE)
                .filter(black_player=request.user)
                .select_related("white_player__chess_profile", "black_player__chess_profile")
                .first()
            )
        if game is None:
            return Response({"status": "idle"})
        return Response({"status": "matched", "game": game_snapshot(game, request.user.pk)})


class LeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        entries = (
            PlayerProfile.objects.select_related("user")
            .filter(games_played__gt=0)
            .order_by("-rating", "user__username")[:50]
        )
        return Response(
            [
                {
                    "rank": rank,
                    "username": profile.user.get_username(),
                    "rating": profile.rating,
                    "gamesPlayed": profile.games_played,
                    "wins": profile.wins,
                    "draws": profile.draws,
                    "losses": profile.losses,
                }
                for rank, profile in enumerate(entries, start=1)
            ]
        )
