from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.csrf import csrf_protect
from django.core.paginator import Paginator
from django.http import JsonResponse
from django.utils import timezone
import json
from accounts.decorators import family_required
from common.utils import log_operation
from common.export_utils import export_queryset
from .models import Elder, MedicationPlan, PlanDraft, MedicationRecord
from .forms import ElderForm, MedicationPlanForm, LimitedPlanForm, MedicationRecordForm, LimitedRecordForm
from .utils import check_dose_warning
from .utils_stats import get_family_stats, calculate_date_range


@login_required
@family_required
@csrf_protect
def elder_list(request):
    """
    老人列表视图
    """
    # 获取查询参数
    search = request.GET.get('search', '')
    gender = request.GET.get('gender', '')
    order = request.GET.get('order', '-create_time')
    page_number = request.GET.get('page', 1)
    
    # 基础查询
    queryset = Elder.objects.filter(family=request.user).select_related('family').prefetch_related('plans')
    
    # 搜索
    if search:
        queryset = queryset.filter(name__icontains=search)
    
    # 筛选
    if gender:
        queryset = queryset.filter(gender=gender)
    
    # 排序
    queryset = queryset.order_by(order)
    
    # 分页
    paginator = Paginator(queryset, 10)
    page_obj = paginator.get_page(page_number)
    
    # 计算总数
    total_count = queryset.count()
    
    return render(request, 'elders/elder_list.html', {
        'page_obj': page_obj,
        'search': search,
        'gender': gender,
        'order': order,
        'total_count': total_count
    })


@login_required
@family_required
@csrf_protect
def elder_add(request):
    """
    添加老人视图
    """
    if request.method == 'POST':
        form = ElderForm(request.POST)
        if form.is_valid():
            elder = form.save(commit=False)
            elder.family = request.user
            elder.save()
            log_operation(request.user, 'ELDER_ADD', f'添加老人：{elder.name}', 'SUCCESS', request)
            return redirect('elder_list')
    else:
        form = ElderForm()
    return render(request, 'elders/elder_form.html', {'form': form, 'title': '添加老人'})


@login_required
@family_required
@csrf_protect
def elder_edit(request, pk):
    """
    编辑老人视图
    """
    elder = get_object_or_404(Elder, pk=pk, family=request.user)
    if request.method == 'POST':
        form = ElderForm(request.POST, instance=elder)
        if form.is_valid():
            form.save()
            log_operation(request.user, 'ELDER_MODIFY', f'修改老人：{elder.name}', 'SUCCESS', request)
            return redirect('elder_list')
    else:
        form = ElderForm(instance=elder)
    return render(request, 'elders/elder_form.html', {'form': form, 'title': '修改老人信息'})


@login_required
@family_required
@csrf_protect
def elder_delete(request, pk):
    """
    删除老人视图
    """
    elder = get_object_or_404(Elder, pk=pk, family=request.user)
    
    # 计算关联计划数
    plan_count = elder.plan_count
    
    if request.method == 'POST':
        if request.POST.get('confirm') == 'yes':
            elder_name = elder.name
            elder.delete()
            log_operation(request.user, 'ELDER_DELETE', f'删除老人：{elder_name}，关联计划数：{plan_count}', 'SUCCESS', request)
            return redirect('elder_list')
    
    return render(request, 'elders/elder_confirm_delete.html', {'elder': elder, 'plan_count': plan_count})


def get_drafts(family):
    """
    获取7天内的草稿
    """
    seven_days_ago = timezone.now() - timezone.timedelta(days=7)
    return PlanDraft.objects.filter(family=family, create_time__gte=seven_days_ago)


