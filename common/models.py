from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator

class OperationLog(models.Model):
    RESULT_CHOICES = [
        ('SUCCESS', '成功'),
        ('FAIL', '失败'),
    ]
    
    id = models.AutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    operation_type = models.CharField(max_length=20)
    operation_content = models.CharField(max_length=200)
    operation_result = models.CharField(max_length=10, choices=RESULT_CHOICES)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    operation_time = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f'{self.operation_type} - {self.operation_result}'

class SystemConfig(models.Model):
    """
    系统配置模型
    采用单例模式，确保只有一条记录
    """
    id = models.AutoField(primary_key=True)
    missed_judge_minutes = models.IntegerField(
        default=15,
        validators=[
            MinValueValidator(5),
            MaxValueValidator(30)
        ],
        verbose_name='漏服判断时长（分钟）'
    )
    password_min_length = models.IntegerField(
        default=6,
        validators=[
            MinValueValidator(6),
            MaxValueValidator(16)
        ],
        verbose_name='密码最小长度'
    )
    password_require_complex = models.BooleanField(
        default=True,
        verbose_name='密码复杂度要求'
    )
    page_size = models.IntegerField(
        default=10,
        validators=[
            MinValueValidator(5),
            MaxValueValidator(20)
        ],
        verbose_name='分页大小'
    )
    backup_time = models.TimeField(
        default='02:00',
        verbose_name='备份时间'
    )
    backup_keep_days = models.IntegerField(
        default=7,
        validators=[
            MinValueValidator(7),
            MaxValueValidator(30)
        ],
        verbose_name='备份保留天数'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = '系统配置'
        verbose_name_plural = '系统配置'
    
    def save(self, *args, **kwargs):
        # 确保只有一条记录
        if not self.pk and SystemConfig.objects.exists():
            # 如果已有记录，更新现有记录
            existing_config = SystemConfig.objects.first()
            self.pk = existing_config.pk
        super().save(*args, **kwargs)
    
    @classmethod
    def get_config(cls):
        """
        获取系统配置，如果不存在则创建默认配置
        """
        config, created = cls.objects.get_or_create(
            defaults={
                'missed_judge_minutes': 15,
                'password_min_length': 6,
                'password_require_complex': True,
                'page_size': 10,
                'backup_time': '02:00',
                'backup_keep_days': 7
            }
        )
        return config
