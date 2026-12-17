import json

from django.test import TestCase
from django.urls import reverse


class ChessSiteTests(TestCase):
    def test_homepage_renders_chess_site(self):
        response = self.client.get(reverse("home"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Шахматы")
        self.assertContains(response, "chess-board")

    def test_new_game_returns_initial_legal_moves(self):
        response = self.client.get(reverse("new-game"))
        data = response.json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(data["turn"], "white")
        self.assertEqual(len(data["legalMoves"]), 20)
        self.assertEqual(data["status"], "active")

    def test_move_updates_position_and_notation(self):
        start = self.client.get(reverse("new-game")).json()
        response = self.client.post(
            reverse("make-move"),
            data=json.dumps({"fen": start["fen"], "move": "e2e4"}),
            content_type="application/json",
        )
        data = response.json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(data["lastMove"], "e4")
        self.assertEqual(data["turn"], "black")
        self.assertNotEqual(data["fen"], start["fen"])

    def test_illegal_move_is_rejected(self):
        start = self.client.get(reverse("new-game")).json()
        response = self.client.post(
            reverse("make-move"),
            data=json.dumps({"fen": start["fen"], "move": "e2e5"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())

    def test_invalid_position_is_rejected(self):
        response = self.client.post(
            reverse("make-move"),
            data=json.dumps({"fen": "not a position", "move": "e2e4"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())

    def test_checkmate_move_finishes_puzzle(self):
        response = self.client.post(
            reverse("make-move"),
            data=json.dumps(
                {
                    "fen": "rnbqkbnr/pppp1p1p/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2",
                    "move": "d8h4",
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "checkmate")
        self.assertEqual(response.json()["lastMove"], "Qh4#")

    def test_malformed_json_is_rejected(self):
        response = self.client.post(
            reverse("make-move"),
            data="{",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)

    def test_homepage_sets_csrf_cookie_for_move_requests(self):
        response = self.client.get(reverse("home"))

        self.assertIn("csrftoken", response.cookies)
