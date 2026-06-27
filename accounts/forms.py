from django import forms
from django.contrib.auth import authenticate
from .models import User


class LoginForm(forms.Form):
    email    = forms.EmailField(
        widget=forms.EmailInput(attrs={'placeholder': 'vous@exemple.com'})
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={'placeholder': '••••••••'})
    )

    def clean(self):
        cleaned  = super().clean()
        email    = cleaned.get('email')
        password = cleaned.get('password')

        if email and password:
            self.user = authenticate(username=email, password=password)
            if not self.user:
                raise forms.ValidationError(
                    "E-mail ou mot de passe incorrect."
                )
            if not self.user.is_active:
                raise forms.ValidationError(
                    "Ce compte a été désactivé."
                )
        return cleaned

    def get_user(self):
        return getattr(self, 'user', None)


class RegisterForm(forms.ModelForm):
    password1 = forms.CharField(
        widget=forms.PasswordInput(attrs={'placeholder': 'Minimum 8 caractères'}),
        min_length=8,
        label='Mot de passe'
    )
    password2 = forms.CharField(
        widget=forms.PasswordInput(attrs={'placeholder': 'Répétez le mot de passe'}),
        label='Confirmer le mot de passe'
    )

    class Meta:
        model  = User
        fields = ['first_name', 'last_name', 'email']

    def clean_email(self):
        email = self.cleaned_data.get('email')
        if User.objects.filter(email=email).exists():
            raise forms.ValidationError(
                "Un compte existe déjà avec cet e-mail."
            )
        return email

    def clean(self):
        cleaned = super().clean()
        pwd1    = cleaned.get('password1')
        pwd2    = cleaned.get('password2')
        if pwd1 and pwd2 and pwd1 != pwd2:
            raise forms.ValidationError(
                "Les mots de passe ne correspondent pas."
            )
        return cleaned

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data['password1'])
        if commit:
            user.save()
        return user