@login_required
@family_required
@csrf_protect
def plan_add(request):
    """
    4步添加服药计划视图
    """
    step = request.GET.get('step', '1')
    
    # 步骤1：选择老人
    if step == '1':
        elders = Elder.objects.filter(family=request.user)
        if request.method == 'POST':
            elder_id = request.POST.get('elder_id')
            if elder_id:
                # 保存老人ID到session
                request.session['elder_id'] = elder_id
                return redirect('plan_add', step='2')
        return render(request, 'elders/plan_step1_elder.html', {'elders': elders})
    
    # 步骤2：填写信息
    elif step == '2':
        elder_id = request.session.get('elder_id')
        if not elder_id:
            return redirect('plan_add', step='1')
        
        elder = get_object_or_404(Elder, pk=elder_id, family=request.user)
        
        # 检查是否有草稿
        drafts = get_drafts(request.user)
        
        if request.method == 'POST':
            form = MedicationPlanForm(request.POST, family=request.user)
            if form.is_valid():
                # 保存到session
                request.session['plan_data'] = form.cleaned_data
                return redirect('plan_add', step='3')
        else:
            # 检查是否有草稿ID
            draft_id = request.GET.get('draft_id')
            if draft_id:
                draft = get_object_or_404(PlanDraft, pk=draft_id, family=request.user)
                # 加载草稿数据
                draft_data = json.loads(draft.data_json)
                form = MedicationPlanForm(draft_data, family=request.user)
            else:
                # 初始化表单，默认选择当前老人
                form = MedicationPlanForm(initial={'elderly': elder_id}, family=request.user)
        
        return render(request, 'elders/plan_step2_form.html', {
            'form': form,
            'elder': elder,
            'drafts': drafts
        })
    
    # 步骤3：预览
    elif step == '3':
        plan_data = request.session.get('plan_data')
        if not plan_data:
            return redirect('plan_add', step='2')
        
        # 转换medication_time为可读格式
        if 'medication_time' in plan_data:
            plan_data['medication_time_display'] = plan_data['medication_time']
        
        # 转换elderly为老人对象
        if 'elderly' in plan_data:
            elderly = get_object_or_404(Elder, pk=plan_data['elderly'])
            plan_data['elderly_name'] = elderly.name
        
        # 计算剂量警告
        dose_warning = None
        if 'medication_name' in plan_data and 'dose' in plan_data:
            dose_warning = check_dose_warning(plan_data['medication_name'], plan_data['dose'])
        
        if request.method == 'POST':
            return redirect('plan_add', step='4')
        
        return render(request, 'elders/plan_step3_preview.html', {
            'plan_data': plan_data,
            'dose_warning': dose_warning
        })
    
    # 步骤4：保存
    elif step == '4':
        plan_data = request.session.get('plan_data')
        if not plan_data:
            return redirect('plan_add', step='2')
        
        # 转换medication_time为TimeField格式
        if 'medication_time' in plan_data:
            import datetime
            hour, minute = map(int, plan_data['medication_time'].split(':'))
            plan_data['medication_time'] = datetime.time(hour, minute)
        
        # 创建服药计划
        plan = MedicationPlan.objects.create(
            family=request.user,
            status='PENDING',
            **plan_data
        )
        
        # 清理session
        if 'elder_id' in request.session:
            del request.session['elder_id']
        if 'plan_data' in request.session:
            del request.session['plan_data']
        
        # 记录日志
        log_operation(request.user, 'PLAN_ADD', f'添加服药计划：{plan.medication_name} - {plan.elderly.name}', 'SUCCESS', request)
        
        # 重定向到计划详情页
        return redirect('plan_detail', pk=plan.pk)
    
    # 默认返回步骤1
    return redirect('plan_add', step='1')


@login_required
@family_required
@csrf_protect
def plan_draft_save(request):
    """
    保存草稿视图
    """
    if request.method == 'POST':
        elder_id = request.POST.get('elderly')
        data = request.POST.dict()
        # 移除csrf_token
        data.pop('csrfmiddlewaretoken', None)
        
        # 保存为JSON
        data_json = json.dumps(data)
        
        # 查找或创建草稿
        draft, created = PlanDraft.objects.update_or_create(
            family=request.user,
            elderly_id=elder_id if elder_id else None,
            defaults={'data_json': data_json}
        )
        
        # 记录日志
        action = '创建' if created else '更新'
        elder_name = Elder.objects.get(pk=elder_id).name if elder_id else '未指定老人'
        log_operation(request.user, 'PLAN_DRAFT_SAVE', f'{action}服药计划草稿：{elder_name}', 'SUCCESS', request)
        
        # 返回草稿ID
        return render(request, 'elders/plan_draft_save.html', {'draft_id': draft.id})
    
    return redirect('plan_add', step='2')


