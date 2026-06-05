"""
Root URL configuration.
All API endpoints are namespaced under /api/ and delegated to the predictor app.
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    # All house-price API routes live under /api/
    path('api/', include('predictor.urls')),
]
