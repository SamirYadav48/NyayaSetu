from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
    path('api/bot/', include('bot.urls')),
    path('api/admindash/', include('admindash.urls')),  
]