@login_required
@family_required
def plan_list(request):
    """
    服药计划列表视图
    """
    plans = MedicationPlan.objects.filter(family=request.user).select_related('elderly', 'family').order_by('-create_time')
    return render(request, 'elders/plan_list.html', {'plans': plans})


@login_required
@family_required
def plan_detail(request, pk):
    """
    服药计划详情视图
    """
    plan = get_object_or_404(MedicationPlan, pk=pk, family=request.user)
    
    # 计算剂量警告
    dose_warning = check_dose_warning(plan.medication_name, plan.dose)
    
    return render(request, 'elders/plan_detail.html', {
        'plan': plan,
        'dose_warning': dose_warning
    })


@login_required
@family_required
@csrf_protect
def plan_edit(request, pk):
    """
    计划修改视图
    """
    plan = get_object_or_404(MedicationPlan, pk=pk, family=request.user)
    
    # 判断是否为已生效计划
    limited = plan.status == 'ENABLED'
    
    if request.method == 'POST':
        if limited:
            form = LimitedPlanForm(request.POST, instance=plan, family=request.user)
        else:
            form = MedicationPlanForm(request.POST, instance=plan, family=request.user)
        
        if form.is_valid():
            form.save()
            log_operation(request.user, 'PLAN_MODIFY', f'修改服药计划：{plan.medication_name} - {plan.elderly.name}', 'SUCCESS', request)
            return redirect('plan_detail', pk=plan.pk)
    else:
        if limited:
            form = LimitedPlanForm(instance=plan, family=request.user)
        else:
            form = MedicationPlanForm(instance=plan, family=request.user)
    
    return render(request, 'elders/plan_edit.html', {
        'form': form,
        'plan': plan,
        'limited': limited
    })


@login_required
@family_required
@csrf_protect
def plan_delete(request, pk):
    """
    计划删除视图
    """
    plan = get_object_or_404(MedicationPlan, pk=pk, family=request.user)
    
    # 统计关联记录数（后续实现）
    record_count = 0
    alert_count = 0
    
    if request.method == 'POST':
        if request.POST.get('confirm') == 'yes':
            plan_name = plan.medication_name
            elder_name = plan.elderly.name
            plan.delete()
            log_operation(request.user, 'PLAN_DELETE', f'删除服药计划：{plan_name} - {elder_name}，关联记录数：{record_count}', 'SUCCESS', request)
            return redirect('plan_list')
    
    return render(request, 'elders/plan_confirm_delete.html', {
        'plan': plan,
        'record_count': record_count,
        'alert_count': alert_count
    })


@login_required
@family_required
def plan_toggle_status(request, pk, action):
    """
    生效/失效视图
    """
    plan = get_object_or_404(MedicationPlan, pk=pk, family=request.user)
    
    if action == 'enable' and plan.status == 'PENDING':
        plan.status = 'ENABLED'
        plan.save()
        log_operation(request.user, 'PLAN_ENABLE', f'启用服药计划：{plan.medication_name} - {plan.elderly.name}', 'SUCCESS', request)
    elif action == 'disable' and plan.status == 'ENABLED':
        plan.status = 'DISABLED'
        plan.save()
        log_operation(request.user, 'PLAN_DISABLE', f'禁用服药计划：{plan.medication_name} - {plan.elderly.name}', 'SUCCESS', request)
    
    return redirect('plan_detail', pk=plan.pk)


