from django.urls import path
from . import views

app_name = 'dashboard'

urlpatterns = [
    path('', views.home, name='home'),
    path('applications/', views.applications, name='applications'),
    path('favorites/', views.favorites, name='favorites'),
    path('my-offers/', views.my_offers, name='my_offers'),
    path('received-applications/', views.received_applications, name='received_applications'),
    path('admin/', views.admin_view, name='admin'),
    path('upload-cv/', views.upload_cv, name='upload_cv'),
    path('upload-cover-letter/', views.upload_cover_letter, name='upload_cover_letter'),
    path('notifications/mark-read/', views.mark_notifications_read, name='mark_notifications_read'),
    path('alerts/create/', views.create_alert, name='create_alert'),
]