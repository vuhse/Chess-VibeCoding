from django.urls import include, path

urlpatterns = [
    path("", include("chess_app.urls")),
]