@login_required
@family_required
def plan_export(request):
    """
    家属计划导出视图
    """
    # 获取筛选参数
    search = request.GET.get('search', '')
    elderly_id = request.GET.get('elderly', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MedicationPlan.objects.filter(family=request.user)
    
    # 筛选
    if search:
        queryset = queryset.filter(medication_name__icontains=search)
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    
    # 字段映射
    field_mapping = {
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
    log_operation(request.user, 'PLAN_EXPORT', f'导出服药计划，共{queryset.count()}条', 'SUCCESS', request)
    
    return export_queryset(queryset, field_mapping, filename, format)


@login_required
@family_required
@csrf_protect
def record_add(request):
    """
    服药记录录入视图
    """
    if request.method == 'POST':
        form = MedicationRecordForm(request.POST, family=request.user)
        if form.is_valid():
            # 获取表单数据
            elderly = form.cleaned_data['elderly']
            plan = form.cleaned_data['plan']
            medication_status = form.cleaned_data['medication_status']
            actual_time = form.cleaned_data['actual_time']
            remark = form.cleaned_data['remark']
            
            # 创建服药记录
            record = MedicationRecord.objects.create(
                plan=plan,
                elderly=elderly,
                family=request.user,
                medication_status=medication_status,
                actual_time=actual_time,
                remark=remark
            )
            
            # 记录日志
            log_operation(request.user, 'RECORD_ADD', f'添加服药记录：{plan.medication_name} - {elderly.name} - {record.get_medication_status_display()}', 'SUCCESS', request)
            
            # 重定向到记录列表
            return redirect('record_list')
    else:
        # 检查是否有elderly参数
        elderly_id = request.GET.get('elderly')
        initial = {}
        if elderly_id:
            initial['elderly'] = elderly_id
        form = MedicationRecordForm(initial=initial, family=request.user)
    
    return render(request, 'elders/record_form.html', {'form': form, 'title': '添加服药记录'})


@login_required
@family_required
def record_list(request):
    """
    服药记录列表视图
    """
    from django.core.paginator import Paginator
    
    # 获取筛选参数
    elderly_id = request.GET.get('elderly', '')
    plan_id = request.GET.get('plan', '')
    status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    page_number = request.GET.get('page', 1)
    
    # 基础查询
    queryset = MedicationRecord.objects.filter(family=request.user).select_related('elderly', 'family', 'plan')
    
    # 筛选
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if plan_id:
        queryset = queryset.filter(plan_id=plan_id)
    if status:
        queryset = queryset.filter(medication_status=status)
    if start_date:
        queryset = queryset.filter(actual_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(actual_time__lte=end_date + ' 23:59:59')
    
    # 排序
    queryset = queryset.order_by('-actual_time')
    
    # 分页
    paginator = Paginator(queryset, 10)
    page_obj = paginator.get_page(page_number)
    
    # 获取所有老人用于筛选
    elders = Elder.objects.filter(family=request.user)
    
    # 获取所有计划用于筛选
    plans = MedicationPlan.objects.filter(family=request.user, status='ENABLED')
    
    return render(request, 'elders/record_list.html', {
        'page_obj': page_obj,
        'elders': elders,
        'plans': plans,
        'selected_elderly': elderly_id,
        'selected_plan': plan_id,
        'selected_status': status,
        'start_date': start_date,
        'end_date': end_date
    })


@login_required
@family_required
def get_plans_by_elderly(request):
    """
    根据老人ID获取计划的AJAX接口
    """
    elderly_id = request.GET.get('elderly_id')
    plans = []
    if elderly_id:
        plans = list(MedicationPlan.objects.filter(
            elderly_id=elderly_id,
            status='ENABLED'
        ).values('id', 'medication_name', 'medication_time'))
    return JsonResponse(plans, safe=False)


@login_required
@family_required
def get_unhandled_alert_count(request):
    """
    获取未处理预警数量的API
    """
    from .models import MissedAlert
    
    # 统计该家属的未处理预警数量
    count = MissedAlert.objects.filter(
        family=request.user,
        handle_status='UNHANDLED'
    ).count()
    
    return JsonResponse({'count': count})


@login_required
@family_required
def alert_list(request):
    """
    预警中心列表视图
    """
    from django.core.paginator import Paginator
    from .models import MissedAlert
    
    # 获取筛选参数
    elderly_id = request.GET.get('elderly', '')
    handle_status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    page_number = request.GET.get('page', 1)
    
    # 基础查询
    queryset = MissedAlert.objects.filter(family=request.user).select_related('elderly', 'family', 'plan')
    
    # 筛选
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if handle_status:
        queryset = queryset.filter(handle_status=handle_status)
    if start_date:
        queryset = queryset.filter(alert_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(alert_time__lte=end_date + ' 23:59:59')
    
    # 排序：未处理优先，然后按预警时间降序
    queryset = queryset.order_by('-handle_status', '-alert_time')
    
    # 分页
    paginator = Paginator(queryset, 10)
    page_obj = paginator.get_page(page_number)
    
    # 获取所有老人用于筛选
    elders = Elder.objects.filter(family=request.user)
    
    # 处理状态选项
    handle_status_choices = [
        ('', '全部状态'),
        ('UNHANDLED', '未处理'),
        ('HANDLED_MAKEUP', '已处理-补服'),
        ('HANDLED_NO_MAKEUP', '已处理-不补服'),
        ('CORRECTED', '已纠正'),
    ]
    
    return render(request, 'elders/alert_list.html', {
        'page_obj': page_obj,
        'elders': elders,
        'handle_status_choices': handle_status_choices,
        'selected_elderly': elderly_id,
        'selected_status': handle_status,
        'start_date': start_date,
        'end_date': end_date
    })


@login_required
@family_required
@csrf_protect
def alert_handle(request, pk, method):
    """
    预警处理视图
    method: makeup (补服) 或 no_makeup (无需补服)
    """
    from .models import MissedAlert, MedicationRecord
    from django.utils import timezone
    
    # 获取预警记录
    alert = get_object_or_404(MissedAlert, pk=pk, family=request.user)
    
    # 检查预警是否已处理
    if alert.handle_status != 'UNHANDLED':
        return redirect('alert_list')
    
    if request.method == 'POST':
        if method == 'makeup':
            # 补服处理
            makeup_time_str = request.POST.get('makeup_time')
            remark = request.POST.get('remark', '')
            
            if not makeup_time_str:
                return render(request, 'elders/alert_handle_makeup.html', {
                    'alert': alert,
                    'error': '请选择补服时间'
                })
            
            try:
                # 转换补服时间
                makeup_time = timezone.datetime.fromisoformat(makeup_time_str)
                
                # 校验补服时间必须在预警时间之后
                if makeup_time <= alert.alert_time:
                    return render(request, 'elders/alert_handle_makeup.html', {
                        'alert': alert,
                        'error': '补服时间必须在预警时间之后'
                    })
                
                # 更新预警状态
                alert.handle_status = 'HANDLED_MAKEUP'
                alert.handle_method = 'MAKEUP'
                alert.handle_time = timezone.now()
                alert.handle_remark = remark
                alert.handle_user = request.user
                alert.save()
                
                # 生成补服记录
                MedicationRecord.objects.create(
                    plan=alert.plan,
                    elderly=alert.elderly,
                    family=alert.family,
                    medication_status='MAKEUP',
                    actual_time=makeup_time,
                    remark=f'预警补服 - {remark}'
                )
                
                # 记录日志
                log_operation(request.user, 'ALERT_HANDLE', f'处理漏服预警（补服）：{alert.plan.medication_name} - {alert.elderly.name}', 'SUCCESS', request)
                
                return redirect('alert_list')
                
            except ValueError:
                return render(request, 'elders/alert_handle_makeup.html', {
                    'alert': alert,
                    'error': '时间格式错误'
                })
        
        elif method == 'no_makeup':
            # 无需补服处理
            reason = request.POST.get('reason')
            remark = request.POST.get('remark', '')
            
            if not reason:
                return render(request, 'elders/alert_handle_no_makeup.html', {
                    'alert': alert,
                    'error': '请选择原因'
                })
            
            # 更新预警状态
            alert.handle_status = 'HANDLED_NO_MAKEUP'
            alert.handle_method = 'NO_MAKEUP'
            alert.handle_time = timezone.now()
            alert.handle_remark = f'{reason} - {remark}'
            alert.handle_user = request.user
            alert.save()
            
            # 记录日志
            log_operation(request.user, 'ALERT_HANDLE', f'处理漏服预警（无需补服）：{alert.plan.medication_name} - {alert.elderly.name}', 'SUCCESS', request)
            
            return redirect('alert_list')
    
    # GET请求，显示相应的处理表单
    if method == 'makeup':
        return render(request, 'elders/alert_handle_makeup.html', {'alert': alert})
    elif method == 'no_makeup':
        # 原因选项
        reasons = [
            '老人已自行服药',
            '忘记录入',
            '其他'
        ]
        return render(request, 'elders/alert_handle_no_makeup.html', {
            'alert': alert,
            'reasons': reasons
        })
    else:
        return redirect('alert_list')


@login_required
@family_required
@csrf_protect
def record_edit(request, pk):
    """
    服药记录修改视图
    """
    record = get_object_or_404(MedicationRecord, pk=pk, family=request.user)
    
    # 判断是否为当天记录
    is_today = timezone.now().date() == record.create_time.date()
    
    if request.method == 'POST':
        if is_today:
            # 当天记录，使用完整表单
            form = MedicationRecordForm(request.POST, family=request.user)
            if form.is_valid():
                # 更新记录
                record.plan = form.cleaned_data['plan']
                record.elderly = form.cleaned_data['elderly']
                record.medication_status = form.cleaned_data['medication_status']
                record.actual_time = form.cleaned_data['actual_time']
                record.remark = form.cleaned_data['remark']
                record.save()
                
                # 记录日志
                log_operation(request.user, 'RECORD_MODIFY', f'修改服药记录：{record.plan.medication_name} - {record.elderly.name}', 'SUCCESS', request)
                
                return redirect('record_list')
        else:
            # 超过1天，仅可修改备注
            form = LimitedRecordForm(request.POST)
            if form.is_valid():
                record.remark = form.cleaned_data['remark']
                record.save()
                
                # 记录日志
                log_operation(request.user, 'RECORD_MODIFY', f'修改服药记录备注：{record.plan.medication_name} - {record.elderly.name}', 'SUCCESS', request)
                
                return redirect('record_list')
    else:
        if is_today:
            # 当天记录，使用完整表单
            form = MedicationRecordForm(
                initial={
                    'elderly': record.elderly.id,
                    'plan': record.plan.id,
                    'medication_status': record.medication_status,
                    'actual_time': record.actual_time.strftime('%Y-%m-%dT%H:%M'),
                    'remark': record.remark
                },
                family=request.user
            )
        else:
            # 超过1天，使用限制表单
            form = LimitedRecordForm(initial={'remark': record.remark})
    
    return render(request, 'elders/record_form.html', {
        'form': form,
        'title': '修改服药记录',
        'limited': not is_today,
        'record': record
    })


@login_required
@family_required
@csrf_protect
def record_delete(request, pk):
    """
    服药记录删除视图
    """
    record = get_object_or_404(MedicationRecord, pk=pk, family=request.user)
    
    # 判断是否为当天记录
    is_today = timezone.now().date() == record.create_time.date()
    
    if request.method == 'POST':
        if request.POST.get('confirm') == 'yes':
            # 记录日志
            log_operation(request.user, 'RECORD_DELETE', f'删除服药记录：{record.plan.medication_name} - {record.elderly.name}', 'SUCCESS', request)
            
            # 删除记录
            record.delete()
            
            return redirect('record_list')
    
    return render(request, 'elders/record_confirm_delete.html', {
        'record': record,
        'is_today': is_today
    })


@login_required
@family_required
@csrf_protect
def record_batch_add(request):
    """
    服药记录批量录入视图
    """
    from django.db import transaction
    from datetime import timedelta
    
    if request.method == 'POST':
        elderly_id = request.POST.get('elderly')
        plan_id = request.POST.get('plan')
        start_date = request.POST.get('start_date')
        end_date = request.POST.get('end_date')
        medication_status = request.POST.get('medication_status')
        actual_time = request.POST.get('actual_time')
        remark = request.POST.get('remark', '')
        
        # 验证参数
        errors = []
        
        # 转换日期
        try:
            start = timezone.datetime.strptime(start_date, '%Y-%m-%d').date()
            end = timezone.datetime.strptime(end_date, '%Y-%m-%d').date()
        except ValueError:
            errors.append('日期格式错误')
            return render(request, 'elders/record_batch_form.html', {
                'errors': errors,
                'elderly_id': elderly_id,
                'plan_id': plan_id,
                'start_date': start_date,
                'end_date': end_date,
                'medication_status': medication_status,
                'actual_time': actual_time,
                'remark': remark
            })
        
        # 检查日期范围
        days = (end - start).days + 1
        if days > 7:
            errors.append('日期范围不能超过7天')
            return render(request, 'elders/record_batch_form.html', {
                'errors': errors,
                'elderly_id': elderly_id,
                'plan_id': plan_id,
                'start_date': start_date,
                'end_date': end_date,
                'medication_status': medication_status,
                'actual_time': actual_time,
                'remark': remark
            })
        
        # 转换时间
        try:
            time_part = actual_time.split('T')[1]
        except IndexError:
            errors.append('时间格式错误')
            return render(request, 'elders/record_batch_form.html', {
                'errors': errors,
                'elderly_id': elderly_id,
                'plan_id': plan_id,
                'start_date': start_date,
                'end_date': end_date,
                'medication_status': medication_status,
                'actual_time': actual_time,
                'remark': remark
            })
        
        # 获取老人和计划
        try:
            elderly = Elder.objects.get(pk=elderly_id, family=request.user)
            plan = MedicationPlan.objects.get(pk=plan_id, elderly=elderly, status='ENABLED')
        except (Elder.DoesNotExist, MedicationPlan.DoesNotExist):
            errors.append('老人或计划不存在')
            return render(request, 'elders/record_batch_form.html', {
                'errors': errors,
                'elderly_id': elderly_id,
                'plan_id': plan_id,
                'start_date': start_date,
                'end_date': end_date,
                'medication_status': medication_status,
                'actual_time': actual_time,
                'remark': remark
            })
        
        # 批量创建记录
        records = []
        error_messages = []
        
        try:
            with transaction.atomic():
                for i in range(days):
                    current_date = start + timedelta(days=i)
                    # 构建实际时间
                    actual_datetime_str = f'{current_date} {time_part}'
                    actual_datetime = timezone.datetime.strptime(actual_datetime_str, '%Y-%m-%d %H:%M')
                    
                    # 验证时间范围
                    from .utils import validate_actual_time
                    is_valid, error_msg = validate_actual_time(plan, actual_datetime)
                    if not is_valid:
                        raise ValueError(f'第{i+1}条[{current_date}]不符合规则：{error_msg}')
                    
                    # 检查MAKEUP状态的时间间隔
                    if medication_status == 'MAKEUP':
                        # 获取计划时间
                        plan_time = plan.medication_time
                        # 构建当天的计划时间
                        plan_datetime = timezone.datetime.combine(current_date, plan_time)
                        # 计算时间差
                        time_diff = abs(actual_datetime - plan_datetime)
                        if time_diff < timedelta(hours=1):
                            raise ValueError(f'第{i+1}条[{current_date}]不符合规则：手动补服状态与计划时间间隔必须≥1小时')
                    
                    # 创建记录
                    record = MedicationRecord(
                        plan=plan,
                        elderly=elderly,
                        family=request.user,
                        medication_status=medication_status,
                        actual_time=actual_datetime,
                        remark=remark
                    )
                    records.append(record)
                
                # 批量保存
                MedicationRecord.objects.bulk_create(records)
                
                # 记录日志
                log_operation(request.user, 'RECORD_BATCH_ADD', f'批量添加服药记录：{plan.medication_name} - {elderly.name}，共{len(records)}条', 'SUCCESS', request)
                
                return redirect('record_list')
                
        except ValueError as e:
            error_messages.append(str(e))
            return render(request, 'elders/record_batch_form.html', {
                'errors': error_messages,
                'elderly_id': elderly_id,
                'plan_id': plan_id,
                'start_date': start_date,
                'end_date': end_date,
                'medication_status': medication_status,
                'actual_time': actual_time,
                'remark': remark
            })
    else:
        # 获取老人列表
        elders = Elder.objects.filter(family=request.user)
        
        return render(request, 'elders/record_batch_form.html', {
            'elders': elders
        })


@login_required
@family_required
def record_export(request):
    """
    家属记录导出视图
    """
    # 获取筛选参数
    elderly_id = request.GET.get('elderly', '')
    plan_id = request.GET.get('plan', '')
    status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MedicationRecord.objects.filter(family=request.user)
    
    # 筛选
    if elderly_id:
        queryset = queryset.filter(elderly_id=elderly_id)
    if plan_id:
        queryset = queryset.filter(plan_id=plan_id)
    if status:
        queryset = queryset.filter(medication_status=status)
    if start_date:
        queryset = queryset.filter(actual_time__gte=start_date)
    if end_date:
        queryset = queryset.filter(actual_time__lte=end_date + ' 23:59:59')
    
    # 字段映射
    field_mapping = {
        'elderly__name': ('老人姓名', None),
        'plan__medication_name': ('药品名称', None),
        'actual_time': ('服药时间', None),
        'medication_status': ('状态', None),
        'remark': ('备注', None)
    }
    
    # 导出文件
    filename = f'服药记录_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
    
    # 记录日志
    log_operation(request.user, 'RECORD_EXPORT', f'导出服药记录，共{queryset.count()}条', 'SUCCESS', request)
    
    return export_queryset(queryset, field_mapping, filename, format)


@login_required
@family_required
def stats_family(request):
    """
    家属统计视图
    """
    # 获取时间范围参数
    range_type = request.GET.get('range', 'month')
    start_date_str = request.GET.get('start_date')
    end_date_str = request.GET.get('end_date')
    
    # 计算日期范围
    if range_type == 'custom' and start_date_str and end_date_str:
        try:
            start_date = timezone.datetime.strptime(start_date_str, '%Y-%m-%d').date()
            end_date = timezone.datetime.strptime(end_date_str, '%Y-%m-%d').date()
        except ValueError:
            # 日期格式错误，使用默认值
            start_date, end_date = calculate_date_range('month')
    else:
        start_date, end_date = calculate_date_range(range_type)
    
    # 获取家属统计数据
    stats = get_family_stats(request.user, start_date, end_date)
    
    # 获取家属的所有老人
    elders = Elder.objects.filter(family=request.user)
    
    return render(request, 'elders/stats_family.html', {
        'stats': stats,
        'elders': elders,
        'range_type': range_type,
        'start_date': start_date,
        'end_date': end_date,
        'start_date_str': start_date_str,
        'end_date_str': end_date_str
    })


@login_required
@family_required
def alert_export(request):
    """
    家属预警导出视图
    """
    # 获取筛选参数
    elderly_id = request.GET.get('elderly', '')
    handle_status = request.GET.get('status', '')
    start_date = request.GET.get('start_date', '')
    end_date = request.GET.get('end_date', '')
    format = request.GET.get('format', 'xlsx')
    
    # 基础查询
    queryset = MissedAlert.objects.filter(family=request.user)
    
    # 筛选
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



