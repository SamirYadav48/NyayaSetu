# users/views.py
import random
import uuid
from django.core.cache import cache
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .serializers import RegisterSerializer, UserSerializer


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            user.is_active = False
            user.save()

            if user.email:
                verification_link = f"http://localhost:8000/api/auth/verify-email/{user.email_verification_token}/"
                send_mail(
                    subject='Verify your NyayaSetu account',
                    message=f'''Namaste {user.full_name}!

Welcome to NyayaSetu — your legal assistant.

Please verify your email by clicking the link below:

{verification_link}

This link expires in 24 hours.

NyayaSetu Team''',
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )

            return Response({
                'message': 'Account created! Please check your email to verify your account.',
                'email': user.email,
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        from admindash.models import UserAccessLog

        email_or_phone = request.data.get('emailOrPhone', '').strip()
        password = request.data.get('password', '').strip()

        if not email_or_phone or not password:
            return Response(
                {'error': 'Email/phone and password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = None
        if '@' in email_or_phone:
            user = User.objects.filter(email=email_or_phone).first()
        else:
            user = User.objects.filter(phone=email_or_phone).first()

        if not user or not user.check_password(password):
            if user:
                UserAccessLog.objects.create(
                    user=user,
                    action='failed_login',
                    ip_address=request.META.get('REMOTE_ADDR'),
                    details='Invalid credentials'
                )
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_staff:
            if user.email and not user.email_verified:
                return Response({
                    'error': 'Please verify your email before logging in.',
                    'email_not_verified': True,
                    'email': user.email
                }, status=status.HTTP_403_FORBIDDEN)

        if not user.is_active:
            return Response(
                {'error': 'Account is inactive. Please contact support.'},
                status=status.HTTP_403_FORBIDDEN
            )

        refresh = RefreshToken.for_user(user)

        UserAccessLog.objects.create(
            user=user,
            action='login',
            ip_address=request.META.get('REMOTE_ADDR'),
            details='Successful login'
        )

        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id': user.id,
                'email': user.email,
                'full_name': user.full_name,
                'province': user.province,
                'preferred_language': user.preferred_language,
                'role': user.role,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
            }
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from admindash.models import UserAccessLog
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()

            UserAccessLog.objects.create(
                user=request.user,
                action='logout',
                ip_address=request.META.get('REMOTE_ADDR'),
                details='User logged out'
            )

            return Response({'message': 'Logged out successfully'})
        except Exception:
            return Response(
                {'error': 'Invalid token'},
                status=status.HTTP_400_BAD_REQUEST
            )


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        serializer = UserSerializer(
            request.user, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, token):
        try:
            user = User.objects.get(email_verification_token=token)

            if user.email_verified:
                return Response({'message': 'Email already verified. Please login.'})

            if not user.is_verification_token_valid():
                return Response({
                    'error': 'Verification link has expired. Please request a new one.'
                }, status=status.HTTP_400_BAD_REQUEST)

            user.email_verified = True
            user.is_active = True
            user.save()

            return Response({
                'message': 'Email verified successfully! You can now login to NyayaSetu.'
            })

        except User.DoesNotExist:
            return Response({
                'error': 'Invalid verification link.'
            }, status=status.HTTP_400_BAD_REQUEST)


class ResendVerificationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()

        if not email:
            return Response(
                {'error': 'Email is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)

            if user.email_verified:
                return Response({'message': 'Email is already verified. Please login.'})

            user.email_verification_token = uuid.uuid4()
            user.token_created_at = timezone.now()
            user.save()

            verification_link = f"http://localhost:8000/api/auth/verify-email/{user.email_verification_token}/"

            send_mail(
                subject='Verify your NyayaSetu account',
                message=f'''Namaste {user.full_name}!

Here is your new verification link:

{verification_link}

This link expires in 24 hours.

NyayaSetu Team''',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

            return Response({'message': 'Verification email resent! Please check your inbox.'})

        except User.DoesNotExist:
            return Response(
                {'error': 'No account found with this email.'},
                status=status.HTTP_404_NOT_FOUND
            )


class ForgotPasswordView(APIView):
    """Original link-based forgot password — kept for backwards compatibility"""
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()

        if not email:
            return Response(
                {'error': 'Email is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)

            user.reset_token = uuid.uuid4()
            user.reset_token_created_at = timezone.now()
            user.save()

            reset_link = f"http://localhost:8000/api/auth/reset-password/{user.reset_token}/"

            send_mail(
                subject='Reset your NyayaSetu password',
                message=f'''Namaste {user.full_name}!

We received a request to reset your NyayaSetu password.

Click the link below to set a new password:

{reset_link}

This link expires in 1 hour.

If you did not request this, please ignore this email.

NyayaSetu Team''',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

            return Response({
                'message': 'Password reset email sent! Please check your inbox.'
            })

        except User.DoesNotExist:
            return Response({
                'message': 'If an account exists with this email, a reset link has been sent.'
            })


class ResetPasswordView(APIView):
    """Original link-based reset — kept for backwards compatibility"""
    permission_classes = [AllowAny]

    def post(self, request, token):
        new_password = request.data.get('new_password', '').strip()
        confirm_password = request.data.get('confirm_password', '').strip()

        if not new_password or not confirm_password:
            return Response(
                {'error': 'Both password fields are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_password != confirm_password:
            return Response(
                {'error': 'Passwords do not match'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(new_password) < 8:
            return Response(
                {'error': 'Password must be at least 8 characters long'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(reset_token=token)

            if not user.is_reset_token_valid():
                return Response({
                    'error': 'Reset link has expired. Please request a new one.'
                }, status=status.HTTP_400_BAD_REQUEST)

            user.set_password(new_password)
            user.reset_token = None
            user.reset_token_created_at = None
            user.save()

            return Response({
                'message': 'Password reset successful! You can now login with your new password.'
            })

        except User.DoesNotExist:
            return Response({
                'error': 'Invalid or expired reset link.'
            }, status=status.HTTP_400_BAD_REQUEST)


# ── NEW: OTP-based in-app password reset ──────────────────────────────────────

class ForgotPasswordOTPView(APIView):
    """
    Step 1: User enters email → sends 6-digit OTP to their email.
    OTP stored in Django cache for 10 minutes.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()

        if not email:
            return Response(
                {'error': 'Email is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Don't reveal if email exists for security
            return Response({
                'message': 'If an account exists with this email, a code has been sent.'
            })

        # Generate 6-digit OTP
        otp = str(random.randint(100000, 999999))

        # Store in cache for 10 minutes
        cache.set(f'reset_otp_{email}', otp, timeout=600)

        # Send OTP email
        send_mail(
            subject='Your NyayaSetu Password Reset Code',
            message=f'''Namaste {user.full_name}!

Your password reset code is:

{otp}

This code expires in 10 minutes.

If you did not request this, please ignore this email.

NyayaSetu Team''',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response({
            'message': 'A 6-digit code has been sent to your email.'
        })


class VerifyResetOTPView(APIView):
    """
    Step 2: User enters the 6-digit OTP → verify it.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        otp = request.data.get('otp', '').strip()

        if not email or not otp:
            return Response(
                {'error': 'Email and OTP are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        stored_otp = cache.get(f'reset_otp_{email}')

        if not stored_otp:
            return Response(
                {'error': 'Code has expired. Please request a new one.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if stored_otp != otp:
            return Response(
                {'error': 'Invalid code. Please check and try again.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Mark as verified for 10 more minutes
        cache.set(f'reset_verified_{email}', True, timeout=600)

        return Response({'message': 'Code verified successfully.'})


class ResetPasswordOTPView(APIView):
    """
    Step 3: User enters new password → reset it.
    Only works if OTP was verified in Step 2.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        otp = request.data.get('otp', '').strip()
        new_password = request.data.get('new_password', '').strip()
        confirm_password = request.data.get('confirm_password', '').strip()

        if not all([email, otp, new_password, confirm_password]):
            return Response(
                {'error': 'All fields are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_password != confirm_password:
            return Response(
                {'error': 'Passwords do not match'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(new_password) < 8:
            return Response(
                {'error': 'Password must be at least 8 characters long'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify OTP is still valid and was verified
        stored_otp = cache.get(f'reset_otp_{email}')
        verified = cache.get(f'reset_verified_{email}')

        if not stored_otp or not verified or stored_otp != otp:
            return Response(
                {'error': 'Session expired. Please start over.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Reset password
        user.set_password(new_password)
        user.save()

        # Clear OTP from cache
        cache.delete(f'reset_otp_{email}')
        cache.delete(f'reset_verified_{email}')

        return Response({
            'message': 'Password reset successful! You can now login with your new password.'
        })