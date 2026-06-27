from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'adresse e-mail est obligatoire.")
        email = self.normalize_email(email)
        user  = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('role', 'admin')
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('candidat',   'Candidat'),
        ('entreprise', 'Entreprise'),
        ('admin',      'Administrateur'),
    ]

    email           = models.EmailField(unique=True)
    first_name      = models.CharField(max_length=80)
    last_name       = models.CharField(max_length=80)
    role            = models.CharField(max_length=20, choices=ROLE_CHOICES, default='candidat')
    avatar          = models.ImageField(upload_to='avatars/', null=True, blank=True)
    headline        = models.CharField(max_length=200, blank=True)
    bio             = models.TextField(blank=True)
    location        = models.CharField(max_length=120, blank=True)
    education_level = models.CharField(max_length=80, blank=True)
    phone           = models.CharField(max_length=30, blank=True)
    linkedin_url    = models.URLField(blank=True)
    github_url      = models.URLField(blank=True)
    portfolio_url   = models.URLField(blank=True)
    is_available    = models.BooleanField(default=True)
    is_active       = models.BooleanField(default=True)
    is_staff        = models.BooleanField(default=False)
    newsletter      = models.BooleanField(default=True)
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        db_table         = 'users'
        verbose_name     = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    def __str__(self):
        return self.email


class Document(models.Model):
    user              = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='documents'
    )
    cv_file           = models.FileField(upload_to='cv/', null=True, blank=True)
    cover_letter_file = models.FileField(upload_to='cover_letters/', null=True, blank=True)
    cv_uploaded_at    = models.DateTimeField(null=True, blank=True)
    cl_uploaded_at    = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'documents'

    def __str__(self):
        return f"Documents de {self.user.get_full_name()}"


class Notification(models.Model):
    TYPE_CHOICES = [
        ('info',    'Info'),
        ('success', 'Succès'),
        ('warning', 'Avertissement'),
        ('error',   'Erreur'),
    ]

    user        = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='notifications'
    )
    title       = models.CharField(max_length=160)
    message     = models.TextField()
    link        = models.CharField(max_length=255, blank=True)
    type        = models.CharField(max_length=10, choices=TYPE_CHOICES, default='info')
    read_status = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} → {self.user.email}"