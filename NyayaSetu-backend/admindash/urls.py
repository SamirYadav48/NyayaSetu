# admindash/urls.py
from django.urls import path
from .views import (
    DashboardStatsView, UserListView, UserDetailView,
    ResetUserPasswordView, FAQListView, FAQDetailView,
    AccessLogsView, AdminProfileView, AdminChangePasswordView,
    AdminListView,
)

urlpatterns = [
    path('stats/', DashboardStatsView.as_view()),
    path('users/', UserListView.as_view()),
    path('users/<int:user_id>/', UserDetailView.as_view()),
    path('users/<int:user_id>/reset-password/', ResetUserPasswordView.as_view()),
    path('faqs/', FAQListView.as_view()),
    path('faqs/<int:faq_id>/', FAQDetailView.as_view()),
    path('logs/', AccessLogsView.as_view()),
    path('profile/', AdminProfileView.as_view()),
    path('profile/change-password/', AdminChangePasswordView.as_view()),
    path('admins/', AdminListView.as_view()),
]