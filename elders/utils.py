import re
import datetime
from django.utils import timezone
from django.conf import settings
from .models import CommonMedication


def check_dose_warning(medication_name, dose):
    """
    检查剂量合理性
    :param medication_name: 药物名称
    :param dose: 剂量，如"1片"
    :return: 警告字符串或None
    """
    # 解析剂量
    dose_match = re.match(r'^(\d+(\.\d+)?)\s*(片|粒|克|毫克|袋)$', dose)
    if not dose_match:
        return None
    
    dose_value = float(dose_match.group(1))
    dose_unit = dose_match.group(3)
    
    # 查询CommonMedication表
    common_meds = CommonMedication.objects.all()
    for med in common_meds:
        if med.name in medication_name:
            return f"{med.name}常规剂量为{med.normal_dose}"
    
    # 通用剂量检查
    if dose_unit in ['片', '粒'] and dose_value > 5:
        return "常规片剂/胶囊剂量一般不超过5片"
    if dose_unit in ['克'] and dose_value > 1:
        return "常规克级剂量一般不超过1克"
    if dose_unit in ['毫克'] and dose_value > 1000:
        return "常规毫克级剂量一般不超过1000毫克"
    
    return None


def validate_actual_time(plan, actual_time):
    """
    验证实际服药时间是否在合理范围内
    :param plan: 服药计划对象
    :param actual_time: 实际服药时间（datetime对象）
    :return: (是否有效, 错误信息)
    """
    # 获取计划时间
    plan_time = plan.medication_time
    
    # 构建当天的计划时间
    today = actual_time.date()
    plan_datetime = datetime.datetime.combine(today, plan_time)
    
    # 计算时间范围：计划时间前1小时到计划时间后24小时
    start_time = plan_datetime - datetime.timedelta(hours=1)
    end_time = plan_datetime + datetime.timedelta(hours=24)
    
    # 检查实际时间是否在范围内
    if start_time <= actual_time <= end_time:
        return (True, None)
    else:
        # 格式化时间显示
        start_str = start_time.strftime('%Y-%m-%d %H:%M')
        end_str = end_time.strftime('%Y-%m-%d %H:%M')
        return (False, f'实际服药时间必须在 {start_str} 至 {end_str} 之间')


def check_missed_plans():
    """
    分级漏服预警机制
    - 预定时间前15分钟：提醒用户准备服药
    - 超过预定时间15分钟：首次预警
    - 超过预定时间20分钟：再次预警
    - 超过预定时间25分钟：紧急预警（管理员可见）
    """
    from .models import MedicationPlan, MedicationRecord, MissedAlert
    from common.models import SystemConfig
    import pytz
    
    # 获取当前日期和时间（全部使用本地时区，并移除时区信息用于比较）
    current_tz = pytz.timezone(settings.TIME_ZONE)
    today = timezone.localdate()
    now = datetime.datetime.now()  # 无时区的本地时间
    
    # 查询所有已生效且生效日期≤今天的计划
    enabled_plans = MedicationPlan.objects.filter(
        status='ENABLED',
        effective_date__lte=today
    )
    
    for plan in enabled_plans:
        # 跳过没有服药时间的计划
        if not plan.medication_time:
            continue
        
        # 计算今天的计划时间（无时区）
        plan_datetime = datetime.datetime.combine(today, plan.medication_time)
        
        # 计算各个关键时间点（无时区）
        warning1_time = plan_datetime + datetime.timedelta(minutes=15)    # 超15分钟首次预警
        warning2_time = plan_datetime + datetime.timedelta(minutes=20)    # 超20分钟再次预警
        emergency_time = plan_datetime + datetime.timedelta(minutes=25)   # 超25分钟紧急预警
        
        # 检查今天的服药记录
        today_records = MedicationRecord.objects.filter(
            plan=plan,
            actual_time__date=today
        )
        has_taken = today_records.filter(medication_status__in=['TAKEN', 'MAKEUP']).exists()
        
        # 如果已服药，跳过并更新预警状态
        if has_taken:
            # 使用plan和alert_time来定位旧数据（兼容没有scheduled_time的旧记录）
            MissedAlert.objects.filter(
                plan=plan,
                alert_time__date=today,
                handle_status='UNHANDLED'
            ).update(handle_status='HANDLED_MAKEUP')
            continue
        
        # 只处理已经超过首次预警时间（15分钟后）的情况
        if now < warning1_time:
            continue
        
        # 尝试查找现有记录（兼容旧数据，按plan和alert_time日期匹配）
        existing_alert = MissedAlert.objects.filter(
            plan=plan,
            alert_time__date=today
        ).first()
        
        # 带时区的时间（用于存储）
        plan_datetime_aware = timezone.make_aware(plan_datetime)
        
        if existing_alert:
            alert = existing_alert
            created = False
        else:
            # 创建新记录
            alert = MissedAlert.objects.create(
                plan=plan,
                elderly=plan.elderly,
                family=plan.family,
                alert_time=warning1_time,  # 存储无时区时间，Django会添加默认时区
                scheduled_time=plan_datetime_aware,
                level='WARNING1',
                handle_status='UNHANDLED'
            )
            created = True
        
        # 根据当前时间更新预警级别
        if now >= emergency_time:
            # 超过25分钟，升级为紧急预警
            if alert.level != 'EMERGENCY':
                alert.level = 'EMERGENCY'
                alert.alert_time = emergency_time
                alert.save()
                print(f'升级紧急预警: {plan.medication_name} - {plan.elderly.name} (超25分钟)')
        elif now >= warning2_time:
            # 超过20分钟，再次预警
            if alert.level not in ['WARNING2', 'EMERGENCY']:
                alert.level = 'WARNING2'
                alert.alert_time = warning2_time
                alert.save()
                print(f'再次预警: {plan.medication_name} - {plan.elderly.name} (超20分钟)')
        elif created:
            print(f'首次预警: {plan.medication_name} - {plan.elderly.name} (超15分钟)')

    return f'检查完成，共检查 {enabled_plans.count()} 个计划'
