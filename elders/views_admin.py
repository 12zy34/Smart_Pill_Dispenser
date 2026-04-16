from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from django.core.paginator import Paginator
from django.utils import timezone
from accounts.decorators import admin_required
from common.utils import log_operation
from common.export_utils import export_queryset
from .models import Elder, MedicationPlan, MissedAlert, CommonMedication


@login_required
@admin_required
def admin_elder_list(request):
    """
    管理员老人列表视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    
    # 基础查询
    queryset = Elder.objects.select_related('family')
    
    # 按家属筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    
    # 获取所有家属用于筛选
    families = queryset.values_list('family_id', 'family__username').distinct()
    
    return render(request, 'admin/admin_elder_list.html', {
        'elders': queryset,
        'families': families,
        'selected_family': family_id
    })


@login_required
@admin_required
def admin_elder_detail(request, pk):
    """
    管理员老人详情视图
    """
    elder = get_object_or_404(Elder, pk=pk)
    plans = MedicationPlan.objects.filter(elderly=elder).select_related('family')
    
    return render(request, 'admin/admin_elder_detail.html', {
        'elder': elder,
        'plans': plans
    })


@login_required
@admin_required
def admin_plan_list(request):
    """
    管理员计划列表视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    
    # 基础查询
    queryset = MedicationPlan.objects.select_related('elderly', 'family')
    
    # 筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    
    # 获取所有家属和老人用于筛选
    families = queryset.values_list('family_id', 'family__username').distinct()
    elderlys = queryset.values_list('elderly_id', 'elderly__name').distinct()
    
    return render(request, 'admin/admin_plan_list.html', {
        'plans': queryset,
        'families': families,
        'elderlys': elderlys,
        'selected_family': family_id,
        'selected_elderly': elderly_id
    })


