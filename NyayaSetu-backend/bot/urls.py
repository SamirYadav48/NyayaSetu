# bot/urls.py
from django.urls import path
from .views import AskBotView, BotStatusView, QueryHistoryView, UploadLegalDocumentView

urlpatterns = [
    path('ask/', AskBotView.as_view()),
    path('status/', BotStatusView.as_view()),
    path('history/', QueryHistoryView.as_view()),
    path('documents/', UploadLegalDocumentView.as_view()),
]