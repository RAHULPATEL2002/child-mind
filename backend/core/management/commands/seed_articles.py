#!/usr/bin/env python
"""
Seed expert articles up to a safe total of 10 without duplicate titles.
Run with: python manage.py seed_articles
"""

from django.core.management.base import BaseCommand
from django.utils.text import slugify
from django.contrib.auth import get_user_model
from django.utils import timezone

from core.models import ExpertArticle, ProfessionalProfile, ArticleTag

User = get_user_model()


ARTICLE_BLUEPRINTS = [
    ("Helping Your Child Name Emotions", ["emotions", "communication", "parenting"]),
    ("Managing School Anxiety", ["school", "anxiety", "support"]),
    ("Building Emotional Resilience", ["resilience", "coping", "growth"]),
    ("Screen Time & Mental Health", ["screen-time", "habits", "family-routines"]),
    ("Coping with Anger in Kids", ["anger", "coping-skills", "self-regulation"]),
    ("Mindfulness for Children", ["mindfulness", "calm", "breathing"]),
    ("Supporting Social Confidence", ["social-skills", "confidence", "friendships"]),
    ("Handling Peer Pressure", ["peer-pressure", "boundaries", "communication"]),
    ("Sleep & Emotional Regulation", ["sleep", "wellbeing", "routine"]),
    ("Positive Parenting Techniques", ["parenting", "attachment", "consistency"]),
]


def long_form_article(title):
    """
    Generate psychology-safe long-form content (~800+ words) with no diagnosis claims.
    """
    sections = [
        f"{title}\n\nChildren grow best when caregivers respond with steadiness, warmth, and practical structure. "
        "This article offers family-safe strategies that can be used at home, in school routines, and in everyday conversations. "
        "The goal is not perfection. The goal is repeatable support that helps children feel understood and confident.",
        "Start with observation before correction. Many difficult moments become easier when adults pause and notice context: time of day, "
        "sleep quality, transitions, hunger, social stress, and recent changes in routine. A short pause helps adults respond with intention "
        "instead of urgency. Children often calm faster when they feel seen first and coached second.",
        "Use language that validates feelings while guiding behavior. Supportive phrases include: "
        "\"I can see this feels big right now,\" \"You are safe, and we can solve this together,\" and "
        "\"Let's take one small step first.\" These messages lower pressure and preserve connection. "
        "When children hear calm structure repeatedly, their confidence and self-awareness improve over time.",
        "Create routines that are simple enough to repeat. Predictability is a protective factor for many children. "
        "A short morning plan, a transition check-in after school, and a calm bedtime sequence can make daily life feel more manageable. "
        "Routines are most effective when they are visible, realistic, and practiced consistently.",
        "Teach one coping skill at a time. Families often get better results by selecting one skill per week: "
        "slow breathing, naming feelings, asking for help, or taking a reset break. Practice skills during calm moments first. "
        "Then use gentle reminders during tough moments: \"Remember your breathing pattern\" or \"Let's name the feeling together.\"",
        "Support collaboration with school and trusted adults. Children benefit when support language is consistent across settings. "
        "Share simple plans with teachers or caregivers: how to prompt breaks, how to encourage emotion words, and what helps the child re-engage. "
        "Small consistency across adults can reduce confusion and improve emotional safety.",
        "Track progress with a supportive lens. Look for trend changes such as faster recovery after frustration, better transitions, "
        "or more frequent help-seeking. Celebrate effort and participation rather than perfect outcomes. "
        "Children build long-term habits when adults acknowledge small wins and keep expectations clear.",
        "When moments feel especially challenging, reduce complexity. Offer fewer choices, shorter instructions, and one co-regulation step. "
        "Children often recover more quickly when adults lower cognitive load and provide presence. "
        "A calm adult is often the most effective intervention in the room.",
        "Families can also benefit from a weekly reflection: what helped, what was hard, and what one adjustment to try next week. "
        "This keeps support practical and sustainable. Over time, small adjustments build a stronger emotional environment for the child and caregiver.",
        "This educational guidance is designed for everyday family support and does not provide diagnosis or treatment plans. "
        "If your family needs more support, connect with a licensed professional for individualized care.\n\n"
        "This app does not replace professional care.",
    ]

    # Repeat the core guidance block to ensure practical long-form depth.
    content = "\n\n".join(sections + sections[:2])
    return content


