from django.urls import path

from chess_app import views

urlpatterns = [
    path("", views.home, name="home"),
    path("api/game/new/", views.new_game, name="new-game"),
    path("api/game/move/", views.make_move, name="make-move"),
]
