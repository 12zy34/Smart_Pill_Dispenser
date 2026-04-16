from rest_framework import viewsets, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action
from django.contrib.auth import authenticate
from django.utils import timezone
from .serializers import (UserSerializer, ElderSerializer, MedicationPlanSerializer,
                          MedicationRecordSerializer, MissedAlertSerializer, FamilyInfoSerializer)
from accounts.models import User
from elders.models import Elder, MedicationPlan, MedicationRecord, MissedAlert


class IsFamilyUser(permissions.BasePermission):
    """仅允许家属用户访问"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'family'


class IsFamilyOrAdmin(permissions.BasePermission):
    """允许家属或管理员访问"""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.user.role in ['family', 'admin']


class IsAdminUser(permissions.BasePermission):
    """仅允许管理员用户访问"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """管理员可以查看所有用户，家属只能查看自己"""
        user = self.request.user
        if user.role == 'admin':
            return User.objects.all()
        return User.objects.filter(id=user.id)


class ElderViewSet(viewsets.ModelViewSet):
    serializer_class = ElderSerializer
    permission_classes = [IsAuthenticated, IsFamilyOrAdmin]
    
    def get_queryset(self):
        """家属只能查看自己的老人，管理员可以查看所有老人"""
        user = self.request.user
        if user.role == 'admin':
            queryset = Elder.objects.all()
        else:
            queryset = Elder.objects.filter(family=user)
        
        # 支持按性别筛选
        gender = self.request.query_params.get('gender')
        if gender:
            queryset = queryset.filter(gender=gender)
        
        # 支持按姓名搜索
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(name__icontains=search)
        
        return queryset
    
    def perform_create(self, serializer):
        """创建时自动关联当前用户"""
        serializer.save(family=self.request.user)
    
    def update(self, request, *args, **kwargs):
        """更新老人信息"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # 权限检查：家属只能更新自己的老人
        if request.user.role == 'family' and instance.family != request.user:
            return Response({'error': '无权修改此老人信息'}, status=status.HTTP_403_FORBIDDEN)
        
        # 允许更新的字段
        allowed_fields = [
            'name', 'gender', 'birth_date', 'phone', 'address',
            'emergency_contact', 'emergency_phone',
            'health_conditions', 'allergies', 'remark', 'age'
        ]
        
        # 只提取允许的字段
        data = {k: v for k, v in request.data.items() if k in allowed_fields}
        
        serializer = self.get_serializer(instance, data=data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        return Response(serializer.data)


class MedicationPlanViewSet(viewsets.ModelViewSet):
    serializer_class = MedicationPlanSerializer
    permission_classes = [IsAuthenticated, IsFamilyOrAdmin]
    
    def get_queryset(self):
        """家属只能查看自己的服药计划，管理员可以查看所有"""
        user = self.request.user
        if user.role == 'admin':
            queryset = MedicationPlan.objects.all()
        else:
            queryset = MedicationPlan.objects.filter(family=user)
        
        # 支持按老人筛选
        elderly_id = self.request.query_params.get('elderly')
        if elderly_id:
            queryset = queryset.filter(elderly_id=elderly_id)
        
        # 支持按状态筛选
        plan_status = self.request.query_params.get('status')
        if plan_status:
            queryset = queryset.filter(status=plan_status)
        
        return queryset
    
    def perform_create(self, serializer):
        """创建时自动关联当前用户"""
        serializer.save(family=self.request.user)


class MedicationRecordViewSet(viewsets.ModelViewSet):
    serializer_class = MedicationRecordSerializer
    permission_classes = [IsAuthenticated, IsFamilyOrAdmin]
    
    def get_queryset(self):
        """家属只能查看自己的服药记录，管理员可以查看所有"""
        user = self.request.user
        if user.role == 'admin':
            queryset = MedicationRecord.objects.all()
        else:
            queryset = MedicationRecord.objects.filter(family=user)
        
        # 支持按老人筛选
        elderly_id = self.request.query_params.get('elderly')
        if elderly_id:
            queryset = queryset.filter(elderly_id=elderly_id)
        
        # 支持按计划筛选
        plan_id = self.request.query_params.get('plan')
        if plan_id:
            queryset = queryset.filter(plan_id=plan_id)
        
        # 支持按状态筛选
        med_status = self.request.query_params.get('status')
        if med_status:
            queryset = queryset.filter(medication_status=med_status)
        
        return queryset
    
    def perform_create(self, serializer):
        """创建时自动关联当前用户"""
        serializer.save(family=self.request.user)


class MissedAlertViewSet(viewsets.ModelViewSet):
    serializer_class = MissedAlertSerializer
    permission_classes = [IsAuthenticated, IsFamilyOrAdmin]
    
    def get_queryset(self):
        """
        家属查看所有未处理的预警（所有级别）
        管理员只接收紧急预警（EMERGENCY级别）
        """
        user = self.request.user
        if user.role == 'admin':
            # 管理员只接收紧急预警
            queryset = MissedAlert.objects.filter(level='EMERGENCY', handle_status='UNHANDLED')
        else:
            # 家属接收所有未处理的预警
            queryset = MissedAlert.objects.filter(family=user, handle_status='UNHANDLED')
        
        # 支持按老人筛选
        elderly_id = self.request.query_params.get('elderly')
        if elderly_id:
            queryset = queryset.filter(elderly_id=elderly_id)
        
        # 支持按处理状态筛选（主要用于家属端查看已处理记录）
        handle_status = self.request.query_params.get('handle_status')
        if handle_status:
            # 如果传入 HANDLED，查询所有已处理的状态（不包括 UNHANDLED）
            if handle_status == 'HANDLED':
                queryset = queryset.exclude(handle_status='UNHANDLED')
                # 如果是家属，只查看自己的
                if user.role != 'admin':
                    queryset = queryset.filter(family=user)
                # 如果是管理员，查看所有级别的已处理记录
                else:
                    queryset = MissedAlert.objects.all().exclude(handle_status='UNHANDLED')
            else:
                queryset = queryset.filter(handle_status=handle_status)
        
        return queryset
    
    @action(detail=True, methods=['post'])
    def handle(self, request, pk=None):
        """处理漏服预警"""
        alert = self.get_object()
        
        # 权限检查
        if request.user.role == 'family' and alert.family != request.user:
            return Response({'error': '无权处理此预警'}, status=status.HTTP_403_FORBIDDEN)
        
        # 检查是否已经处理过
        if alert.handle_status != 'UNHANDLED':
            return Response({'error': '该预警已经处理过了'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 获取处理参数
        action = request.data.get('action', 'MAKEUP')
        remark = request.data.get('remark', '')
        
        # 验证处理方式
        if action not in ['MAKEUP', 'SKIP']:
            return Response({'error': '无效的处理方式'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 更新预警状态
        if action == 'MAKEUP':
            alert.handle_status = 'HANDLED_MAKEUP'
        else:
            alert.handle_status = 'HANDLED_NO_MAKEUP'
        
        alert.handle_remark = remark
        alert.handle_time = timezone.now()
        alert.handle_user = request.user
        alert.save()
        
        # 如果是补服，创建一条补服记录
        if action == 'MAKEUP':
            from elders.models import MedicationRecord
            MedicationRecord.objects.create(
                elderly=alert.elderly,
                plan=alert.plan,
                family=alert.family,
                medication_status='MAKEUP',
                actual_time=timezone.now(),
                remark=f'漏服预警处理：补服。备注：{remark}' if remark else '漏服预警处理：补服'
            )
        
        return Response({
            'message': '处理成功',
            'alert': MissedAlertSerializer(alert).data
        })


class LoginView(APIView):
    permission_classes = [AllowAny]
    
    def post(self, request):
        role = request.data.get('role')
        account = request.data.get('account')
        password = request.data.get('password')
        
        if role == 'family':
            user = User.objects.filter(phone=account, role='family').first()
        else:
            user = User.objects.filter(username=account, role='admin').first()
        
        if not user:
            return Response({'error': '账号不存在'}, status=status.HTTP_401_UNAUTHORIZED)
        
        # 检查账号状态
        if user.status != 'ENABLED':
            return Response({'error': '账号已被禁用'}, status=status.HTTP_403_FORBIDDEN)
        
        # 检查是否锁定
        if user.is_locked:
            remaining = user.get_remaining_lock_minutes()
            return Response({'error': f'账号已被锁定，请{remaining}分钟后再试'}, status=status.HTTP_403_FORBIDDEN)
        
        # 验证密码
        if not user.check_password(password):
            user.record_failed_login()
            return Response({'error': '密码错误'}, status=status.HTTP_401_UNAUTHORIZED)
        
        # 重置失败计数
        user.reset_failed_login()
        
        # 获取或创建Token
        token, created = Token.objects.get_or_create(user=user)
        
        return Response({
            'token': token.key,
            'user': UserSerializer(user).data
        })


class RegisterView(APIView):
    permission_classes = [AllowAny]
    
    def post(self, request):
        phone = request.data.get('phone')
        password = request.data.get('password')
        password2 = request.data.get('password2')
        
        # 验证必填字段
        if not phone or not password:
            return Response({'error': '手机号和密码不能为空'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证手机号格式
        import re
        if not re.match(r'^1[3-9]\d{9}$', phone):
            return Response({'error': '手机号格式不正确'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证手机号唯一性
        if User.objects.filter(phone=phone).exists():
            return Response({'error': '该手机号已注册'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证密码格式
        if not 6 <= len(password) <= 16:
            return Response({'error': '密码长度必须在6-16位之间'}, status=status.HTTP_400_BAD_REQUEST)
        
        if not re.match(r'^(?=.*[A-Za-z])(?=.*\d).+$', password):
            return Response({'error': '密码必须包含字母和数字'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证密码唯一性（不能与其他用户的密码相同）
        password_exists = False
        for existing_user in User.objects.all():
            if existing_user.check_password(password):
                password_exists = True
                break
        if password_exists:
            return Response({'error': '该密码已被其他用户使用，请设置不同的密码'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 验证两次密码一致
        if password2 and password != password2:
            return Response({'error': '两次密码输入不一致'}, status=status.HTTP_400_BAD_REQUEST)
        
        # 创建用户
        user = User.objects.create(
            username=phone,
            phone=phone,
            role='family',
            status='ENABLED'
        )
        user.set_password(password)
        user.save()
        
        # 创建Token
        token, created = Token.objects.get_or_create(user=user)
        
        return Response({
            'token': token.key,
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        # 删除Token
        Token.objects.filter(user=request.user).delete()
        return Response({'message': '退出成功'})


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        return Response(UserSerializer(request.user).data)
    
    def put(self, request):
        """更新用户信息"""
        user = request.user
        
        # 家属可以修改的信息
        if user.role == 'family':
            # 修改手机号
            if request.data.get('phone'):
                new_phone = request.data.get('phone')
                import re
                if not re.match(r'^1[3-9]\d{9}$', new_phone):
                    return Response({'error': '手机号格式不正确'}, status=status.HTTP_400_BAD_REQUEST)
                if User.objects.filter(phone=new_phone).exclude(id=user.id).exists():
                    return Response({'error': '该手机号已被使用'}, status=status.HTTP_400_BAD_REQUEST)
                user.phone = new_phone
                user.username = new_phone
            
            # 修改真实姓名
            if request.data.get('real_name') is not None:
                user.real_name = request.data.get('real_name', '')
            
            # 修改邮箱
            if request.data.get('email') is not None:
                user.email = request.data.get('email', '')
            
            # 修改与老人关系
            if request.data.get('relationship') is not None:
                user.relationship = request.data.get('relationship', '')
        
        user.save()
        return Response(UserSerializer(user).data)


class FamilyListView(APIView):
    """家属列表（仅管理员可访问）"""
    permission_classes = [IsAuthenticated, IsAdminUser]
    
    def get(self, request):
        """获取所有家属列表"""
        families = User.objects.filter(role='family')
        serializer = FamilyInfoSerializer(families, many=True)
        return Response(serializer.data)


class FamilyDetailView(APIView):
    """家属详情（仅管理员可访问）"""
    permission_classes = [IsAuthenticated, IsAdminUser]
    
    def get(self, request, pk):
        """获取单个家属详情"""
        try:
            family = User.objects.get(pk=pk, role='family')
            serializer = FamilyInfoSerializer(family)
            return Response(serializer.data)
        except User.DoesNotExist:
            return Response({'error': '家属不存在'}, status=status.HTTP_404_NOT_FOUND)


class DashboardStatsView(APIView):
    """仪表板统计数据"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        
        if user.role == 'family':
            # 家属统计数据
            elders_count = Elder.objects.filter(family=user).count()
            plans_count = MedicationPlan.objects.filter(family=user, status='ENABLED').count()
            records_count = MedicationRecord.objects.filter(family=user).count()
            alerts_count = MissedAlert.objects.filter(family=user, handle_status='UNHANDLED').count()
            
            return Response({
                'elders_count': elders_count,
                'plans_count': plans_count,
                'records_count': records_count,
                'alerts_count': alerts_count,
            })
        else:
            # 管理员统计数据
            users_count = User.objects.filter(role='family').count()
            elders_count = Elder.objects.count()
            plans_count = MedicationPlan.objects.filter(status='ENABLED').count()
            alerts_count = MissedAlert.objects.filter(handle_status='UNHANDLED').count()
            
            return Response({
                'users_count': users_count,
                'elders_count': elders_count,
                'plans_count': plans_count,
                'alerts_count': alerts_count,
            })


class StatsView(APIView):
    """详细统计数据API"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        elderly_id = request.query_params.get('elderly')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        # 基础查询集
        if user.role == 'admin':
            records = MedicationRecord.objects.all()
            elders = Elder.objects.all()
        else:
            records = MedicationRecord.objects.filter(family=user)
            elders = Elder.objects.filter(family=user)
        
        # 按老人筛选
        if elderly_id:
            records = records.filter(elderly_id=elderly_id)
            elders = elders.filter(id=elderly_id)
        
        # 按日期筛选（使用actual_time__date按日期部分筛选）
        if start_date:
            records = records.filter(actual_time__date__gte=start_date)
        if end_date:
            records = records.filter(actual_time__date__lte=end_date)
        
        # 计算统计数据
        total_records = records.count()
        taken_count = records.filter(medication_status='TAKEN').count()
        missed_count = records.filter(medication_status='MISSED').count()
        makeup_count = records.filter(medication_status='MAKEUP').count()
        
        # 服药率
        if total_records > 0:
            compliance_rate = round((taken_count + makeup_count) / total_records * 100, 1)
        else:
            compliance_rate = 0
        
        # 状态分布
        status_distribution = {
            'taken': taken_count,
            'missed': missed_count,
            'makeup': makeup_count
        }
        
        # 每日趋势（最近7天）
        from django.db.models import Count, Case, When, IntegerField
        from datetime import datetime, timedelta
        
        daily_trend = []
        for i in range(6, -1, -1):
            date = (datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d')
            day_records = records.filter(actual_time__date=date)
            daily_trend.append({
                'date': date[5:],  # 只显示月-日
                'taken': day_records.filter(medication_status='TAKEN').count(),
                'missed': day_records.filter(medication_status='MISSED').count()
            })
        
        # 老人服药率对比
        elder_comparison = []
        for elder in elders:
            elder_records = records.filter(elderly=elder)
            elder_total = elder_records.count()
            if elder_total > 0:
                elder_taken = elder_records.filter(medication_status__in=['TAKEN', 'MAKEUP']).count()
                elder_rate = round(elder_taken / elder_total * 100, 1)
                elder_comparison.append({
                    'name': elder.name,
                    'rate': elder_rate
                })
        
        return Response({
            'total_records': total_records,
            'taken_count': taken_count,
            'missed_count': missed_count,
            'makeup_count': makeup_count,
            'compliance_rate': compliance_rate,
            'status_distribution': status_distribution,
            'daily_trend': daily_trend,
            'elder_comparison': elder_comparison
        })
