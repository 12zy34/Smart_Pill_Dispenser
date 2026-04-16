import json
from rest_framework import serializers
from accounts.models import User
from elders.models import Elder, MedicationPlan, MedicationRecord, MissedAlert


class UserSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    relationship_display = serializers.CharField(source='get_relationship_display', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'phone', 'role', 'role_display', 'display_name', 'status',
                  'real_name', 'email', 'relationship', 'relationship_display', 'create_time']
    
    def get_display_name(self, obj):
        """获取显示名称"""
        if obj.role == 'family':
            return obj.real_name or obj.phone or obj.username
        return obj.username


class FamilyInfoSerializer(serializers.ModelSerializer):
    """家属详细信息序列化器（用于管理员查看）"""
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    relationship_display = serializers.CharField(source='get_relationship_display', read_only=True)
    elders_count = serializers.SerializerMethodField()
    elders_names = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'phone', 'real_name', 'email', 'relationship', 'relationship_display',
                  'role', 'role_display', 'status', 'elders_count', 'elders_names',
                  'create_time', 'update_time']
    
    def get_elders_count(self, obj):
        """获取关联老人数量"""
        return obj.elder_set.count()
    
    def get_elders_names(self, obj):
        """获取关联老人姓名列表"""
        return list(obj.elder_set.values_list('name', flat=True))


class ElderSerializer(serializers.ModelSerializer):
    family_name = serializers.CharField(source='family.phone', read_only=True)
    plan_count = serializers.IntegerField(read_only=True)
    gender_display = serializers.CharField(source='get_gender_display', read_only=True)
    family_user_id = serializers.IntegerField(source='family_id', read_only=True)
    family_user_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Elder
        fields = ['id', 'name', 'gender', 'gender_display', 'birth_date', 'age',
                  'phone', 'address', 'emergency_contact', 'emergency_phone',
                  'health_conditions', 'allergies', 'remark',
                  'family', 'family_name', 'family_user_id', 'family_user_name',
                  'plan_count', 'create_time', 'update_time']
        read_only_fields = ['family', 'create_time', 'update_time']
    
    def get_family_user_name(self, obj):
        """获取关联家属的显示名称"""
        if obj.family:
            return obj.family.real_name or obj.family.phone or obj.family.username
        return None
    
    def validate(self, data):
        """验证数据"""
        # 确保性别字段正确
        if 'gender' in data:
            if data['gender'] not in ['男', '女']:
                raise serializers.ValidationError({'gender': '性别必须是"男"或"女"'})
        return data


class MedicationPlanSerializer(serializers.ModelSerializer):
    elderly_name = serializers.CharField(source='elderly.name', read_only=True)
    family_name = serializers.CharField(source='family.phone', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    frequency_display = serializers.CharField(source='get_frequency_display', read_only=True)
    medication_time_display = serializers.SerializerMethodField()
    
    class Meta:
        model = MedicationPlan
        fields = ['id', 'elderly', 'elderly_name', 'family', 'family_name',
                  'medication_name', 'dose', 'medication_time', 'medication_time_display',
                  'medication_times',
                  'frequency', 'frequency_display', 'remark', 'effective_date',
                  'status', 'status_display', 'create_time', 'update_time']
        read_only_fields = ['family', 'create_time', 'update_time']
    
    def get_medication_time_display(self, obj):
        """格式化服药时间显示"""
        if obj.medication_time:
            return obj.medication_time.strftime('%H:%M')
        return ''
    
    def to_internal_value(self, data):
        """将输入数据转换为内部值"""
        # 处理 medication_times 字段
        if 'medication_times' in data:
            times = data['medication_times']
            if isinstance(times, list):
                data = dict(data)
                data['medication_times'] = json.dumps(times)
        return super().to_internal_value(data)
    
    def to_representation(self, instance):
        """将实例转换为表示数据"""
        ret = super().to_representation(instance)
        # 将 medication_times 从 JSON 字符串解析为列表
        try:
            if instance.medication_times:
                ret['medication_times'] = json.loads(instance.medication_times)
            else:
                ret['medication_times'] = []
        except:
            ret['medication_times'] = []
        return ret


class MedicationRecordSerializer(serializers.ModelSerializer):
    elderly_name = serializers.CharField(source='elderly.name', read_only=True)
    plan_name = serializers.CharField(source='plan.medication_name', read_only=True)
    family_name = serializers.CharField(source='family.phone', read_only=True)
    status_display = serializers.CharField(source='get_medication_status_display', read_only=True)
    
    class Meta:
        model = MedicationRecord
        fields = ['id', 'plan', 'plan_name', 'elderly', 'elderly_name', 
                  'family', 'family_name', 'medication_status', 'status_display',
                  'actual_time', 'remark', 'create_time', 'update_time']
        read_only_fields = ['family', 'create_time', 'update_time']


class MissedAlertSerializer(serializers.ModelSerializer):
    elderly_name = serializers.CharField(source='elderly.name', read_only=True)
    plan_name = serializers.CharField(source='plan.medication_name', read_only=True)
    family_name = serializers.CharField(source='family.phone', read_only=True)
    handle_status_display = serializers.CharField(source='get_handle_status_display', read_only=True)
    handle_method_display = serializers.CharField(source='get_handle_method_display', read_only=True)
    handle_user_name = serializers.CharField(source='handle_user.phone', read_only=True)
    level_display = serializers.CharField(source='get_level_display', read_only=True)
    
    class Meta:
        model = MissedAlert
        fields = ['id', 'plan', 'plan_name', 'elderly', 'elderly_name',
                  'family', 'family_name', 'alert_time',
                  'handle_status', 'handle_status_display',
                  'handle_method', 'handle_method_display',
                  'handle_time', 'handle_remark', 'handle_user', 'handle_user_name',
                  'create_time', 'level', 'level_display', 'scheduled_time']
        read_only_fields = ['family', 'create_time', 'level', 'scheduled_time']


class DashboardStatsSerializer(serializers.Serializer):
    """仪表板统计数据序列化器"""
    elders_count = serializers.IntegerField()
    plans_count = serializers.IntegerField()
    records_count = serializers.IntegerField()
    alerts_count = serializers.IntegerField()
    users_count = serializers.IntegerField(required=False)
