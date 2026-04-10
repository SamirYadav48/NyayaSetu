# users/models.py
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
import uuid
from django.utils import timezone
from datetime import timedelta


PROVINCE_CHOICES = [
    ('Koshi', 'Koshi'),
    ('Madhesh', 'Madhesh'),
    ('Bagmati', 'Bagmati'),
    ('Gandaki', 'Gandaki'),
    ('Lumbini', 'Lumbini'),
    ('Karnali', 'Karnali'),
    ('Sudurpashchim', 'Sudurpashchim'),
]

LANGUAGE_CHOICES = [
    ('English', 'English'),
    ('Nepali', 'Nepali'),
]

ROLE_CHOICES = [
    ('Citizen', 'Citizen'),
    ('Lawyer', 'Lawyer'),
]

class UserManager(BaseUserManager):
    def create_user(self, email=None, phone=None, password=None, **extra_fields):
        if not email and not phone:
            raise ValueError('User must have either email or phone')
        if email:
            email = self.normalize_email(email)
        user = self.model(email=email, phone=phone, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email=email, password=password, **extra_fields)



class User(AbstractBaseUser, PermissionsMixin):
    email              = models.EmailField(unique=True, null=True, blank=True)
    phone              = models.CharField(max_length=20, unique=True, null=True, blank=True)
    full_name          = models.CharField(max_length=100, blank=True)
    province           = models.CharField(max_length=50, choices=PROVINCE_CHOICES, default='Bagmati')
    preferred_language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='English')
    role               = models.CharField(max_length=20, choices=ROLE_CHOICES, default='Citizen')
    is_active          = models.BooleanField(default=False)  
    is_staff           = models.BooleanField(default=False)
    created_at         = models.DateTimeField(auto_now_add=True)
    updated_at         = models.DateTimeField(auto_now=True)

    # ← Email verification fields
    email_verified            = models.BooleanField(default=False)
    email_verification_token  = models.UUIDField(default=uuid.uuid4, editable=False)
    token_created_at          = models.DateTimeField(default=timezone.now)

    # ← Forgot password fields
    reset_token            = models.UUIDField(null=True, blank=True)
    reset_token_created_at = models.DateTimeField(null=True, blank=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email or self.phone or 'User'

    def is_verification_token_valid(self):
        # Verification link expires after 24 hours
        return timezone.now() < self.token_created_at + timedelta(hours=24)

    def is_reset_token_valid(self):
        # Reset link expires after 1 hour
        if not self.reset_token_created_at:
            return False
        return timezone.now() < self.reset_token_created_at + timedelta(hours=1)

    def __str__(self):
        return self.email or self.phone or 'User'