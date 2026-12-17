import redis
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from chess_app.models import OnlineGame
from chess_app.online_services import (
    _game_group_name,
    apply_online_move,
    game_snapshot,
    resign_online_game,
)


class ChessGameConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope["user"]
        if not user.is_authenticated:
            await self.close(code=4401)
            return

        self.game_id = self.scope["url_route"]["kwargs"]["game_id"]
        self.group_name = _game_group_name(self.game_id)
        game_state = await self.get_game_state(self.game_id, user.pk)
        if game_state is None:
            await self.close(code=4404)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({"type": "game_state", "game": game_state})

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            await self.send_error("Send a JSON object.")
            return

        action = content.get("action")
        try:
            if action == "move":
                move = content.get("move")
                if not isinstance(move, str):
                    await self.send_error("A UCI move is required.")
                    return
                game_state, error = await database_sync_to_async(apply_online_move)(
                    self.game_id,
                    self.scope["user"].pk,
                    move,
                )
            elif action == "resign":
                game_state, error = await database_sync_to_async(resign_online_game)(
                    self.game_id,
                    self.scope["user"].pk,
                )
            else:
                await self.send_error("Unsupported game action.")
                return
        except redis.RedisError:
            await self.send_error("The online game service is temporarily unavailable.")
            return

        if error:
            await self.send_error(error)
            return
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "game.broadcast", "game": game_state},
        )

    async def game_broadcast(self, event):
        await self.send_json({"type": "game_state", "game": event["game"]})

    async def send_error(self, message):
        await self.send_json({"type": "error", "message": message})

    @database_sync_to_async
    def get_game_state(self, game_id, user_id):
        game = (
            OnlineGame.objects.filter(pk=game_id)
            .filter(white_player_id=user_id)
            .select_related("white_player__chess_profile", "black_player__chess_profile")
            .first()
        )
        if game is None:
            game = (
                OnlineGame.objects.filter(pk=game_id)
                .filter(black_player_id=user_id)
                .select_related("white_player__chess_profile", "black_player__chess_profile")
                .first()
            )
        return game_snapshot(game, user_id) if game else None
