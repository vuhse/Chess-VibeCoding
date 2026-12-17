import json

import chess
from django.test import Client, TestCase
from django.urls import reverse

from chess_app.views import PUZZLE_FEN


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
        response = self.post_move("d8h4", fen=PUZZLE_FEN)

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
        self.assertEqual(chess.Board(result["fen"]).piece_at(chess.A8), chess.Piece(chess.KNIGHT, chess.WHITE))

    def test_puzzle_is_loaded_on_server_and_checkmate_is_reported(self):
        start = self.client.post(reverse("start-puzzle")).json()
        response = self.post_move("d8h4")
        result = response.json()

        self.assertEqual(start["mode"], "puzzle")
        self.assertEqual(start["turn"], "black")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(result["status"], "checkmate")
        self.assertEqual(result["lastMove"], "Qh4#")

    def test_puzzle_rejects_legal_but_incorrect_move(self):
        self.client.post(reverse("start-puzzle"))
        response = self.post_move("g8f6")

        self.assertEqual(response.status_code, 400)
        self.assertIn("Попробуйте найти мат", response.json()["error"])
        self.assertEqual(self.client.get(reverse("current-game")).json()["mode"], "puzzle")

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

    def test_malformed_json_is_rejected(self):
        self.client.get(reverse("current-game"))
        response = self.client.post(
            reverse("make-move"),
            data="{",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
