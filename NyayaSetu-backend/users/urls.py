from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView, ProfileView,
    VerifyEmailView, ResendVerificationView,
    ForgotPasswordView, ResetPasswordView,
    ForgotPasswordOTPView, VerifyResetOTPView, ResetPasswordOTPView,
)

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', LoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('profile/', ProfileView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view()),
    path('verify-email/<uuid:token>/', VerifyEmailView.as_view()),
    path('resend-verification/', ResendVerificationView.as_view()),
    path('forgot-password/', ForgotPasswordView.as_view()),
    path('reset-password/<uuid:token>/', ResetPasswordView.as_view()),
    path('forgot-password-otp/', ForgotPasswordOTPView.as_view()),
    path('verify-reset-otp/', VerifyResetOTPView.as_view()),
    path('reset-password-otp/', ResetPasswordOTPView.as_view()),
]