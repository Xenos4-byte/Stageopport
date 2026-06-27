from django.urls import path
from . import views

app_name = 'offers'

urlpatterns = [
    path('', views.home, name='home'),
    path('offers/', views.offers_list, name='list'),
    path('offers/<int:pk>/', views.offer_detail, name='detail'),
    path('offers/<int:pk>/apply/', views.apply, name='apply'),
    path('offers/<int:pk>/favorite/', views.toggle_favorite, name='favorite'),
]

from django.urls import path
from . import views

app_name = 'offers'

urlpatterns = [
    path('', views.home, name='home'),
    path('offers/', views.offers_list, name='list'),
    path('offers/<int:pk>/', views.offer_detail, name='detail'),
    path('offers/<int:pk>/apply/', views.apply, name='apply'),
    path('offers/<int:pk>/favorite/', views.toggle_favorite, name='favorite'),
    path('offers/search/', views.search_suggestions, name='search'),
]