@login_required
@admin_required
def plan_export_admin(request):
    """
    管理员计划导出视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MedicationPlan.objects.select_related('elderly', 'family')
    
    # 筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    
    # 字段映射
    field_mapping = {
        'family__username': ('家属', None),
        'elderly__name': ('老人姓名', None),
        'medication_name': ('药品名称', None),
        'dose': ('剂量', None),
        'medication_time': ('服药时间', None),
        'frequency': ('频率', None),
        'effective_date': ('生效日期', None),
        'status': ('状态', None),
        'create_time': ('创建时间', None)
    }
    
    # 导出文件
    filename = f'服药计划_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
    
    # 记录日志
    log_operation(request.user, 'PLAN_EXPORT_ADMIN', f'导出服药计划，共{queryset.count()}条', 'SUCCESS', request)
    
    return export_queryset(queryset, field_mapping, filename, format)


@login_required
@admin_required
def admin_alert_list(request):
    """
    管理员预警列表视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    handle_status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    page_number = request.GET.get('page', 1)
    
    # 基础查询
    queryset = MissedAlert.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if handle_status:
        queryset = queryset.filter(handle_status=handle_status)
    if start_date:
        queryset = queryset.filter(alert_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(alert_time__lte=end_date + ' 23:59:59')
    
    # 排序
    queryset = queryset.order_by('-alert_time')
    
    # 分页
    paginator = Paginator(queryset, 10)
    page_obj = paginator.get_page(page_number)
    
    # 获取所有家属和老人用于筛选
    families = queryset.values_list('family_id', 'family__username').distinct()
    elderlys = queryset.values_list('elderly_id', 'elderly__name').distinct()
    
    # 处理状态选项
    handle_status_choices = [
        ('', '全部状态'),
        ('UNHANDLED', '未处理'),
        ('HANDLED_MAKEUP', '已处理-补服'),
        ('HANDLED_NO_MAKEUP', '已处理-不补服'),
        ('CORRECTED', '已纠正'),
    ]
    
    return render(request, 'admin/admin_alert_list.html', {
        'page_obj': page_obj,
        'families': families,
        'elderlys': elderlys,
        'handle_status_choices': handle_status_choices,
        'selected_family': family_id,
        'selected_elderly': elderly_id,
        'selected_status': handle_status,
        'start_date': start_date,
        'end_date': end_date
    })


@login_required
@admin_required
def admin_alert_detail(request, pk):
    """
    管理员预警详情视图
    """
    alert = get_object_or_404(MissedAlert, pk=pk)
    
    return render(request, 'admin/admin_alert_detail.html', {
        'alert': alert
    })


@login_required
@admin_required
def admin_alert_correct(request, pk):
    """
    预警修正视图
    """
    alert = get_object_or_404(MissedAlert, pk=pk)
    
    if request.method == 'POST':
        new_status = request.POST.get('new_status')
        reason = request.POST.get('reason')
        
        if not new_status or not reason:
            return render(request, 'admin/admin_alert_correct.html', {
                'alert': alert,
                'error': '新状态和原因不能为空'
            })
        
        # 更新预警状态
        alert.handle_status = new_status
        alert.handle_method = 'CORRECT'
        alert.handle_time = timezone.now()
        alert.handle_remark = reason
        alert.handle_user = request.user
        alert.save()
        
        # 记录日志
        log_operation(request.user, 'ALERT_CORRECT', f'修正预警：{alert.plan.medication_name} - {alert.elderly.name}', 'SUCCESS', request)
        
        return redirect('admin_alert_list')
    
    # 状态选项
    status_choices = [
        ('UNHANDLED', '未处理'),
        ('HANDLED_MAKEUP', '已处理-补服'),
        ('HANDLED_NO_MAKEUP', '已处理-不补服'),
        ('CORRECTED', '已纠正'),
    ]
    
    return render(request, 'admin/admin_alert_correct.html', {
        'alert': alert,
        'status_choices': status_choices
    })


@login_required
@admin_required
def alert_export(request):
    """
    管理员预警导出视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    handle_status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MissedAlert.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if handle_status:
        queryset = queryset.filter(handle_status=handle_status)
    if start_date:
        queryset = queryset.filter(alert_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(alert_time__lte=end_date + ' 23:59:59')
    
    # 字段映射
    field_mapping = {
        'family__username': ('家属', None),
        'elderly__name': ('老人姓名', None),
        'plan__medication_name': ('药品名称', None),
        'alert_time': ('预警时间', None),
        'handle_status': ('处理状态', None),
        'handle_method': ('处理方式', None),
        'handle_time': ('处理时间', None),
        'handle_remark': ('处理备注', None),
        'handle_user__username': ('处理人', None)
    }
    
    # 导出文件
    filename = f'预警记录_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
    
    # 记录日志
    log_operation(request.user, 'ALERT_EXPORT', f'导出预警记录，共{queryset.count()}条', 'SUCCESS', request)
    
    return export_queryset(queryset, field_mapping, filename, format)


@login_required
@admin_required
def stats_chart_data(request):
    """
    图表数据API
    """
    from django.http import JsonResponse
    from django.utils import timezone
    import datetime
    from .models import MissedAlert, MedicationRecord, Elder, MedicationPlan
    
    # 获取参数
    chart_type = request.GET.get('chart_type', 'bar')
    time_range = request.GET.get('time_range', '7d')
    family_id = request.GET.get('family_id', '')
    elder_id = request.GET.get('elder_id', '')
    
    # 计算日期范围
    now = timezone.now()
    if time_range == '7d':
        start_date = now - datetime.timedelta(days=6)
        end_date = now
    elif time_range == '30d':
        start_date = now - datetime.timedelta(days=29)
        end_date = now
    elif time_range == '7d':
        start_date = now - datetime.timedelta(days=6)
        end_date = now
    else:
        # 默认为7天
        start_date = now - datetime.timedelta(days=6)
        end_date = now
    
    # 基础查询
    alerts = MissedAlert.objects.select_related('elderly', 'family', 'plan')
    records = MedicationRecord.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        alerts = alerts.filter(family_id=family_id)
        records = records.filter(family_id=family_id)
    if elder_id:
        alerts = alerts.filter(elderly_id=elder_id)
        records = records.filter(elderly_id=elder_id)
    
    # 过滤时间范围
    alerts = alerts.filter(alert_time__gte=start_date, alert_time__lte=end_date)
    records = records.filter(actual_time__gte=start_date, actual_time__lte=end_date)
    
    # 根据图表类型生成数据
    if chart_type == 'bar':
        # 柱状图：近7天每日漏服次数
        labels = []
        data = []
        
        for i in range(7):
            current_date = start_date + datetime.timedelta(days=i)
            date_str = current_date.strftime('%Y-%m-%d')
            labels.append(date_str)
            
            # 统计当天的漏服次数
            day_alerts = alerts.filter(alert_time__date=current_date.date())
            data.append(day_alerts.count())
        
        return JsonResponse({
            'labels': labels,
            'datasets': [{
                'label': '漏服次数',
                'data': data,
                'backgroundColor': 'rgba(255, 99, 132, 0.6)',
                'borderColor': 'rgba(255, 99, 132, 1)',
                'borderWidth': 1
            }]
        })
    
    elif chart_type == 'line':
        # 折线图：近30天完成率趋势
        labels = []
        data = []
        
        for i in range(30):
            current_date = start_date + datetime.timedelta(days=i)
            date_str = current_date.strftime('%Y-%m-%d')
            labels.append(date_str)
            
            # 计算当天的完成率
            day_records = records.filter(actual_time__date=current_date.date())
            actual_count = day_records.filter(medication_status__in=['TAKEN', 'MAKEUP']).count()
            
            # 计算当天的应服计划数
            plans = MedicationPlan.objects.filter(status='ENABLED', effective_date__lte=current_date.date())
            if family_id:
                plans = plans.filter(family_id=family_id)
            if elder_id:
                plans = plans.filter(elderly_id=elder_id)
            
            planned_count = 0
            for plan in plans:
                frequency_coefficient = 1
                if plan.frequency == 'BID':
                    frequency_coefficient = 2
                elif plan.frequency == 'TID':
                    frequency_coefficient = 3
                elif plan.frequency == 'QID':
                    frequency_coefficient = 4
                planned_count += frequency_coefficient
            
            completion_rate = (actual_count / planned_count * 100) if planned_count > 0 else 0
            data.append(round(completion_rate, 1))
        
        return JsonResponse({
            'labels': labels,
            'datasets': [{
                'label': '完成率(%)',
                'data': data,
                'borderColor': 'rgba(54, 162, 235, 1)',
                'backgroundColor': 'rgba(54, 162, 235, 0.1)',
                'tension': 0.4
            }]
        })
    
    elif chart_type == 'pie':
        # 饼图：各老人漏服占比
        labels = []
        data = []
        
        # 获取所有老人
        elders = Elder.objects.all()
        if family_id:
            elders = elders.filter(family_id=family_id)
        
        for elder in elders:
            elder_alerts = alerts.filter(elderly=elder)
            count = elder_alerts.count()
            if count > 0:
                labels.append(elder.name)
                data.append(count)
        
        # 颜色数组
        colors = [
            'rgba(255, 99, 132, 0.6)',
            'rgba(54, 162, 235, 0.6)',
            'rgba(255, 206, 86, 0.6)',
            'rgba(75, 192, 192, 0.6)',
            'rgba(153, 102, 255, 0.6)',
            'rgba(255, 159, 64, 0.6)'
        ]
        
        return JsonResponse({
            'labels': labels,
            'datasets': [{
                'data': data,
                'backgroundColor': colors[:len(labels)],
                'borderWidth': 1
            }]
        })
    
    # 默认返回空数据
    return JsonResponse({
        'labels': [],
        'datasets': []
    })


@login_required
@admin_required
def admin_stats_dashboard(request):
    """
    管理员统计仪表板
    """
    from django.contrib.auth.models import User
    from .models import Elder
    
    # 获取所有家属
    families = User.objects.filter(role='family')
    
    # 获取老人
    elders = Elder.objects.all()
    
    # 获取参数
    family_id = request.GET.get('family_id', '')
    elder_id = request.GET.get('elder_id', '')
    chart_type = request.GET.get('chart_type', 'bar')
    time_range = request.GET.get('time_range', '7d')
    
    # 如果选择了家属，过滤老人
    if family_id:
        elders = elders.filter(family_id=family_id)
    
    return render(request, 'admin/stats_dashboard.html', {
        'families': families,
        'elders': elders,
        'family_id': family_id,
        'elder_id': elder_id,
        'chart_type': chart_type,
        'time_range': time_range
    })


@login_required
@admin_required
def admin_stats_detail(request):
    """
    管理员明细统计
    """
    from django.core.paginator import Paginator
    from .models import MissedAlert, MedicationRecord
    
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    page_number = request.GET.get('page', 1)
    
    # 基础查询
    records = MedicationRecord.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        records = records.filter(family_id=family_id)
    if elderly_id:
        records = records.filter(elderly_id=elderly_id)
    if start_date:
        records = records.filter(actual_time__gte=start_date)
    if end_date:
        records = records.filter(actual_time__lte=end_date + ' 23:59:59')
    
    # 排序
    records = records.order_by('-actual_time')
    
    # 分页
    paginator = Paginator(records, 20)
    page_obj = paginator.get_page(page_number)
    
    # 获取所有家属和老人用于筛选
    from django.contrib.auth.models import User
    from .models import Elder
    families = User.objects.filter(role='family')
    elderlys = Elder.objects.all()
    if family_id:
        elderlys = elderlys.filter(family_id=family_id)
    
    return render(request, 'admin/stats_detail.html', {
        'page_obj': page_obj,
        'families': families,
        'elderlys': elderlys,
        'selected_family': family_id,
        'selected_elderly': elderly_id,
        'start_date': start_date,
        'end_date': end_date
    })


@login_required
@admin_required
def stats_export(request):
    """
    统计数据导出
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    records = MedicationRecord.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        records = records.filter(family_id=family_id)
    if elderly_id:
        records = records.filter(elderly_id=elderly_id)
    if start_date:
        records = records.filter(actual_time__gte=start_date)
    if end_date:
        records = records.filter(actual_time__lte=end_date + ' 23:59:59')
    
    # 字段映射
    field_mapping = {
        'family__username': ('家属', None),
        'elderly__name': ('老人姓名', None),
        'plan__medication_name': ('药品名称', None),
        'actual_time': ('服药时间', None),
        'medication_status': ('状态', None),
        'remark': ('备注', None)
    }
    
    # 导出文件
    filename = f'服药记录统计_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
    
    # 记录日志
    log_operation(request.user, 'STATS_EXPORT', f'导出统计数据，共{records.count()}条', 'SUCCESS', request)
    
    return export_queryset(records, field_mapping, filename, format)


@login_required
@admin_required
def record_export_admin(request):
    """
    管理员记录导出视图
    """
    # 获取筛选参数
    family_id = request.GET.get('family', '')
    elderly_id = request.GET.get('elderly', '')
    status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MedicationRecord.objects.select_related('elderly', 'family', 'plan')
    
    # 筛选
    if family_id:
        queryset = queryset.filter(family_id=family_id)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if status:
        queryset = queryset.filter(medication_status=status)
    if start_date:
        queryset = queryset.filter(actual_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(actual_time__lte=end_date + ' 23:59:59')
    
    # 字段映射
    field_mapping = {
        'family__username': ('家属', None),
        'elderly__name': ('老人姓名', None),
        'plan__medication_name': ('药品名称', None),
        'actual_time': ('服药时间', None),
        'medication_status': ('状态', None),
        'remark': ('备注', None)
    }
    
    # 导出文件
    filename = f'服药记录_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
    
    # 记录日志
    log_operation(request.user, 'RECORD_EXPORT_ADMIN', f'导出服药记录，共{queryset.count()}条', 'SUCCESS', request)
    
    return export_queryset(queryset, field_mapping, filename, format)


@login_required
@admin_required
def medication_list(request):
    """
    常用药品列表视图
    """
    # 获取搜索参数
    search = request.GET.get('search', '')
    
    # 基础查询
    queryset = CommonMedication.objects.all()
    
    # 搜索
    if search:
        queryset = queryset.filter(name__contains=search)
    
    # 分页
    paginator = Paginator(queryset, 20)
    page = request.GET.get('page')
    medications = paginator.get_page(page)
    
    return render(request, 'admin/medication_list.html', {
        'medications': medications,
        'search': search
    })


@login_required
@admin_required
def medication_add(request):
    """
    添加常用药品视图
    """
    if request.method == 'POST':
        name = request.POST.get('name')
        normal_dose = request.POST.get('normal_dose')
        
        # 验证
        if not name or not normal_dose:
            return render(request, 'admin/medication_form.html', {
                'error': '药品名称和常规剂量不能为空',
                'name': name,
                'normal_dose': normal_dose
            })
        
        # 检查是否已存在
        if CommonMedication.objects.filter(name=name).exists():
            return render(request, 'admin/medication_form.html', {
                'error': '该药品名称已存在',
                'name': name,
                'normal_dose': normal_dose
            })
        
        # 创建药品
        medication = CommonMedication.objects.create(
            name=name,
            normal_dose=normal_dose
        )
        
        # 记录日志
        log_operation(request.user, 'MEDICATION_ADD', f'添加常用药品：{name}', 'SUCCESS', request)
        
        return redirect('medication_list')
    
    return render(request, 'admin/medication_form.html')


@login_required
@admin_required
def medication_edit(request, pk):
    """
    编辑常用药品视图
    """
    medication = get_object_or_404(CommonMedication, pk=pk)
    
    if request.method == 'POST':
        name = request.POST.get('name')
        normal_dose = request.POST.get('normal_dose')
        
        # 验证
        if not name or not normal_dose:
            return render(request, 'admin/medication_form.html', {
                'error': '药品名称和常规剂量不能为空',
                'name': name,
                'normal_dose': normal_dose,
                'medication': medication
            })
        
        # 检查是否已存在（排除当前记录）
        if CommonMedication.objects.filter(name=name).exclude(pk=pk).exists():
            return render(request, 'admin/medication_form.html', {
                'error': '该药品名称已存在',
                'name': name,
                'normal_dose': normal_dose,
                'medication': medication
            })
        
        # 更新药品
        medication.name = name
        medication.normal_dose = normal_dose
        medication.save()
        
        # 记录日志
        log_operation(request.user, 'MEDICATION_EDIT', f'编辑常用药品：{name}', 'SUCCESS', request)
        
        return redirect('medication_list')
    
    return render(request, 'admin/medication_form.html', {'medication': medication})


@login_required
@admin_required
def medication_delete(request, pk):
    """
    删除常用药品视图
    """
    medication = get_object_or_404(CommonMedication, pk=pk)
    
    # 检查关联的计划数
    related_plans = MedicationPlan.objects.filter(medication_name=medication.name)
    plan_count = related_plans.count()
    
    if request.method == 'POST':
        # 记录日志
        log_operation(request.user, 'MEDICATION_DELETE', f'删除常用药品：{medication.name}，关联计划数：{plan_count}', 'SUCCESS', request)
        
        # 删除药品（删除后计划中药品名保留）
        medication.delete()
        
        return redirect('medication_list')
    
    return render(request, 'admin/medication_confirm_delete.html', {
        'medication': medication,
        'plan_count': plan_count
    })
