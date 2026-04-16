from django.utils import timezone
from django.core.cache import cache
from .models import MedicationPlan, MedicationRecord, MissedAlert, Elder
import datetime
from dateutil.relativedelta import relativedelta


def calculate_date_range(range_type):
    """
    根据时间范围类型计算起止日期
    :param range_type: today, week, month, year, custom
    :return: (start_date, end_date)
    """
    now = timezone.now()
    today = now.date()
    
    if range_type == 'today':
        start_date = today
        end_date = today
    elif range_type == 'week':
        # 计算本周的开始（周一）和结束（周日）
        start_date = today - datetime.timedelta(days=today.weekday())
        end_date = start_date + datetime.timedelta(days=6)
    elif range_type == 'month':
        # 计算本月的开始和结束
        start_date = today.replace(day=1)
        end_date = (start_date + relativedelta(months=1)) - datetime.timedelta(days=1)
    elif range_type == 'year':
        # 计算本年的开始和结束
        start_date = today.replace(month=1, day=1)
        end_date = today.replace(month=12, day=31)
    else:  # custom
        # 默认为今天
        start_date = today
        end_date = today
    
    return start_date, end_date


def calculate_planned_count(plans, start_date, end_date):
    """
    计算应服计划数
    :param plans: 计划列表
    :param start_date: 开始日期
    :param end_date: 结束日期
    :return: 应服计划数
    """
    planned_count = 0
    days = (end_date - start_date).days + 1
    
    for plan in plans:
        # 计算频率系数
        frequency_coefficient = 1
        if plan.frequency == 'BID':  # 每日两次
            frequency_coefficient = 2
        elif plan.frequency == 'TID':  # 每日三次
            frequency_coefficient = 3
        elif plan.frequency == 'QID':  # 每日四次
            frequency_coefficient = 4
        
        # 计算该计划在日期范围内的应服次数
        planned_count += frequency_coefficient * days
    
    return planned_count


def calculate_actual_count(records):
    """
    计算实际服药次数（TAKEN + MAKEUP）
    :param records: 记录列表
    :return: 实际服药次数
    """
    return records.filter(medication_status__in=['TAKEN', 'MAKEUP']).count()


def calculate_recorded_count(records):
    """
    计算有记录的计划数
    :param records: 记录列表
    :return: 有记录的计划数
    """
    return records.count()


def calculate_missed_count(alerts):
    """
    计算漏服次数
    :param alerts: 预警列表
    :return: 漏服次数
    """
    return alerts.filter(handle_status__in=['UNHANDLED', 'HANDLED_MAKEUP', 'HANDLED_NO_MAKEUP']).count()


def calculate_alert_handled_rate(alerts):
    """
    计算预警处理率
    :param alerts: 预警列表
    :return: 预警处理率
    """
    total_alerts = alerts.count()
    if total_alerts == 0:
        return 0
    
    handled_alerts = alerts.filter(handle_status__in=['HANDLED_MAKEUP', 'HANDLED_NO_MAKEUP', 'CORRECTED']).count()
    return (handled_alerts / total_alerts) * 100


