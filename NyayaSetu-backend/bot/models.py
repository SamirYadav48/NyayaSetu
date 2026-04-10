# bot/models.py
from django.db import models
from users.models import User
from pgvector.django import VectorField


class LegalDocument(models.Model):
    """Stores uploaded legal JSON files metadata"""
    name         = models.CharField(max_length=200)
    filename     = models.CharField(max_length=200)
    law_category = models.CharField(max_length=100)
    description  = models.TextField(blank=True)
    uploaded_by  = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    chunk_count  = models.IntegerField(default=0)
    is_active    = models.BooleanField(default=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class LegalChunk(models.Model):
    document       = models.ForeignKey(LegalDocument, on_delete=models.CASCADE, null=True, blank=True, related_name='chunks')
    law            = models.CharField(max_length=200)
    article_number = models.CharField(max_length=20, blank=True)
    article_title  = models.CharField(max_length=500, blank=True)
    chunk_type     = models.CharField(max_length=50, default='article')
    text           = models.TextField()
    embedding      = VectorField(dimensions=384)
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['law']),
            models.Index(fields=['article_number']),
        ]

    def __str__(self):
        return f"{self.law} - Section {self.article_number}"


class Query(models.Model):
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='queries')
    question   = models.TextField()
    answer     = models.TextField()
    law        = models.CharField(max_length=100, blank=True)
    sources    = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.full_name} - {self.question[:50]}"