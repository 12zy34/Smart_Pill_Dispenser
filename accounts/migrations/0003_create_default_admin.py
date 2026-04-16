from django.db import migrations
from django.contrib.auth.hashers import make_password


def create_default_admin(apps, schema_editor):
    User = apps.get_model('accounts', 'User')
    user = User(
        username='admin',
        phone='',
        role='admin',
        status='ENABLED',
        is_staff=True,
        is_superuser=True,
        password=make_password('admin123')
    )
    user.save()


def delete_default_admin(apps, schema_editor):
    User = apps.get_model('accounts', 'User')
    User.objects.filter(username='admin').delete()


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_auto_20260316_1423'),
    ]

    operations = [
        migrations.RunPython(create_default_admin, delete_default_admin),
    ]
