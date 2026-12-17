from django.urls import path

from chess_app.consumers import ChessGameConsumer

websocket_urlpatterns = [
    path("ws/games/<int:game_id>/", ChessGameConsumer.as_asgi()),
]