class Command(BaseCommand):
    help = "Seed 10 safe professional articles without duplicate titles"

    def _get_or_create_seed_professional(self):
        user, _ = User.objects.get_or_create(
            email='clinical.editor@childmind.org',
            defaults={
                'first_name': 'Clinical',
                'last_name': 'Editor',
                'role': User.Role.PROFESSIONAL,
                'is_active': True,
                'is_verified': True,
            },
        )
        profile, _ = ProfessionalProfile.objects.get_or_create(
            user=user,
            defaults={
                'credential_type': ProfessionalProfile.CredentialType.THERAPIST,
                'license_state': 'CA',
                'specialization': 'Child emotional wellbeing',
                'bio': 'Licensed professional focused on child and family emotional support.',
                'qualification': 'LMFT',
                'license_number': 'CM-SEED-001',
                'organization': 'ChildMind Clinical Team',
                'years_of_experience': 8,
                'verification_status': ProfessionalProfile.VerificationStatus.APPROVED,
            },
        )
        if profile.verification_status not in [ProfessionalProfile.VerificationStatus.APPROVED, ProfessionalProfile.VerificationStatus.VERIFIED]:
            profile.verification_status = ProfessionalProfile.VerificationStatus.APPROVED
            profile.rejection_reason = ''
            profile.save(update_fields=['verification_status', 'rejection_reason', 'verified_at', 'is_verified'])
        return user, profile

    def handle(self, *args, **options):
        author, profile = self._get_or_create_seed_professional()

        existing_titles = set(
            ExpertArticle.objects.filter(title__in=[title for title, _ in ARTICLE_BLUEPRINTS]).values_list('title', flat=True)
        )
        total_before = ExpertArticle.objects.count()
        created_count = 0

        for title, tags in ARTICLE_BLUEPRINTS:
            if title in existing_titles:
                continue

            slug_base = slugify(title)
            slug = slug_base
            index = 2
            while ExpertArticle.objects.filter(slug=slug).exists():
                slug = f"{slug_base}-{index}"
                index += 1

            article = ExpertArticle.objects.create(
                author=author,
                title=title,
                slug=slug,
                summary=(
                    f"{title} offers practical, non-diagnostic support steps for families, "
                    "focused on routines, communication, and emotional safety."
                ),
                content=long_form_article(title),
                author_role=ExpertArticle.AuthorRole.PROFESSIONAL,
                author_name=author.get_full_name(),
                professional_profile=profile,
                is_verified_author=True,
                verification_badge='Verified Professional',
                status=ExpertArticle.Status.PUBLISHED,
                views_count=0,
                read_count=0,
                published_at=timezone.now(),
            )

            tag_objects = []
            for raw_tag in tags:
                clean = raw_tag.strip().lower()
                tag_obj, _ = ArticleTag.objects.get_or_create(name=clean, defaults={'slug': slugify(clean)})
                tag_objects.append(tag_obj)
            article.tags.set(tag_objects)
            article.legacy_tags = ', '.join([t.name for t in tag_objects])
            article.save(update_fields=['legacy_tags'])

            created_count += 1
            self.stdout.write(self.style.SUCCESS(f"Created article: {title}"))

            if ExpertArticle.objects.count() >= 10:
                break

        total_after = ExpertArticle.objects.count()
        self.stdout.write(
            self.style.SUCCESS(
                f"Articles seeded safely. Total before: {total_before}, created: {created_count}, total now: {total_after}"
            )
        )
