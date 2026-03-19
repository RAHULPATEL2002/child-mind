# Generated migration for new features: Article Comments, Bookmarks, Professional Verification

from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone
import uuid


def ensure_article_tables(apps, schema_editor):
    """
    Keep migration idempotent for environments where these tables were created manually.
    """
    connection = schema_editor.connection
    existing_tables = set(connection.introspection.table_names())
    vendor = connection.vendor

    with connection.cursor() as cursor:
        if "article_comments" not in existing_tables:
            if vendor == "mysql":
                cursor.execute(
                    """
                    CREATE TABLE article_comments (
                        id char(32) NOT NULL PRIMARY KEY,
                        user_role varchar(20) NOT NULL,
                        user_display_name varchar(100) NOT NULL,
                        content longtext NOT NULL,
                        approval_status varchar(20) NOT NULL,
                        is_approved bool NOT NULL,
                        created_at datetime(6) NOT NULL,
                        approved_at datetime(6) NULL,
                        article_id char(32) NOT NULL,
                        user_id char(32) NOT NULL
                    )
                    """
                )
            else:
                cursor.execute(
                    """
                    CREATE TABLE article_comments (
                        id varchar(32) NOT NULL PRIMARY KEY,
                        user_role varchar(20) NOT NULL,
                        user_display_name varchar(100) NOT NULL,
                        content text NOT NULL,
                        approval_status varchar(20) NOT NULL,
                        is_approved boolean NOT NULL,
                        created_at datetime NOT NULL,
                        approved_at datetime NULL,
                        article_id varchar(32) NOT NULL,
                        user_id varchar(32) NOT NULL
                    )
                    """
                )

        if "article_bookmarks" not in existing_tables:
            if vendor == "mysql":
                cursor.execute(
                    """
                    CREATE TABLE article_bookmarks (
                        id char(32) NOT NULL PRIMARY KEY,
                        created_at datetime(6) NOT NULL,
                        article_id char(32) NOT NULL,
                        user_id char(32) NOT NULL
                    )
                    """
                )
            else:
                cursor.execute(
                    """
                    CREATE TABLE article_bookmarks (
                        id varchar(32) NOT NULL PRIMARY KEY,
                        created_at datetime NOT NULL,
                        article_id varchar(32) NOT NULL,
                        user_id varchar(32) NOT NULL
                    )
                    """
                )


def backfill_professional_profile_fields(apps, schema_editor):
    ProfessionalProfile = apps.get_model("core", "ProfessionalProfile")

    for profile in ProfessionalProfile.objects.all():
        update_fields = []

        # Map legacy verification bool into new workflow status.
        target_status = "approved" if getattr(profile, "is_verified", False) else "pending"
        if profile.verification_status != target_status:
            profile.verification_status = target_status
            update_fields.append("verification_status")

        # Preserve existing qualification context if present.
        if not profile.qualification:
            credential = (getattr(profile, "credential_type", "") or "").replace("_", " ").title()
            specialization = getattr(profile, "specialization", "") or ""
            profile.qualification = " - ".join([part for part in [credential, specialization] if part])[:500]
            update_fields.append("qualification")

        if not profile.organization:
            profile.organization = (getattr(profile, "license_state", "") or "")[:255]
            update_fields.append("organization")

        if not profile.submitted_at:
            profile.submitted_at = getattr(profile, "created_at", None) or django.utils.timezone.now()
            update_fields.append("submitted_at")

        if profile.verification_status == "approved" and not profile.verified_at:
            profile.verified_at = getattr(profile, "updated_at", None) or django.utils.timezone.now()
            update_fields.append("verified_at")

        if update_fields:
            profile.save(update_fields=update_fields)


