from django.db import models
from django.core.validators import MinLengthValidator, RegexValidator, MaxValueValidator, MinValueValidator
from django.utils import timezone
from accounts.models import User


class Elder(models.Model):
    GENDER_CHOICES = [
        ('男', '男'),
        ('女', '女'),
    ]
    
    name = models.CharField(
        max_length=10,
        validators=[
            MinLengthValidator(2, message='姓名至少2个字符'),
            RegexValidator(
                r'^[\u4e00-\u9fa5a-zA-Z·]+$',
                message='姓名只能包含中文、字母和·'
            )
        ],
        verbose_name='姓名',
        db_index=True
    )
    gender = models.CharField(
        max_length=2,
        choices=GENDER_CHOICES,
        verbose_name='性别',
        db_index=True
    )
    birth_date = models.DateField(
        null=True,
        blank=True,
        verbose_name='出生日期'
    )
    phone = models.CharField(
        max_length=20,
        blank=True,
        default='',
        verbose_name='联系电话',
        help_text='老人本人的联系电话'
    )
    address = models.CharField(
        max_length=200,
        blank=True,
        default='',
        verbose_name='居住地址'
    )
    emergency_contact = models.CharField(
        max_length=20,
        blank=True,
        default='',
        verbose_name='紧急联系人'
    )
    emergency_phone = models.CharField(
        max_length=20,
        blank=True,
        default='',
        verbose_name='紧急联系电话'
    )
    health_conditions = models.TextField(
        blank=True,
        default='',
        verbose_name='健康状况'
    )
    allergies = models.TextField(
        blank=True,
        default='',
        verbose_name='过敏史'
    )
    age = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[
            MinValueValidator(1, message='年龄最小为1岁'),
            MaxValueValidator(120, message='年龄最大为120岁')
        ],
        verbose_name='年龄'
    )
    remark = models.CharField(
        max_length=50,
        blank=True,
        default='',
        verbose_name='备注'
    )
    family = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        limit_choices_to={'role': 'family'},
        verbose_name='家属'
    )
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间',
        db_index=True
    )
    update_time = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    @property
    def family_user_id(self):
        """返回关联家属的用户ID"""
        return self.family_id
    
    class Meta:
        db_table = 'elderly'
        ordering = ['-create_time']
        verbose_name = '老人'
        verbose_name_plural = '老人'
        indexes = [
            models.Index(fields=['family', 'create_time']),
        ]
    
    @property
    def plan_count(self):
        return self.plans.count()
    
    @property
    def record_count(self):
        return 0
    
    def has_related_data(self):
        """
        检查是否有关联数据
        """
        return self.plans.exists()
    
    def __str__(self):
        return self.name


class MedicationPlan(models.Model):
    FREQUENCY_CHOICES = [
        ('每日一次', '每日一次'),
        ('每日两次', '每日两次'),
        ('每日三次', '每日三次'),
    ]
    
    STATUS_CHOICES = [
        ('PENDING', '待生效'),
        ('ENABLED', '已生效'),
        ('DISABLED', '已禁用'),
    ]
    
    elderly = models.ForeignKey(
        Elder,
        on_delete=models.CASCADE,
        related_name='plans',
        verbose_name='老人'
    )
    family = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        limit_choices_to={'role': 'family'},
        verbose_name='家属'
    )
    medication_name = models.CharField(
        max_length=50,
        verbose_name='药物名称',
        db_index=True
    )
    dose = models.CharField(
        max_length=20,
        verbose_name='剂量'
    )
    medication_time = models.TimeField(
        verbose_name='服药时间',
        db_index=True,
        null=True,
        blank=True
    )
    medication_times = models.TextField(
        default='[]',
        blank=True,
        verbose_name='服药时间列表',
        help_text='JSON格式存储多个服药时间，如["08:00", "12:00", "18:00"]'
    )
    frequency = models.CharField(
        max_length=20,
        choices=FREQUENCY_CHOICES,
        default='每日一次',
        verbose_name='服药频率'
    )
    remark = models.CharField(
        max_length=100,
        blank=True,
        default='',
        verbose_name='备注'
    )
    effective_date = models.DateField(
        default=timezone.now,
        verbose_name='生效日期',
        db_index=True
    )
    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='PENDING',
        verbose_name='状态',
        db_index=True
    )
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间',
        db_index=True
    )
    update_time = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    class Meta:
        db_table = 'medication_plan'
        unique_together = ['elderly', 'medication_time', 'frequency']
        ordering = ['-create_time']
        verbose_name = '服药计划'
        verbose_name_plural = '服药计划'
        indexes = [
            models.Index(fields=['family', 'create_time']),
            models.Index(fields=['elderly', 'status']),
            models.Index(fields=['family', 'status']),
        ]
    
    def __str__(self):
        return f'{self.medication_name} - {self.elderly.name}'