def get_family_stats(family, start_date, end_date):
    """
    获取家属的统计指标
    :param family: 家属对象
    :param start_date: 开始日期
    :param end_date: 结束日期
    :return: 统计指标字典
    """
    # 生成缓存键
    cache_key = f'family_stats_{family.id}_{start_date}_{end_date}'
    
    # 尝试从缓存获取
    cached_stats = cache.get(cache_key)
    if cached_stats:
        return cached_stats
    
    # 获取家属的所有老人
    elders = Elder.objects.filter(family=family)
    
    # 获取家属的所有已生效计划
    plans = MedicationPlan.objects.filter(
        family=family,
        status='ENABLED',
        effective_date__lte=end_date
    )
    
    # 计算应服计划数
    planned_count = calculate_planned_count(plans, start_date, end_date)
    
    # 获取日期范围内的服药记录
    records = MedicationRecord.objects.filter(
        family=family,
        actual_time__date__gte=start_date,
        actual_time__date__lte=end_date
    )
    
    # 计算实际服药次数
    actual_count = calculate_actual_count(records)
    
    # 计算有记录的计划数
    recorded_count = calculate_recorded_count(records)
    
    # 计算服药完成率
    medication_completion_rate = (actual_count / planned_count * 100) if planned_count > 0 else 0
    
    # 计算计划执行率
    plan_execution_rate = (recorded_count / planned_count * 100) if planned_count > 0 else 0
    
    # 获取日期范围内的预警
    alerts = MissedAlert.objects.filter(
        family=family,
        alert_time__date__gte=start_date,
        alert_time__date__lte=end_date
    )
    
    # 计算漏服次数
    missed_count = calculate_missed_count(alerts)
    
    # 计算预警处理率
    alert_handled_rate = calculate_alert_handled_rate(alerts)
    
    # 计算每日明细
    daily_details = []
    current_date = start_date
    while current_date <= end_date:
        day_records = records.filter(actual_time__date=current_date)
        day_alerts = alerts.filter(alert_time__date=current_date)
        
        # 计算当天的应服计划数
        day_plans = plans.filter(effective_date__lte=current_date)
        day_planned_count = calculate_planned_count(day_plans, current_date, current_date)
        
        # 计算当天的实际服药次数
        day_actual_count = calculate_actual_count(day_records)
        
        # 计算当天的漏服次数
        day_missed_count = calculate_missed_count(day_alerts)
        
        # 计算当天的完成率
        day_completion_rate = (day_actual_count / day_planned_count * 100) if day_planned_count > 0 else 0
        
        daily_details.append({
            'date': current_date,
            'planned_count': day_planned_count,
            'actual_count': day_actual_count,
            'missed_count': day_missed_count,
            'completion_rate': day_completion_rate
        })
        
        current_date += datetime.timedelta(days=1)
    
    stats = {
        'medication_completion_rate': medication_completion_rate,
        'missed_count': missed_count,
        'plan_execution_rate': plan_execution_rate,
        'alert_handled_rate': alert_handled_rate,
        'planned_count': planned_count,
        'actual_count': actual_count,
        'recorded_count': recorded_count,
        'total_alerts': alerts.count(),
        'handled_alerts': alerts.filter(handle_status__in=['HANDLED_MAKEUP', 'HANDLED_NO_MAKEUP', 'CORRECTED']).count(),
        'daily_details': daily_details,
        'start_date': start_date,
        'end_date': end_date
    }
    
    # 缓存结果，有效期5分钟
    cache.set(cache_key, stats, 300)
    
    return stats


def get_elder_stats(elder, start_date, end_date):
    """
    获取单个老人的统计指标
    :param elder: 老人对象
    :param start_date: 开始日期
    :param end_date: 结束日期
    :return: 统计指标字典
    """
    # 生成缓存键
    cache_key = f'elder_stats_{elder.id}_{start_date}_{end_date}'
    
    # 尝试从缓存获取
    cached_stats = cache.get(cache_key)
    if cached_stats:
        return cached_stats
    
    # 获取老人的所有已生效计划
    plans = MedicationPlan.objects.filter(
        elderly=elder,
        status='ENABLED',
        effective_date__lte=end_date
    )
    
    # 计算应服计划数
    planned_count = calculate_planned_count(plans, start_date, end_date)
    
    # 获取日期范围内的服药记录
    records = MedicationRecord.objects.filter(
        elderly=elder,
        actual_time__date__gte=start_date,
        actual_time__date__lte=end_date
    )
    
    # 计算实际服药次数
    actual_count = calculate_actual_count(records)
    
    # 计算有记录的计划数
    recorded_count = calculate_recorded_count(records)
    
    # 计算服药完成率
    medication_completion_rate = (actual_count / planned_count * 100) if planned_count > 0 else 0
    
    # 计算计划执行率
    plan_execution_rate = (recorded_count / planned_count * 100) if planned_count > 0 else 0
    
    # 获取日期范围内的预警
    alerts = MissedAlert.objects.filter(
        elderly=elder,
        alert_time__date__gte=start_date,
        alert_time__date__lte=end_date
    )
    
    # 计算漏服次数
    missed_count = calculate_missed_count(alerts)
    
    # 计算预警处理率
    alert_handled_rate = calculate_alert_handled_rate(alerts)
    
    stats = {
        'medication_completion_rate': medication_completion_rate,
        'missed_count': missed_count,
        'plan_execution_rate': plan_execution_rate,
        'alert_handled_rate': alert_handled_rate,
        'planned_count': planned_count,
        'actual_count': actual_count,
        'recorded_count': recorded_count,
        'total_alerts': alerts.count(),
        'handled_alerts': alerts.filter(handle_status__in=['HANDLED_MAKEUP', 'HANDLED_NO_MAKEUP', 'CORRECTED']).count()
    }
    
    # 缓存结果，有效期5分钟
    cache.set(cache_key, stats, 300)
    
    return stats