def dedupe_article_bookmarks(apps, schema_editor):
    ArticleBookmark = apps.get_model("core", "ArticleBookmark")
    seen_pairs = set()
    duplicate_ids = []

    for bookmark in ArticleBookmark.objects.order_by("created_at", "id").only("id", "user_id", "article_id"):
        key = (bookmark.user_id, bookmark.article_id)
        if key in seen_pairs:
            duplicate_ids.append(bookmark.id)
        else:
            seen_pairs.add(key)

    if duplicate_ids:
        ArticleBookmark.objects.filter(id__in=duplicate_ids).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0014_enhance_expert_article"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(ensure_article_tables, migrations.RunPython.noop),
            ],
            state_operations=[
                migrations.CreateModel(
                    name="ArticleComment",
                    fields=[
                        ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                        (
                            "user_role",
                            models.CharField(
                                choices=[
                                    ("child", "Child"),
                                    ("parent", "Parent"),
                                    ("educator", "Educator"),
                                    ("professional", "Mental Health Professional"),
                                    ("admin", "Administrator"),
                                ],
                                help_text="User role at time of comment",
                                max_length=20,
                            ),
                        ),
                        ("user_display_name", models.CharField(help_text="Display name (never child name, just role)", max_length=100)),
                        ("content", models.TextField(help_text="Max 1000 characters", max_length=1000)),
                        (
                            "approval_status",
                            models.CharField(
                                choices=[
                                    ("pending", "Pending Approval"),
                                    ("approved", "Approved"),
                                    ("rejected", "Rejected"),
                                ],
                                default="pending",
                                help_text="PARENT comments pending, PROFESSIONAL auto-approved",
                                max_length=20,
                            ),
                        ),
                        (
                            "is_approved",
                            models.BooleanField(
                                default=False,
                                help_text="Deprecated: use approval_status. For backwards compatibility.",
                            ),
                        ),
                        ("created_at", models.DateTimeField(auto_now_add=True)),
                        ("approved_at", models.DateTimeField(blank=True, null=True)),
                        (
                            "article",
                            models.ForeignKey(
                                on_delete=django.db.models.deletion.CASCADE,
                                related_name="comments",
                                to="core.expertarticle",
                            ),
                        ),
                        (
                            "user",
                            models.ForeignKey(
                                on_delete=django.db.models.deletion.CASCADE,
                                related_name="article_comments",
                                to="core.user",
                            ),
                        ),
                    ],
                    options={
                        "verbose_name": "Article Comment",
                        "verbose_name_plural": "Article Comments",
                        "db_table": "article_comments",
                        "ordering": ["-created_at"],
                    },
                ),
                migrations.CreateModel(
                    name="ArticleBookmark",
                    fields=[
                        ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                        ("created_at", models.DateTimeField(auto_now_add=True)),
                        (
                            "article",
                            models.ForeignKey(
                                on_delete=django.db.models.deletion.CASCADE,
                                related_name="bookmarks",
                                to="core.expertarticle",
                            ),
                        ),
                        (
                            "user",
                            models.ForeignKey(
                                limit_choices_to={"role": "parent"},
                                on_delete=django.db.models.deletion.CASCADE,
                                related_name="article_bookmarks",
                                to="core.user",
                            ),
                        ),
                    ],
                    options={
                        "verbose_name": "Article Bookmark",
                        "verbose_name_plural": "Article Bookmarks",
                        "db_table": "article_bookmarks",
                        "ordering": ["-created_at"],
                        "unique_together": {("user", "article")},
                    },
                ),
            ],
        ),
        migrations.AddField(
            model_name="professionalprofile",
            name="qualification",
            field=models.CharField(
                blank=True,
                default="",
                help_text="e.g., LMFT, PhD in Psychology, MSW",
                max_length=500,
            ),
        ),
        migrations.AddField(
            model_name="professionalprofile",
            name="organization",
            field=models.CharField(
                blank=True,
                default="",
                help_text="Current affiliated organization or practice",
                max_length=255,
            ),
        ),
        migrations.AddField(
            model_name="professionalprofile",
            name="verification_status",
            field=models.CharField(
                choices=[
                    ("pending", "Pending Review"),
                    ("approved", "Approved"),
                    ("verified", "Verified"),
                    ("rejected", "Rejected"),
                    ("needs_update", "Update Required"),
                ],
                default="pending",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="professionalprofile",
            name="rejection_reason",
            field=models.TextField(blank=True, default="", help_text="Reason for rejection or update request"),
        ),
        migrations.AddField(
            model_name="professionalprofile",
            name="submitted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="professionalprofile",
            name="user",
            field=models.OneToOneField(
                limit_choices_to={"role": "professional"},
                on_delete=django.db.models.deletion.CASCADE,
                related_name="professional_profile",
                to="core.user",
            ),
        ),
        migrations.RunPython(backfill_professional_profile_fields, migrations.RunPython.noop),
        migrations.AddIndex(
            model_name="articlecomment",
            index=models.Index(fields=["article", "-created_at"], name="article_com_article_created_idx"),
        ),
        migrations.AddIndex(
            model_name="articlecomment",
            index=models.Index(fields=["approval_status", "article"], name="article_com_approval_article_idx"),
        ),
        migrations.AddIndex(
            model_name="articlebookmark",
            index=models.Index(fields=["user", "-created_at"], name="article_boo_user_created_idx"),
        ),
        migrations.RunPython(dedupe_article_bookmarks, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="articlebookmark",
            constraint=models.UniqueConstraint(fields=("user", "article"), name="article_bookmarks_user_article_uniq"),
        ),
    ]
