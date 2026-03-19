# Generated migration for ExpertArticle model enhancements

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0013_production_database_schema'),
    ]

    operations = [
        migrations.AddField(
            model_name='expertarticle',
            name='slug',
            field=models.SlugField(default='', max_length=255, unique=True),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='expertarticle',
            name='author_role',
            field=models.CharField(
                choices=[('CHILD', 'Child'), ('PARENT', 'Parent'), ('EDUCATOR', 'Educator'), ('PROFESSIONAL', 'Professional'), ('ADMIN', 'Admin')],
                default='PARENT',
                help_text='Role of author at time of creation',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='expertarticle',
            name='author_name',
            field=models.CharField(default='', help_text='Display name of author (snapshot for safety)', max_length=255),
            preserve_default=False,
        ),
        migrations.AlterField(
            model_name='expertarticle',
            name='title',
            field=models.CharField(max_length=255),
        ),
        migrations.AlterField(
            model_name='expertarticle',
            name='tags',
            field=models.CharField(blank=True, help_text='Comma-separated tags', max_length=500),
        ),
        migrations.AlterField(
            model_name='expertarticle',
            name='author',
            field=models.ForeignKey(on_delete=models.CASCADE, related_name='articles', to='core.user'),
        ),
        migrations.AddIndex(
            model_name='expertarticle',
            index=models.Index(fields=['slug'], name='expert_arti_slug_idx'),
        ),
        migrations.AddIndex(
            model_name='expertarticle',
            index=models.Index(fields=['is_published', '-published_at'], name='expert_arti_publish_idx'),
        ),
        migrations.AlterModelOptions(
            name='expertarticle',
            options={'ordering': ['-published_at', '-created_at'], 'verbose_name': 'Expert Article', 'verbose_name_plural': 'Expert Articles'},
        ),
    ]
