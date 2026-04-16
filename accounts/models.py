from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.core.exceptions import ValidationError
from django.utils import timezone
from datetime import timedelta
from .managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('family', '家属'),
        ('admin', '管理员'),
    ]
    
    STATUS_CHOICES = [
        ('ENABLED', '启用'),
        ('DISABLED', '禁用'),
    ]
    
    RELATIONSHIP_CHOICES = [
        ('子女', '子女'),
        ('配偶', '配偶'),
        ('父母', '父母'),
        ('兄弟姐妹', '兄弟姐妹'),
        ('孙辈', '孙辈'),
        ('其他亲属', '其他亲属'),
        ('保姆/护工', '保姆/护工'),
        ('其他', '其他'),
    ]
    
    id = models.AutoField(primary_key=True)
    phone = models.CharField(max_length=11, unique=True, blank=True, default='', verbose_name='手机号')
    username = models.CharField(max_length=20, unique=True, blank=True, default='', verbose_name='用户名')
    password = models.CharField(max_length=128, verbose_name='密码')
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='family', verbose_name='角色')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='ENABLED', verbose_name='状态')
    failed_logins = models.IntegerField(default=0, verbose_name='登录失败次数')
    locked_until = models.DateTimeField(null=True, blank=True, verbose_name='锁定至')
    is_staff = models.BooleanField(default=False)
    is_superuser = models.BooleanField(default=False)
    
    # 家属扩展信息
    real_name = models.CharField(max_length=20, blank=True, default='', verbose_name='真实姓名')
    email = models.EmailField(max_length=50, blank=True, default='', verbose_name='邮箱')
    relationship = models.CharField(
        max_length=20,
        blank=True,
        default='',
        choices=RELATIONSHIP_CHOICES,
        verbose_name='与老人关系'
    )
    
    create_time = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    update_time = models.DateTimeField(auto_now=True, verbose_name='更新时间')
    
    objects = UserManager()
    
    USERNAME_FIELD = 'phone'
    REQUIRED_FIELDS = []
    
    def clean(self):
        if not self.phone and not self.username:
            raise ValidationError('Either phone or username must be provided')
        
        if self.role == 'family' and not self.phone:
            raise ValidationError('Phone is required for family role')
        
        if self.role == 'admin' and not self.username:
            raise ValidationError('Username is required for admin role')
    
    def get_username(self):
        return self.phone if self.phone else self.username
    
    def __str__(self):
        return self.get_username()
    
    @property
    def is_active(self):
        return self.status == 'ENABLED'
    
    @property
    def is_locked(self):
        return self.locked_until is not None and self.locked_until > timezone.now()
    
    def record_failed_login(self):
        self.failed_logins += 1
        if self.failed_logins >= 3:
            self.locked_until = timezone.now() + timedelta(hours=1)
            self.failed_logins = 0
        self.save()
    
    def reset_failed_login(self):
        self.failed_logins = 0
        self.locked_until = None
        self.save()
    
    def get_remaining_lock_minutes(self):
        if not self.is_locked:
            return 0
        remaining_seconds = (self.locked_until - timezone.now()).total_seconds()
        return int(remaining_seconds / 60) + 1
