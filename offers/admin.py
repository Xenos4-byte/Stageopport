from django.contrib import admin
from .models import Offer, Company, Tag, Application, Favorite


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display  = ['name', 'sector', 'location', 'is_verified']
    list_filter   = ['is_verified', 'sector']
    search_fields = ['name']


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display  = ['title', 'company', 'type', 'status', 'deadline', 'is_featured']
    list_filter   = ['type', 'status', 'is_featured']
    search_fields = ['title', 'company__name']
    list_editable = ['status', 'is_featured']


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display  = ['user', 'offer', 'status', 'created_at']
    list_filter   = ['status']
    search_fields = ['user__email', 'offer__title']


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ['user', 'offer', 'created_at']