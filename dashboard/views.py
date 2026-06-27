from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from offers.models import Offer, Application, Favorite, Company


@login_required
def home(request):
    user = request.user

    if user.role == 'entreprise':
        # Dashboard entreprise
        try:
            company = user.company
            active_offers = Offer.objects.filter(
                company=company, status='active'
            ).count()
            total_applications = Application.objects.filter(
                offer__company=company
            ).count()
            recent_applications = Application.objects.filter(
                offer__company=company
            ).select_related('user', 'offer')[:5]
            new_applications_count = Application.objects.filter(
                offer__company=company, status='pending'
            ).count()
        except:
            active_offers          = 0
            total_applications     = 0
            recent_applications    = []
            new_applications_count = 0

        return render(request, 'dashboard.html', {
            'active_offers_count'   : active_offers,
            'total_applications'    : total_applications,
            'recent_applications'   : recent_applications,
            'new_applications_count': new_applications_count,
        })

    else:
        # Dashboard candidat
        applications = Application.objects.filter(
            user=user
        ).select_related('offer', 'offer__company').order_by('-created_at')

        recent_applications = applications[:5]
        applications_count  = applications.count()
        favorites_count     = Favorite.objects.filter(user=user).count()
        pending_count       = applications.filter(status='pending').count()
        accepted_count      = applications.filter(status='accepted').count()

        # Offres recommandées
        recommended_offers = Offer.objects.filter(
            status='active'
        ).select_related('company').order_by('-created_at')[:4]

        return render(request, 'dashboard.html', {
            'recent_applications'  : recent_applications,
            'applications_count'   : applications_count,
            'favorites_count'      : favorites_count,
            'pending_count'        : pending_count,
            'accepted_count'       : accepted_count,
            'recommended_offers'   : recommended_offers,
            'profile_completion'   : get_profile_completion(user),
        })


@login_required
def applications(request):
    user_applications = Application.objects.filter(
        user=request.user
    ).select_related('offer', 'offer__company').order_by('-created_at')

    return render(request, 'dashboard.html', {
        'recent_applications': user_applications,
        'applications_count' : user_applications.count(),
    })


@login_required
def favorites(request):
    user_favorites = Favorite.objects.filter(
        user=request.user
    ).select_related('offer', 'offer__company').order_by('-created_at')

    return render(request, 'dashboard.html', {
        'favorites'      : user_favorites,
        'favorites_count': user_favorites.count(),
    })


@login_required
def my_offers(request):
    if request.user.role != 'entreprise':
        return redirect('dashboard:home')

    try:
        company = request.user.company
        offers  = Offer.objects.filter(
            company=company
        ).order_by('-created_at')
    except:
        offers = []

    return render(request, 'dashboard.html', {'offers': offers})


@login_required
def received_applications(request):
    if request.user.role != 'entreprise':
        return redirect('dashboard:home')

    try:
        company = request.user.company
        apps    = Application.objects.filter(
            offer__company=company
        ).select_related('user', 'offer').order_by('-created_at')
    except:
        apps = []

    return render(request, 'dashboard.html', {
        'recent_applications': apps,
    })


@login_required
def admin_view(request):
    if request.user.role != 'admin':
        return redirect('dashboard:home')

    from accounts.models import User
    total_users    = User.objects.count()
    total_offers   = Offer.objects.count()
    total_apps     = Application.objects.count()
    recent_users   = User.objects.order_by('-created_at')[:10]

    return render(request, 'dashboard.html', {
        'total_users'  : total_users,
        'total_offers' : total_offers,
        'total_apps'   : total_apps,
        'recent_users' : recent_users,
    })


@login_required
def upload_cv(request):
    if request.method == 'POST' and request.FILES.get('cv_file'):
        from accounts.models import Document
        from django.utils import timezone

        doc, created = Document.objects.get_or_create(user=request.user)
        doc.cv_file        = request.FILES['cv_file']
        doc.cv_uploaded_at = timezone.now()
        doc.save()
        messages.success(request, "CV uploadé avec succès !")

        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            from django.http import JsonResponse
            return JsonResponse({'success': True, 'filename': doc.cv_file.name})

    return redirect('accounts:profile')


@login_required
def upload_cover_letter(request):
    if request.method == 'POST' and request.FILES.get('cover_letter'):
        from accounts.models import Document
        from django.utils import timezone

        doc, created = Document.objects.get_or_create(user=request.user)
        doc.cover_letter_file = request.FILES['cover_letter']
        doc.cl_uploaded_at    = timezone.now()
        doc.save()
        messages.success(request, "Lettre de motivation uploadée !")

    return redirect('accounts:profile')

# ============================================================
# Utilitaire
# ============================================================
def get_profile_completion(user):
    fields = [
        bool(user.avatar),
        bool(user.bio),
        bool(user.headline),
        bool(user.location),
        bool(user.phone),
        bool(user.linkedin_url),
        bool(user.education_level),
    ]
    filled = sum(fields)
    return round((filled / len(fields)) * 100)


@login_required
def mark_notifications_read(request):
    if request.method == 'POST':
        from accounts.models import Notification
        from django.http import JsonResponse
        Notification.objects.filter(
            user=request.user, read_status=False
        ).update(read_status=True)
        return JsonResponse({'success': True})
    return redirect('dashboard:home')


@login_required
def create_alert(request):
    if request.method == 'POST':
        from django.http import JsonResponse
        # Créer une notification de confirmation
        from accounts.models import Notification
        Notification.objects.create(
            user    = request.user,
            title   = 'Alerte créée',
            message = 'Vous recevrez des notifications pour les nouvelles offres similaires.',
            type    = 'success',
        )
        return JsonResponse({'success': True})
    return redirect('dashboard:home')