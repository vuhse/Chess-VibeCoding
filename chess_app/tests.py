import json
import hashlib
from unittest.mock import patch

import chess
import fakeredis
from asgiref.testing import ApplicationCommunicator
from channels.auth import AuthMiddlewareStack
from channels.db import database_sync_to_async
from channels.routing import URLRouter
from django.contrib.auth import get_user_model
from django.test import Client, TestCase, TransactionTestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from chess_app.models import ChessPuzzle, OnlineGame, PlayerProfile, PuzzleAttempt
from chess_app.online_services import (
    apply_online_move,
    matchmaking_status,
    queue_for_match,
    resign_online_game,
)
from chess_app.puzzle_services import get_next_puzzle
from chess_app.routing import websocket_urlpatterns
from chess_app.ws_auth import JWTWebSocketMiddleware


class ChessSiteTests(TestCase):
    def post_move(self, move: str, **extra_data):
        return self.client.post(
            reverse("make-move"),
            data=json.dumps({"move": move, **extra_data}),
            content_type="application/json",
        )

    def test_homepage_renders_chess_site_and_sets_csrf_cookie(self):
        response = self.client.get(reverse("home"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Шахматы")
        self.assertContains(response, "chess-board")
        self.assertContains(response, "promotion-dialog")
        self.assertIn("csrftoken", response.cookies)

    def test_current_game_creates_session_game(self):
        response = self.client.get(reverse("current-game"))
        data = response.json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(data["turn"], "white")
        self.assertEqual(len(data["legalMoves"]), 20)
        self.assertEqual(data["history"], [])
        self.assertEqual(data["mode"], "game")

    def test_move_is_saved_and_restored_from_session(self):
        self.client.get(reverse("current-game"))
        response = self.post_move("e2e4")
        after_move = response.json()
        restored_game = self.client.get(reverse("current-game")).json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(after_move["lastMove"], "e4")
        self.assertEqual(after_move["turn"], "black")
        self.assertEqual(after_move["history"], ["e4"])
        self.assertEqual(restored_game["fen"], after_move["fen"])
        self.assertEqual(restored_game["history"], ["e4"])

    def test_move_without_game_returns_conflict(self):
        response = self.post_move("e2e4")

        self.assertEqual(response.status_code, 409)
        self.assertIn("error", response.json())

    def test_client_cannot_replace_the_server_position(self):
        self.client.get(reverse("current-game"))
        response = self.post_move("d8h4", fen="rnbqkbnr/8/8/8/8/8/8/RNBQKBNR w KQkq - 0 1")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.get(reverse("current-game")).json()["turn"], "white")

    def test_illegal_move_is_rejected_without_changing_position(self):
        initial = self.client.get(reverse("current-game")).json()
        response = self.post_move("e2e5")

        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())
        self.assertEqual(self.client.get(reverse("current-game")).json()["fen"], initial["fen"])

    def test_selected_promotion_piece_is_preserved(self):
        session = self.client.session
        session["chess_game"] = {
            "fen": "7k/P7/8/8/8/8/8/7K w - - 0 1",
            "moves": [],
            "mode": "game",
        }
        session.save()
        start = self.client.get(reverse("current-game")).json()

        response = self.post_move("a7a8n")
        result = response.json()

        self.assertCountEqual(
            [move for move in start["legalMoves"] if move.startswith("a7a8")],
            ["a7a8q", "a7a8r", "a7a8b", "a7a8n"],
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(result["lastMove"], "a8=N")
        self.assertEqual(
            chess.Board(result["fen"]).piece_at(chess.A8),
            chess.Piece(chess.KNIGHT, chess.WHITE),
        )

    def test_puzzle_is_loaded_on_server_and_checkmate_is_reported(self):
        puzzle = self.create_known_puzzle()
        start = self.client.post(reverse("start-puzzle")).json()
        solution = puzzle.solutions_uci[0]
        response = self.post_move(solution)
        result = response.json()

        self.assertEqual(start["mode"], "puzzle")
        self.assertEqual(start["turn"], "black")
        self.assertEqual(start["puzzleId"], puzzle.pk)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(result["status"], "checkmate")
        self.assertEqual(result["lastMove"], "Qh4#")
        attempt = PuzzleAttempt.objects.get(puzzle=puzzle)
        self.assertTrue(attempt.solved)

    def test_puzzle_rejects_legal_but_incorrect_move(self):
        self.create_known_puzzle()
        self.client.post(reverse("start-puzzle"))
        response = self.post_move("g8f6")

        self.assertEqual(response.status_code, 400)
        self.assertIn("Попробуйте найти мат", response.json()["error"])
        self.assertEqual(self.client.get(reverse("current-game")).json()["mode"], "puzzle")

    def test_generated_puzzles_have_legal_mate_solutions_and_do_not_repeat(self):
        session_hash = "anonymous-session-hash"
        first = get_next_puzzle(session_hash=session_hash)
        second = get_next_puzzle(session_hash=session_hash)

        self.assertNotEqual(first.pk, second.pk)
        for puzzle in (first, second):
            board = chess.Board(puzzle.fen)
            self.assertTrue(board.is_valid())
            self.assertTrue(puzzle.solutions_uci)
            for uci in puzzle.solutions_uci:
                move = chess.Move.from_uci(uci)
                self.assertIn(move, board.legal_moves)
                board.push(move)
                self.assertTrue(board.is_checkmate())
                board.pop()

    def test_jwt_player_gets_distinct_puzzles_across_new_sessions(self):
        user = get_user_model().objects.create_user(
            username="puzzle-player",
            password="StrongPass!234",
        )
        access_token = str(RefreshToken.for_user(user).access_token)
        first_client = Client()
        second_client = Client()
        first_client.cookies["chess_access"] = access_token
        second_client.cookies["chess_access"] = access_token

        first = first_client.post(reverse("start-puzzle")).json()
        second = second_client.post(reverse("start-puzzle")).json()

        self.assertNotEqual(first["puzzleId"], second["puzzleId"])
        self.assertEqual(PuzzleAttempt.objects.filter(user=user).count(), 2)

    def test_invalid_saved_game_returns_conflict_and_is_cleared(self):
        session = self.client.session
        session["chess_game"] = {"fen": "invalid", "moves": [], "mode": "game"}
        session.save()

        response = self.client.get(reverse("current-game"))

        self.assertEqual(response.status_code, 409)
        self.assertNotIn("chess_game", self.client.session)

    def test_move_endpoint_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.get(reverse("home"))
        token = client.cookies["csrftoken"].value

        rejected = client.post(
            reverse("new-game"),
            data="{}",
            content_type="application/json",
        )
        accepted = client.post(
            reverse("new-game"),
            data="{}",
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(rejected.status_code, 403)
        self.assertEqual(accepted.status_code, 200)

    def create_known_puzzle(self):
        fen = "rnbqkbnr/pppp1p1p/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2"
        return ChessPuzzle.objects.create(
            fen=fen,
            solutions_uci=["d8h4"],
            position_hash=hashlib.sha256(fen.encode()).hexdigest(),
        )

    def test_malformed_json_is_rejected(self):
        self.client.get(reverse("current-game"))
        response = self.client.post(
            reverse("make-move"),
            data="{",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)


class AuthenticationTests(TestCase):
    registration_data = {
        "username": "chess-player",
        "email": "player@example.com",
        "password": "StrongPass!234",
    }

    def register(self, client=None, **overrides):
        return (client or self.client).post(
            reverse("auth-register"),
            data=json.dumps({**self.registration_data, **overrides}),
            content_type="application/json",
        )

    def test_registration_creates_profile_and_http_only_jwt_cookies(self):
        response = self.register()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["username"], self.registration_data["username"])
        self.assertEqual(response.json()["rating"], 1200)
        self.assertTrue(PlayerProfile.objects.filter(user__username="chess-player").exists())
        self.assertTrue(response.cookies["chess_access"]["httponly"])
        self.assertTrue(response.cookies["chess_refresh"]["httponly"])
        self.assertNotIn("access", response.json())
        self.assertNotIn("refresh", response.json())

    def test_email_login_sets_jwt_cookies_and_profile_endpoint_uses_them(self):
        self.register()

        response = self.client.post(
            reverse("auth-login"),
            data=json.dumps(
                {"identifier": "PLAYER@example.com", "password": self.registration_data["password"]}
            ),
            content_type="application/json",
        )
        profile = self.client.get(reverse("auth-me"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.json()["email"], self.registration_data["email"])

    def test_profile_language_can_be_changed_and_invalid_values_are_rejected(self):
        self.register()

        updated = self.client.patch(
            reverse("auth-me"),
            data=json.dumps({"language": "en"}),
            content_type="application/json",
        )
        rejected = self.client.patch(
            reverse("auth-me"),
            data=json.dumps({"language": "fr"}),
            content_type="application/json",
        )

        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["language"], "en")
        self.assertEqual(rejected.status_code, 400)
        self.assertEqual(
            PlayerProfile.objects.get(user__username=self.registration_data["username"]).language,
            "en",
        )

    def test_invalid_password_does_not_authenticate(self):
        self.register()

        response = self.client.post(
            reverse("auth-login"),
            data=json.dumps({"identifier": "chess-player", "password": "incorrect"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertNotIn("chess_access", response.cookies)

    def test_registration_rejects_case_insensitive_duplicate_email(self):
        self.register()

        response = self.register(email="PLAYER@example.com", username="another-player")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())

    def test_refresh_rotates_and_blacklists_previous_refresh_token(self):
        registration = self.register()
        old_refresh = registration.cookies["chess_refresh"].value
        self.client.cookies["chess_refresh"] = old_refresh

        response = self.client.post(reverse("auth-refresh"), data="{}", content_type="application/json")
        replay_client = Client()
        replay_client.cookies["chess_refresh"] = old_refresh
        replay = replay_client.post(
            reverse("auth-refresh"),
            data="{}",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(response.cookies["chess_refresh"].value, old_refresh)
        self.assertEqual(replay.status_code, 401)

    def test_logout_clears_auth_cookies(self):
        self.register()

        response = self.client.post(reverse("auth-logout"), data="{}", content_type="application/json")

        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.cookies["chess_access"].value, "")
        self.assertEqual(response.cookies["chess_refresh"].value, "")

    def test_homepage_explains_google_login_needs_server_configuration(self):
        response = self.client.get(reverse("home"))

        self.assertContains(response, "Вход через Google настраивается администратором")


@override_settings(CHANNEL_LAYERS={"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}})
class OnlineGameTests(TransactionTestCase):
    def setUp(self):
        self.redis_server = fakeredis.FakeServer()
        self.redis_patch = patch(
            "chess_app.online_services.get_redis_client",
            side_effect=lambda: fakeredis.FakeRedis(
                server=self.redis_server,
                decode_responses=True,
            ),
        )
        self.redis_patch.start()
        self.addCleanup(self.redis_patch.stop)
        User = get_user_model()
        self.white_player = User.objects.create_user(
            username="online-white",
            email="white@example.com",
            password="StrongPass!234",
        )
        self.black_player = User.objects.create_user(
            username="online-black",
            email="black@example.com",
            password="StrongPass!234",
        )
        self.white_profile = PlayerProfile.objects.create(user=self.white_player)
        self.black_profile = PlayerProfile.objects.create(user=self.black_player)

    def test_matchmaking_pairs_two_players_and_reconnects_from_database(self):
        waiting = queue_for_match(self.white_player)
        paired = queue_for_match(self.black_player)

        self.assertEqual(waiting["status"], "waiting")
        self.assertEqual(paired["status"], "matched")
        self.assertEqual(paired["game"]["mode"], "online")
        self.assertEqual(paired["game"]["status"], "active")
        self.assertEqual(matchmaking_status(self.white_player)["status"], "matched")

    def test_authenticated_online_api_matches_players_and_lists_rating_data(self):
        white_client = APIClient()
        black_client = APIClient()
        white_client.force_authenticate(self.white_player)
        black_client.force_authenticate(self.black_player)

        waiting = white_client.post("/api/online/matchmaking/", {}, format="json")
        matched = black_client.post("/api/online/matchmaking/", {}, format="json")
        current = white_client.get("/api/online/game/current/")
        leaderboard = white_client.get("/api/online/leaderboard/")

        self.assertEqual(waiting.status_code, 200)
        self.assertEqual(waiting.json()["status"], "waiting")
        self.assertEqual(matched.json()["status"], "matched")
        self.assertEqual(current.json()["game"]["gameId"], matched.json()["game"]["gameId"])
        self.assertEqual(leaderboard.status_code, 200)
        self.assertEqual(leaderboard.json(), [])

    def test_online_game_rejects_illegal_and_out_of_turn_moves(self):
        game = OnlineGame.objects.create(
            white_player=self.white_player,
            black_player=self.black_player,
        )

        illegal, illegal_error = apply_online_move(game.pk, self.white_player.pk, "e2e5")
        wrong_turn, turn_error = apply_online_move(game.pk, self.black_player.pk, "e7e5")

        self.assertIsNone(illegal)
        self.assertIn("not legal", illegal_error)
        self.assertIsNone(wrong_turn)
        self.assertIn("not your turn", turn_error)
        game.refresh_from_db()
        self.assertEqual(game.moves, [])

    def test_checkmate_updates_both_elo_ratings_once(self):
        game = OnlineGame.objects.create(
            white_player=self.white_player,
            black_player=self.black_player,
        )
        for player_id, move in [
            (self.white_player.pk, "f2f3"),
            (self.black_player.pk, "e7e5"),
            (self.white_player.pk, "g2g4"),
            (self.black_player.pk, "d8h4"),
        ]:
            snapshot, error = apply_online_move(game.pk, player_id, move)
            self.assertIsNone(error)

        self.white_profile.refresh_from_db()
        self.black_profile.refresh_from_db()
        self.assertEqual(snapshot["status"], "finished")
        self.assertEqual(snapshot["result"], "0-1")
        self.assertEqual(self.white_profile.rating, 1184)
        self.assertEqual(self.black_profile.rating, 1216)
        self.assertEqual(self.white_profile.losses, 1)
        self.assertEqual(self.black_profile.wins, 1)

    def test_resignation_finishes_the_game_and_changes_rating(self):
        game = OnlineGame.objects.create(
            white_player=self.white_player,
            black_player=self.black_player,
        )

        snapshot, error = resign_online_game(game.pk, self.white_player.pk)

        self.white_profile.refresh_from_db()
        self.black_profile.refresh_from_db()
        self.assertIsNone(error)
        self.assertEqual(snapshot["result"], "0-1")
        self.assertEqual(self.white_profile.games_played, 1)
        self.assertEqual(self.black_profile.games_played, 1)

    async def test_authenticated_jwt_websocket_delivers_validated_game_state(self):
        game_id, access_token = await database_sync_to_async(self.create_game_and_token)()
        application = AuthMiddlewareStack(
            JWTWebSocketMiddleware(URLRouter(websocket_urlpatterns))
        )
        communicator = ApplicationCommunicator(
            application,
            {
                "type": "websocket",
                "path": f"/ws/games/{game_id}/",
                "headers": [(b"cookie", f"chess_access={access_token}".encode())],
                "query_string": b"",
                "subprotocols": [],
                "server": ("testserver", 80),
                "client": ("127.0.0.1", 12345),
                "scheme": "ws",
                "asgi": {"version": "3.0", "spec_version": "2.1"},
            },
        )

        await communicator.send_input({"type": "websocket.connect"})
        connected = await communicator.receive_output(timeout=2)
        self.assertEqual(connected["type"], "websocket.accept")
        initial = await communicator.receive_output(timeout=2)
        self.assertEqual(initial["type"], "websocket.send")
        self.assertEqual(json.loads(initial["text"])["game"]["turn"], "white")
        await communicator.send_input(
            {
                "type": "websocket.receive",
                "text": json.dumps({"action": "move", "move": "e2e4"}),
            }
        )
        update = await communicator.receive_output(timeout=2)
        self.assertEqual(update["type"], "websocket.send")
        game_state = json.loads(update["text"])["game"]
        self.assertEqual(game_state["lastMove"], "e4")
        self.assertEqual(game_state["turn"], "black")
        await communicator.send_input({"type": "websocket.disconnect", "code": 1000})
        await communicator.wait(timeout=2)

    def create_game_and_token(self):
        game = OnlineGame.objects.create(
            white_player=self.white_player,
            black_player=self.black_player,
        )
        return game.pk, str(RefreshToken.for_user(self.white_player).access_token)
