# admindash/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from django.utils import timezone
from django.db.models import Count
from django.db.models.functions import TruncDate
from datetime import timedelta

from users.models import User
from bot.models import Query
from .models import FAQ, UserAccessLog

import base64
from django.core.files.base import ContentFile

# ── Helper: Admin only ────────────────────────────
class IsAdminPermission(IsAdminUser):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_staff)
    
class AdminProfileView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request):
        user = request.user
        last_login = UserAccessLog.objects.filter(
            user=user, action='login'
        ).order_by('-created_at').first()

        total_queries = Query.objects.count()
        total_users = User.objects.filter(is_superuser=False).count()

        return Response({
            'id': user.id,
            'email': user.email,
            'full_name': user.full_name,
            'province': user.province,
            'role': 'Super Admin' if user.is_superuser else 'Admin',
            'is_superuser': user.is_superuser,
            'last_login': str(last_login.created_at) if last_login else None,
            'total_queries_managed': total_queries,
            'total_users_managed': total_users,
            'created_at': str(user.created_at),
        })

    def patch(self, request):
        user = request.user
        if 'full_name' in request.data:
            user.full_name = request.data['full_name']
        if 'email' in request.data:
            user.email = request.data['email']
        user.save()
        return Response({'message': 'Profile updated successfully'})


class AdminChangePasswordView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def post(self, request):
        current_password = request.data.get('current_password', '')
        new_password = request.data.get('new_password', '')
        confirm_password = request.data.get('confirm_password', '')

        if not request.user.check_password(current_password):
            return Response({'error': 'Current password is incorrect'}, status=400)

        if new_password != confirm_password:
            return Response({'error': 'Passwords do not match'}, status=400)

        if len(new_password) < 8:
            return Response({'error': 'Password must be at least 8 characters'}, status=400)

        request.user.set_password(new_password)
        request.user.save()
        return Response({'message': 'Password changed successfully'})


class AdminListView(APIView):
    """Super admin only — manage other admins"""
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request):
        if not request.user.is_superuser:
            return Response({'error': 'Super admin only'}, status=403)

        admins = User.objects.filter(is_staff=True)
        return Response([
            {
                'id': a.id,
                'email': a.email,
                'full_name': a.full_name,
                'is_superuser': a.is_superuser,
                'is_active': a.is_active,
                'created_at': str(a.created_at),
            }
            for a in admins
        ])

    def post(self, request):
        """Add new admin"""
        if not request.user.is_superuser:
            return Response({'error': 'Super admin only'}, status=403)

        email = request.data.get('email', '').strip()
        full_name = request.data.get('full_name', '').strip()
        password = request.data.get('password', '').strip()

        if not email or not password:
            return Response({'error': 'Email and password required'}, status=400)

        if User.objects.filter(email=email).exists():
            return Response({'error': 'User with this email already exists'}, status=400)

        admin = User.objects.create_user(
            email=email,
            password=password,
            full_name=full_name,
            is_staff=True,
            is_active=True,
            email_verified=True,
        )

        return Response({
            'message': f'Admin {email} created successfully',
            'id': admin.id
        }, status=201)

    def delete(self, request):
        """Remove admin access"""
        if not request.user.is_superuser:
            return Response({'error': 'Super admin only'}, status=403)

        admin_id = request.data.get('admin_id')

        if str(admin_id) == str(request.user.id):
            return Response({'error': 'Cannot remove yourself'}, status=400)

        try:
            admin = User.objects.get(id=admin_id, is_staff=True)
            admin.is_staff = False
            admin.is_superuser = False
            admin.save()
            return Response({'message': 'Admin access removed'})
        except User.DoesNotExist:
            return Response({'error': 'Admin not found'}, status=404)




