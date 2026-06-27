from django.db import models
from django.conf import settings


class Company(models.Model):
    user        = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='company'
    )
    name        = models.CharField(max_length=160)
    slug        = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    sector      = models.CharField(max_length=100, blank=True)
    size        = models.CharField(max_length=20, blank=True)
    website     = models.URLField(blank=True)
    logo        = models.ImageField(upload_to='logos/', null=True, blank=True)
    location    = models.CharField(max_length=120, blank=True)
    founded_year= models.IntegerField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table     = 'companies'
        verbose_name = 'Entreprise'

    def __str__(self):
        return self.name


class Tag(models.Model):
    name = models.CharField(max_length=60)
    slug = models.SlugField(max_length=70, unique=True)

    class Meta:
        db_table = 'tags'

    def __str__(self):
        return self.name


class Offer(models.Model):
    TYPE_CHOICES = [
        ('stage',       'Stage'),
        ('emploi',      'Emploi'),
        ('bourse',      'Bourse'),
        ('volontariat', 'Volontariat'),
        ('formation',   'Formation'),
        ('ong',         'ONG & Institutions'),
    ]
    STATUS_CHOICES = [
        ('draft',   'Brouillon'),
        ('active',  'Active'),
        ('closed',  'Fermée'),
        ('expired', 'Expirée'),
    ]

    company            = models.ForeignKey(
        Company, on_delete=models.CASCADE, related_name='offers'
    )
    title              = models.CharField(max_length=200)
    slug               = models.SlugField(max_length=220, unique=True)
    description        = models.TextField()
    requirements       = models.TextField(blank=True)
    benefits           = models.TextField(blank=True)
    type               = models.CharField(max_length=20, choices=TYPE_CHOICES)
    contract           = models.CharField(max_length=20, blank=True)
    location           = models.CharField(max_length=120, blank=True)
    is_remote          = models.BooleanField(default=False)
    sector             = models.CharField(max_length=100, blank=True)
    education_level    = models.CharField(max_length=80, blank=True)
    experience_min     = models.IntegerField(null=True, blank=True)
    salary             = models.CharField(max_length=100, blank=True)
    duration           = models.CharField(max_length=80, blank=True)
    deadline           = models.DateField(null=True, blank=True)
    status             = models.CharField(
        max_length=10, choices=STATUS_CHOICES, default='active'
    )
    tags               = models.ManyToManyField(Tag, blank=True)
    views_count        = models.IntegerField(default=0)
    applications_count = models.IntegerField(default=0)
    is_featured        = models.BooleanField(default=False)
    created_at         = models.DateTimeField(auto_now_add=True)
    updated_at         = models.DateTimeField(auto_now=True)

    class Meta:
        db_table     = 'offers'
        ordering     = ['-created_at']
        verbose_name = 'Offre'

    def __str__(self):
        return self.title

    @property
    def is_new(self):
        from django.utils import timezone
        delta = timezone.now() - self.created_at
        return delta.days <= 7

    @property
    def is_popular(self):
        return self.applications_count >= 20

    @property
    def is_urgent(self):
        from django.utils import timezone
        if not self.deadline:
            return False
        delta = self.deadline - timezone.now().date()
        return delta.days <= 7 and delta.days >= 0


class Application(models.Model):
    STATUS_CHOICES = [
        ('pending',     'En attente'),
        ('reviewing',   'En examen'),
        ('shortlisted', 'Retenu(e)'),
        ('accepted',    'Accepté(e)'),
        ('rejected',    'Refusé(e)'),
    ]

    user             = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='applications'
    )
    offer            = models.ForeignKey(
        Offer, on_delete=models.CASCADE, related_name='applications'
    )
    cv_file          = models.FileField(upload_to='cv/', null=True, blank=True)
    cover_letter     = models.TextField(blank=True)
    cover_letter_file= models.FileField(upload_to='cover_letters/', null=True, blank=True)
    availability     = models.DateField(null=True, blank=True)
    status           = models.CharField(
        max_length=15, choices=STATUS_CHOICES, default='pending'
    )
    notes            = models.TextField(blank=True)
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        db_table        = 'applications'
        unique_together = ('user', 'offer')
        ordering        = ['-created_at']
        verbose_name    = 'Candidature'

    def __str__(self):
        return f"{self.user} → {self.offer}"


class Favorite(models.Model):
    user       = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='favorites'
    )
    offer      = models.ForeignKey(
        Offer, on_delete=models.CASCADE, related_name='favorited_by'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table        = 'favorites'
        unique_together = ('user', 'offer')
        verbose_name    = 'Favori'

    def __str__(self):
        return f"{self.user} ♥ {self.offer}"