from django.urls import path
from .views_admin import settings_view, log_list, backup_list, backup_download

urlpatterns = [
    # 系统配置管理
    path('admin/settings/', settings_view, name='settings'),
    
    # 操作日志查看
    path('admin/logs/', log_list, name='log_list'),
    
    # 备份管理
    path('admin/backups/', backup_list, name='backup_list'),
    path('admin/backups/download/<str:filename>/', backup_download, name='backup_download'),
]