# ── Statistics ────────────────────────────────────
class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request):
        now = timezone.now()
        today = now.date()
        last_7_days = now - timedelta(days=7)
        last_30_days = now - timedelta(days=30)

        # ── User stats ────────────────────────────
        total_users = User.objects.filter(is_superuser=False).count()
        active_users = User.objects.filter(is_active=True, is_superuser=False).count()
        inactive_users = User.objects.filter(is_active=False, is_superuser=False).count()
        new_users_today = User.objects.filter(created_at__date=today).count()
        new_users_week = User.objects.filter(created_at__gte=last_7_days).count()
        new_users_month = User.objects.filter(created_at__gte=last_30_days).count()

        # ── Query stats ───────────────────────────
        total_queries = Query.objects.count()
        queries_today = Query.objects.filter(created_at__date=today).count()
        queries_week = Query.objects.filter(created_at__gte=last_7_days).count()

        # ── Users by province ─────────────────────
        users_by_province = list(
            User.objects.filter(is_superuser=False)
            .values('province')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        # ── Users by language ─────────────────────
        users_by_language = list(
            User.objects.filter(is_superuser=False)
            .values('preferred_language')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        # ── Daily registrations last 7 days ───────
        daily_registrations = list(
            User.objects.filter(created_at__gte=last_7_days)
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )

        # ── Most asked legal topics ───────────────
        top_topics = list(
            Query.objects.values('law')
            .annotate(count=Count('id'))
            .order_by('-count')[:5]
        )

        # ── Daily queries last 7 days ─────────────
        daily_queries = list(
            Query.objects.filter(created_at__gte=last_7_days)
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )

        # ── Recent access logs ────────────────────
        recent_logs = list(
            UserAccessLog.objects.select_related('user')[:10]
            .values(
                'user__email', 'user__full_name',
                'action', 'ip_address', 'created_at', 'details'
            )
        )

        return Response({
            'users': {
                'total': total_users,
                'active': active_users,
                'inactive': inactive_users,
                'new_today': new_users_today,
                'new_this_week': new_users_week,
                'new_this_month': new_users_month,
            },
            'queries': {
                'total': total_queries,
                'today': queries_today,
                'this_week': queries_week,
            },
            'users_by_province': users_by_province,
            'users_by_language': users_by_language,
            'daily_registrations': [
                {'date': str(d['date']), 'count': d['count']}
                for d in daily_registrations
            ],
            'daily_queries': [
                {'date': str(d['date']), 'count': d['count']}
                for d in daily_queries
            ],
            'top_topics': top_topics,
            'recent_logs': [
                {
                    **log,
                    'created_at': str(log['created_at'])
                }
                for log in recent_logs
            ],
        })


# ── User Management ───────────────────────────────
class UserListView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request):
        users = User.objects.filter(is_superuser=False).order_by('-created_at')
        data = [
            {
                'id': u.id,
                'email': u.email,
                'phone': u.phone,
                'full_name': u.full_name,
                'province': u.province,
                'preferred_language': u.preferred_language,
                'role': u.role,
                'is_active': u.is_active,
                'email_verified': u.email_verified,
                'created_at': str(u.created_at),
                'query_count': u.queries.count(),
            }
            for u in users
        ]
        return Response({'count': len(data), 'users': data})


class UserDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request, user_id):
        try:
            user = User.objects.get(id=user_id, is_superuser=False)
            queries = Query.objects.filter(user=user).order_by('-created_at')[:10]
            return Response({
                'id': user.id,
                'email': user.email,
                'phone': user.phone,
                'full_name': user.full_name,
                'province': user.province,
                'preferred_language': user.preferred_language,
                'role': user.role,
                'is_active': user.is_active,
                'email_verified': user.email_verified,
                'created_at': str(user.created_at),
                'recent_queries': [
                    {
                        'question': q.question,
                        'law': q.law,
                        'date': str(q.created_at),
                    }
                    for q in queries
                ]
            })
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)

    def patch(self, request, user_id):
        """Update user — activate/deactivate/change role"""
        try:
            user = User.objects.get(id=user_id, is_superuser=False)
            if 'is_active' in request.data:
                user.is_active = request.data['is_active']
            if 'role' in request.data:
                user.role = request.data['role']
            if 'email_verified' in request.data:
                user.email_verified = request.data['email_verified']
            user.save()

            # Log the action
            UserAccessLog.objects.create(
                user=user,
                action='login',
                details=f"Admin {request.user.email} updated user: {request.data}"
            )

            return Response({'message': 'User updated successfully'})
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)


class ResetUserPasswordView(APIView):
    """Admin manually sends password reset link to user"""
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def post(self, request, user_id):
        from django.core.mail import send_mail
        from django.conf import settings
        import uuid

        try:
            user = User.objects.get(id=user_id, is_superuser=False)

            if not user.email:
                return Response(
                    {'error': 'User has no email address'},
                    status=400
                )

            # Generate reset token
            user.reset_token = uuid.uuid4()
            user.reset_token_created_at = timezone.now()
            user.save()

            reset_link = f"http://localhost:8000/api/auth/reset-password/{user.reset_token}/"

            send_mail(
                subject='Password Reset - NyayaSetu',
                message=f'''Namaste {user.full_name}!

An administrator has initiated a password reset for your NyayaSetu account.

Click the link below to set a new password:

{reset_link}

This link expires in 1 hour.

NyayaSetu Team''',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

            # Log the action
            UserAccessLog.objects.create(
                user=user,
                action='password_reset',
                details=f"Password reset initiated by admin {request.user.email}"
            )

            return Response({'message': f'Password reset email sent to {user.email}'})

        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
        except Exception as e:
            return Response({'error': str(e)}, status=500)


class FAQListView(APIView):

    def get(self, request):
        """Public — anyone can view FAQs"""
        faqs = FAQ.objects.filter(is_active=True)
        return Response([
            {
                'id': f.id,
                'question': f.question,
                'answer': f.answer,
                'category': f.category,
                'is_active': f.is_active,  # ← add this for admin
            }
            for f in FAQ.objects.all()  # ← admin sees all including inactive
        ])

    def post(self, request):
        """Admin only — create FAQ"""
        if not request.user.is_authenticated or not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        faq = FAQ.objects.create(
            question=request.data.get('question', ''),
            answer=request.data.get('answer', ''),
            category=request.data.get('category', 'General'),
            order=request.data.get('order', 0),
        )
        return Response({
            'id': faq.id,
            'message': 'FAQ created successfully'
        }, status=201)


class FAQDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def patch(self, request, faq_id):
        try:
            faq = FAQ.objects.get(id=faq_id)
            faq.question = request.data.get('question', faq.question)
            faq.answer = request.data.get('answer', faq.answer)
            faq.category = request.data.get('category', faq.category)
            faq.is_active = request.data.get('is_active', faq.is_active)
            faq.save()
            return Response({'message': 'FAQ updated'})
        except FAQ.DoesNotExist:
            return Response({'error': 'FAQ not found'}, status=404)

    def delete(self, request, faq_id):
        try:
            FAQ.objects.get(id=faq_id).delete()
            return Response({'message': 'FAQ deleted'})
        except FAQ.DoesNotExist:
            return Response({'error': 'FAQ not found'}, status=404)


# ── Access Logs ───────────────────────────────────
class AccessLogsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request):
        logs = UserAccessLog.objects.select_related('user').order_by('-created_at')[:50]
        return Response([
            {
                'user': log.user.email if log.user else 'Unknown',
                'full_name': log.user.full_name if log.user else 'Unknown',
                'action': log.action,
                'ip_address': log.ip_address,
                'details': log.details,
                'created_at': str(log.created_at),
            }
            for log in logs
        ])