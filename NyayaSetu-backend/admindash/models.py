from django.db import models

# Create your models here.
# admindash/models.py
from django.db import models
from users.models import User


class FAQ(models.Model):
    question   = models.CharField(max_length=500)
    answer     = models.TextField()
    category   = models.CharField(max_length=100, default='General')
    is_active  = models.BooleanField(default=True)
    order      = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']

    def __str__(self):
        return self.question[:50]


class UserAccessLog(models.Model):
    ACTION_CHOICES = [
        ('login', 'Login'),
        ('logout', 'Logout'),
        ('register', 'Register'),
        ('failed_login', 'Failed Login'),
        ('password_reset', 'Password Reset'),
        ('query', 'Query Asked'),
    ]

    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='access_logs', null=True, blank=True)
    action     = models.CharField(max_length=50, choices=ACTION_CHOICES)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    details    = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user} - {self.action} - {self.created_at}"