class MedicationRecord(models.Model):
    STATUS_CHOICES = [
        ('TAKEN', '已服'),
        ('MISSED', '漏服'),
        ('MAKEUP', '手动补服'),
    ]
    
    plan = models.ForeignKey(
        MedicationPlan,
        on_delete=models.CASCADE,
        related_name='records',
        verbose_name='服药计划'
    )
    elderly = models.ForeignKey(
        Elder,
        on_delete=models.CASCADE,
        verbose_name='老人'
    )
    family = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        limit_choices_to={'role': 'family'},
        verbose_name='家属'
    )
    medication_status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        verbose_name='服药状态',
        db_index=True
    )
    actual_time = models.DateTimeField(
        verbose_name='实际服药时间',
        db_index=True
    )
    remark = models.CharField(
        max_length=50,
        blank=True,
        default='',
        verbose_name='备注'
    )
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间',
        db_index=True
    )
    update_time = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    class Meta:
        db_table = 'medication_record'
        ordering = ['-actual_time']
        verbose_name = '服药记录'
        verbose_name_plural = '服药记录'
        indexes = [
            models.Index(fields=['family', 'actual_time']),
            models.Index(fields=['elderly', 'actual_time']),
            models.Index(fields=['plan', 'actual_time']),
            models.Index(fields=['family', 'medication_status']),
        ]
    
    def __str__(self):
        return f'{self.plan.medication_name} - {self.elderly.name} - {self.get_medication_status_display()}'


class MissedAlert(models.Model):
    HANDLE_STATUS_CHOICES = [
        ('UNHANDLED', '未处理'),
        ('HANDLED_MAKEUP', '已处理-补服'),
        ('HANDLED_NO_MAKEUP', '已处理-不补服'),
        ('CORRECTED', '已纠正'),
    ]
    
    HANDLE_METHOD_CHOICES = [
        ('MAKEUP', '补服'),
        ('NO_MAKEUP', '不补服'),
        ('CORRECT', '纠正'),
    ]
    
    # 预警级别：家属端可见所有非已服，管理员端只接收EMERGENCY级别
    LEVEL_CHOICES = [
        ('REMIND', '服药提醒'),      # 预定时间前15分钟提醒
        ('WARNING1', '首次预警'),     # 超过15分钟未服药
        ('WARNING2', '再次预警'),     # 超过20分钟未服药
        ('EMERGENCY', '紧急预警'),    # 超过25分钟未服药（管理员可见）
    ]
    
    plan = models.ForeignKey(
        MedicationPlan,
        on_delete=models.CASCADE,
        related_name='alerts',
        verbose_name='服药计划'
    )
    elderly = models.ForeignKey(
        Elder,
        on_delete=models.CASCADE,
        verbose_name='老人'
    )
    family = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        limit_choices_to={'role': 'family'},
        verbose_name='家属'
    )
    alert_time = models.DateTimeField(
        verbose_name='预警时间',
        db_index=True
    )
    handle_status = models.CharField(
        max_length=20,
        choices=HANDLE_STATUS_CHOICES,
        default='UNHANDLED',
        verbose_name='处理状态',
        db_index=True
    )
    handle_method = models.CharField(
        max_length=20,
        choices=HANDLE_METHOD_CHOICES,
        null=True,
        blank=True,
        verbose_name='处理方式'
    )
    handle_time = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name='处理时间'
    )
    handle_remark = models.CharField(
        max_length=50,
        blank=True,
        default='',
        verbose_name='处理备注'
    )
    handle_user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='handled_alerts',
        verbose_name='处理人'
    )
    # 预警级别
    level = models.CharField(
        max_length=20,
        choices=LEVEL_CHOICES,
        default='WARNING1',
        verbose_name='预警级别',
        db_index=True
    )
    
    # 计划服药时间（允许null，用于兼容现有数据）
    scheduled_time = models.DateTimeField(
        verbose_name='计划服药时间',
        db_index=True,
        null=True,
        blank=True,
        help_text='该预警对应的计划服药时间'
    )
    
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间',
        db_index=True
    )
    
    class Meta:
        db_table = 'missed_alert'
        ordering = ['-alert_time']
        verbose_name = '漏服预警'
        verbose_name_plural = '漏服预警'
        indexes = [
            models.Index(fields=['family', 'alert_time']),
            models.Index(fields=['elderly', 'alert_time']),
            models.Index(fields=['family', 'handle_status']),
            models.Index(fields=['handle_status', 'alert_time']),
            models.Index(fields=['level', 'handle_status']),
            models.Index(fields=['scheduled_time']),
        ]
    
    def __str__(self):
        return f'{self.plan.medication_name} - {self.elderly.name} - {self.get_handle_status_display()}'


class PlanDraft(models.Model):
    family = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        verbose_name='家属'
    )
    elderly = models.ForeignKey(
        Elder,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        verbose_name='老人'
    )
    data_json = models.TextField(
        verbose_name='草稿数据'
    )
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间'
    )
    
    class Meta:
        db_table = 'plan_draft'
        ordering = ['-create_time']
        verbose_name = '服药计划草稿'
        verbose_name_plural = '服药计划草稿'
    
    def is_expired(self):
        """
        检查草稿是否过期（7天）
        """
        seven_days_ago = timezone.now() - timezone.timedelta(days=7)
        return self.create_time < seven_days_ago
    
    def __str__(self):
        return f'草稿 - {self.id}'


class CommonMedication(models.Model):
    name = models.CharField(
        max_length=50,
        unique=True,
        verbose_name='药品名称'
    )
    normal_dose = models.CharField(
        max_length=20,
        verbose_name='常规剂量'
    )
    create_time = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间'
    )
    update_time = models.DateTimeField(
        auto_now=True,
        verbose_name='更新时间'
    )
    
    class Meta:
        db_table = 'common_medication'
        ordering = ['name']
        verbose_name = '常用药品'
        verbose_name_plural = '常用药品'
    
    def __str__(self):
        return self.name
