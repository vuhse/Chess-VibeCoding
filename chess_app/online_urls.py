from django.urls import path

from chess_app import online_views

urlpatterns = [
    path("matchmaking/", online_views.MatchmakingView.as_view(), name="matchmaking"),
    path("game/current/", online_views.CurrentOnlineGameView.as_view(), name="current-online-game"),
    path("leaderboard/", online_views.LeaderboardView.as_view(), name="leaderboard"),
]
