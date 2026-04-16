from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.utils import timezone
from django.db.models import Q
from django.http import FileResponse
import os
from datetime import datetime, timedelta

from accounts.decorators import admin_required
from common.models import SystemConfig, OperationLog
from common.export_utils import export_queryset
from common.utils import log_operation

@admin_required
def settings_view(request):
    """
    系统配置管理视图
    """
    config = SystemConfig.get_config()
    
    if request.method == 'POST':
        # 处理表单提交
        try:
            missed_judge_minutes = int(request.POST.get('missed_judge_minutes'))
            password_min_length = int(request.POST.get('password_min_length'))
            password_require_complex = request.POST.get('password_require_complex') == 'on'
            page_size = int(request.POST.get('page_size'))
            backup_time = request.POST.get('backup_time')
            backup_keep_days = int(request.POST.get('backup_keep_days'))
            
            # 验证字段范围
            if not 5 <= missed_judge_minutes <= 30:
                messages.error(request, '请输入5-30之间的数字')
                return redirect('settings')
            
            if not 6 <= password_min_length <= 16:
                messages.error(request, '请输入6-16之间的数字')
                return redirect('settings')
            
            if not 5 <= page_size <= 20:
                messages.error(request, '请输入5-20之间的数字')
                return redirect('settings')
            
            if not 7 <= backup_keep_days <= 30:
                messages.error(request, '请输入7-30之间的数字')
                return redirect('settings')
            
            # 更新配置
            config.missed_judge_minutes = missed_judge_minutes
            config.password_min_length = password_min_length
            config.password_require_complex = password_require_complex
            config.page_size = page_size
            config.backup_time = backup_time
            config.backup_keep_days = backup_keep_days
            config.save()
            
            # 记录日志
            log_operation(request.user, 'SETTINGS_UPDATE', f'修改系统配置：漏服判断时长={missed_judge_minutes}，密码最小长度={password_min_length}，分页大小={page_size}，备份时间={backup_time}，备份保留天数={backup_keep_days}', 'SUCCESS', request)
            
            # 更新调度器配置
            from common.scheduler import update_scheduler
            update_scheduler()
            
            messages.success(request, '配置保存成功')
            return redirect('settings')
            
        except ValueError:
            messages.error(request, '请输入有效的数字')
            return redirect('settings')
    
    return render(request, 'admin/settings.html', {'config': config})

@admin_required
def log_list(request):
    """
    操作日志查看视图
    """
    # 获取筛选参数
    user_id = request.GET.get('user')
    operation_type = request.GET.get('operation_type')
    start_date = request.GET.get('start_date')
    end_date = request.GET.get('end_date')
    
    # 构建查询
    logs = OperationLog.objects.all().order_by('-operation_time')
    
    # 应用筛选
    if user_id:
        logs = logs.filter(user_id=user_id)
    
    if operation_type:
        logs = logs.filter(operation_type=operation_type)
    
    if start_date:
        start_datetime = timezone.make_aware(datetime.strptime(start_date, '%Y-%m-%d'))
        logs = logs.filter(operation_time__gte=start_datetime)
    
    if end_date:
        end_datetime = timezone.make_aware(datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1))
        logs = logs.filter(operation_time__lt=end_datetime)
    
    # 分页
    page_size = 20
    from django.core.paginator import Paginator
    paginator = Paginator(logs, page_size)
    page = request.GET.get('page')
    log_items = paginator.get_page(page)
    
    # 获取所有用户和操作类型用于筛选
    from django.contrib.auth.models import User
    users = User.objects.all()
    
    operation_types = OperationLog.objects.values_list('operation_type', flat=True).distinct()
    
    # 导出功能
    if request.GET.get('export') == 'excel':
        filename = f'operation_logs_{timezone.now().strftime("%Y%m%d_%H%M%S")}'
        field_mapping = {
            'id': ('ID', None),
            'user': ('操作人', None),
            'operation_type': ('操作类型', None),
            'operation_content': ('操作内容', None),
            'operation_result': ('操作结果', None),
            'ip_address': ('IP地址', None),
            'operation_time': ('操作时间', None)
        }
        return export_queryset(logs, field_mapping, filename, 'xlsx')
    
    return render(request, 'admin/log_list.html', {
        'logs': log_items,
        'users': users,
        'operation_types': operation_types,
        'user_id': user_id,
        'operation_type': operation_type,
        'start_date': start_date,
        'end_date': end_date
    })

@admin_required
def backup_download(request, filename):
    """
    备份文件下载视图
    """
    backup_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backup')
    file_path = os.path.join(backup_dir, filename)
    
    if os.path.exists(file_path):
        return FileResponse(open(file_path, 'rb'), as_attachment=True, filename=filename)
    else:
        messages.error(request, '文件不存在')
        return redirect('backup_list')

@admin_required
def backup_list(request):
    """
    备份文件列表视图
    """
    backup_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backup')
    
    # 确保备份目录存在
    if not os.path.exists(backup_dir):
        os.makedirs(backup_dir)
    
    # 获取备份文件列表
    backup_files = []
    for file in os.listdir(backup_dir):
        if file.endswith('.sqlite3'):
            file_path = os.path.join(backup_dir, file)
            backup_files.append({
                'name': file,
                'size': os.path.getsize(file_path),
                'mtime': datetime.fromtimestamp(os.path.getmtime(file_path))
            })
    
    # 按修改时间排序
    backup_files.sort(key=lambda x: x['mtime'], reverse=True)
    
    return render(request, 'admin/backup_list.html', {'backup_files': backup_files})
