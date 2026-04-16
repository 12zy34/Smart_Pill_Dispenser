from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0003_create_default_admin'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='real_name',
            field=models.CharField(blank=True, default='', max_length=20, verbose_name='真实姓名'),
        ),
        migrations.AddField(
            model_name='user',
            name='email',
            field=models.EmailField(blank=True, default='', max_length=50, verbose_name='邮箱'),
        ),
        migrations.AddField(
            model_name='user',
            name='relationship',
            field=models.CharField(blank=True, choices=[('子女', '子女'), ('配偶', '配偶'), ('父母', '父母'), ('兄弟姐妹', '兄弟姐妹'), ('孙辈', '孙辈'), ('其他亲属', '其他亲属'), ('保姆/护工', '保姆/护工'), ('其他', '其他')], default='', max_length=20, verbose_name='与老人关系'),
        ),
    ]