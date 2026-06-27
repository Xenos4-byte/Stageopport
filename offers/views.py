from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.db.models import Q
from .models import Offer, Application, Favorite, Company


def home(request):
    # Offres à la une
    featured_offers = Offer.objects.filter(
        status='active', is_featured=True
    ).select_related('company')[:6]

    # Stats
    stats = {
        'total_offers'    : Offer.objects.filter(status='active').count(),
        'total_companies' : Company.objects.filter(is_verified=True).count(),
    }

    return render(request, 'index.html', {
        'featured_offers': featured_offers,
        'stats'          : stats,
    })


def offers_list(request):
    offers = Offer.objects.filter(
        status='active'
    ).select_related('company').prefetch_related('tags')

    # Filtres
    q        = request.GET.get('q', '').strip()
    location = request.GET.get('location', '').strip()
    types    = request.GET.getlist('type')
    sector   = request.GET.get('sector', '').strip()
    contract = request.GET.get('contract', '').strip()

    if q:
        offers = offers.filter(
            Q(title__icontains=q) |
            Q(description__icontains=q) |
            Q(company__name__icontains=q)
        )
    if location:
        offers = offers.filter(location__icontains=location)
    if types:
        offers = offers.filter(type__in=types)
    if sector:
        offers = offers.filter(sector__icontains=sector)
    if contract:
        offers = offers.filter(contract=contract)

    # Tri
    sort = request.GET.get('sort', '-created_at')
    valid_sorts = ['-created_at', 'deadline', 'title', '-views_count']
    if sort in valid_sorts:
        offers = offers.order_by(sort)

    # Favoris de l'utilisateur connecté
    user_favorites = []
    if request.user.is_authenticated:
        user_favorites = list(
            Favorite.objects.filter(
                user=request.user
            ).values_list('offer_id', flat=True)
        )

    return render(request, 'offers.html', {
        'offers'        : offers,
        'user_favorites': user_favorites,
        'offer_types'   : Offer.TYPE_CHOICES,
    })


def offer_detail(request, pk):
    offer = get_object_or_404(
        Offer.objects.select_related('company').prefetch_related('tags'),
        pk=pk, status='active'
    )

    # Incrémenter les vues
    Offer.objects.filter(pk=pk).update(views_count=offer.views_count + 1)

    # Vérifier si l'utilisateur a déjà postulé
    has_applied = False
    is_favorite = False
    if request.user.is_authenticated:
        has_applied = Application.objects.filter(
            user=request.user, offer=offer
        ).exists()
        is_favorite = Favorite.objects.filter(
            user=request.user, offer=offer
        ).exists()

    # Offres similaires
    similar_offers = Offer.objects.filter(
        status='active',
        type=offer.type
    ).exclude(pk=pk).select_related('company')[:3]

    return render(request, 'offer-details.html', {
        'offer'         : offer,
        'has_applied'   : has_applied,
        'is_favorite'   : is_favorite,
        'similar_offers': similar_offers,
    })


@login_required
def apply(request, pk):
    offer = get_object_or_404(Offer, pk=pk, status='active')

    # Vérifier si déjà postulé
    if Application.objects.filter(user=request.user, offer=offer).exists():
        messages.warning(request, "Vous avez déjà postulé à cette offre.")
        return redirect('offers:detail', pk=pk)

    if request.method == 'POST':
        cover_letter = request.POST.get('cover_letter', '')
        availability = request.POST.get('availability') or None
        cv_file      = request.FILES.get('cv')

        application = Application.objects.create(
            user         = request.user,
            offer        = offer,
            cover_letter = cover_letter,
            availability = availability,
        )

        if cv_file:
            application.cv_file = cv_file
            application.save()

        # Incrémenter le compteur
        Offer.objects.filter(pk=pk).update(
            applications_count=offer.applications_count + 1
        )

        messages.success(
            request,
            f"Votre candidature pour « {offer.title} » a été envoyée !"
        )
        return redirect('offers:detail', pk=pk)

    return redirect('offers:detail', pk=pk)


@login_required
def toggle_favorite(request, pk):
    offer    = get_object_or_404(Offer, pk=pk)
    favorite = Favorite.objects.filter(user=request.user, offer=offer)

    if favorite.exists():
        favorite.delete()
        is_favorite = False
    else:
        Favorite.objects.create(user=request.user, offer=offer)
        is_favorite = True

    # Réponse AJAX
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({'is_favorite': is_favorite})

    return redirect('offers:detail', pk=pk)

def search_suggestions(request):
    from django.http import JsonResponse
    q = request.GET.get('q', '').strip()

    if len(q) < 2:
        return JsonResponse({'suggestions': []})

    # Chercher dans les titres d'offres
    titles = list(
        Offer.objects.filter(
            status='active',
            title__icontains=q
        ).values_list('title', flat=True)[:5]
    )

    # Chercher dans les entreprises
    companies = list(
        Company.objects.filter(
            name__icontains=q
        ).values_list('name', flat=True)[:3]
    )

    suggestions = titles + companies
    return JsonResponse({'suggestions': suggestions[:8]})