from django.shortcuts import render, redirect
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .forms import LoginForm, RegisterForm


def login_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard:home')

    form = LoginForm()

    if request.method == 'POST':
        form = LoginForm(request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            messages.success(request, f"Bienvenue, {user.first_name} !")
            next_url = request.GET.get('next', '')
            if next_url:
                return redirect(next_url)
            return redirect('dashboard:home')

    return render(request, 'login.html', {'form': form})


def logout_view(request):
    logout(request)
    messages.info(request, "Vous avez été déconnecté(e).")
    return redirect('offers:home')


def register_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard:home')

    form = RegisterForm()

    if request.method == 'POST':
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            # Récupérer le rôle depuis le champ caché du template
            role = request.POST.get('role', 'candidat')
            user.role = role
            user.save()
            login(request, user)
            messages.success(
                request,
                f"Bienvenue sur StageOpport, {user.first_name} !"
            )
            return redirect('dashboard:home')

    return render(request, 'register.html', {'form': form})

    
@login_required
def profile_view(request):
    return render(request, 'profile.html', {
        'profile_user':       request.user,
        'is_own_profile':     True,
        'profile_completion': get_profile_completion(request.user),
    })


@login_required
def profile_edit_view(request):
    user = request.user

    if request.method == 'POST':
        user.first_name      = request.POST.get('first_name', user.first_name)
        user.last_name       = request.POST.get('last_name', user.last_name)
        user.headline        = request.POST.get('headline', user.headline)
        user.bio             = request.POST.get('bio', user.bio)
        user.location        = request.POST.get('location', user.location)
        user.education_level = request.POST.get('education_level', user.education_level)
        user.phone           = request.POST.get('phone', user.phone)
        user.linkedin_url    = request.POST.get('linkedin_url', user.linkedin_url)
        user.github_url      = request.POST.get('github_url', user.github_url)
        user.portfolio_url   = request.POST.get('portfolio_url', user.portfolio_url)
        user.is_available    = request.POST.get('is_available') == 'on'
        user.save()
        messages.success(request, "Profil mis à jour avec succès !")
        return redirect('accounts:profile')

    return render(request, 'profile.html', {
        'profile_user':   user,
        'is_own_profile': True,
        'edit_mode':      True,
    })


def password_reset_view(request):
    if request.method == 'POST':
        email = request.POST.get('email')
        messages.info(
            request,
            f"Si un compte existe avec {email}, vous recevrez un e-mail."
        )
        return redirect('accounts:login')
    return render(request, 'login.html')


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