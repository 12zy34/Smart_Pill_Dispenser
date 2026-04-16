from django.test import TestCase
from accounts.models import User
from elders.models import Elder, MedicationPlan, MedicationRecord, MissedAlert
from django.utils import timezone
import datetime

class UserTest(TestCase):
    def setUp(self):
        # 创建测试用户
        self.user = User.objects.create_user(
            phone='13800138000',
            password='123456',
            role='family'
        )
    
    def test_user_creation(self):
        """测试用户创建"""
        # 验证用户是否创建成功
        self.assertIsInstance(self.user, User)
        self.assertEqual(self.user.phone, '13800138000')
        self.assertEqual(self.user.role, 'family')
        self.assertTrue(self.user.check_password('123456'))
    
    def test_password_lock(self):
        """测试密码锁定功能"""
        # 模拟多次登录失败
        for _ in range(3):
            self.user.record_failed_login()
        
        # 验证用户是否被锁定
        self.assertTrue(self.user.is_locked)
        
        # 验证锁定时间
        self.assertIsNotNone(self.user.lock_time)
    
    def test_plan_uniqueness(self):
        """测试计划唯一性"""
        # 创建老人
        elder = Elder.objects.create(
            name='测试老人',
            gender='男',
            family=self.user
        )
        
        # 创建第一个计划
        plan1 = MedicationPlan.objects.create(
            elderly=elder,
            family=self.user,
            medication_name='测试药物',
            dose='1片',
            medication_time=datetime.time(8, 0),
            frequency='每日一次',
            status='ENABLED'
        )
        
        # 尝试创建相同时间和频率的计划，应该失败
        with self.assertRaises(Exception):
            MedicationPlan.objects.create(
                elderly=elder,
                family=self.user,
                medication_name='测试药物2',
                dose='1片',
                medication_time=datetime.time(8, 0),
                frequency='每日一次',
                status='ENABLED'
            )

class MedicationTest(TestCase):
    def setUp(self):
        # 创建测试用户和老人
        self.user = User.objects.create_user(
            phone='13800138000',
            password='123456',
            role='family'
        )
        self.elder = Elder.objects.create(
            name='测试老人',
            gender='男',
            family=self.user
        )
        # 创建测试计划
        self.plan = MedicationPlan.objects.create(
            elderly=self.elder,
            family=self.user,
            medication_name='测试药物',
            dose='1片',
            medication_time=datetime.time(8, 0),
            frequency='每日一次',
            status='ENABLED'
        )
    
    def test_missed_medication_logic(self):
        """测试漏服判定逻辑"""
        # 模拟当前时间为计划时间后1小时（漏服）
        alert_time = timezone.now()
        plan_time = alert_time.replace(hour=8, minute=0, second=0, microsecond=0)
        
        # 如果当前时间早于计划时间，调整计划时间为1小时前
        if alert_time < plan_time:
            plan_time = alert_time - datetime.timedelta(hours=1)
            self.plan.medication_time = plan_time.time()
            self.plan.save()
        
        # 创建漏服预警
        alert = MissedAlert.objects.create(
            plan=self.plan,
            elderly=self.elder,
            family=self.user,
            alert_time=alert_time,
            handle_status='UNHANDLED'
        )
        
        # 验证预警是否创建成功
        self.assertIsInstance(alert, MissedAlert)
        self.assertEqual(alert.handle_status, 'UNHANDLED')
        self.assertEqual(alert.plan, self.plan)
    
    def test_medication_record_creation(self):
        """测试服药记录创建"""
        # 创建服药记录
        record = MedicationRecord.objects.create(
            plan=self.plan,
            elderly=self.elder,
            family=self.user,
            medication_status='TAKEN',
            actual_time=timezone.now()
        )
        
        # 验证记录是否创建成功
        self.assertIsInstance(record, MedicationRecord)
        self.assertEqual(record.medication_status, 'TAKEN')
        self.assertEqual(record.plan, self.plan)
