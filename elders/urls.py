from django.urls import path
from .views import elder_list, elder_add, elder_edit, elder_delete, plan_list, plan_add, plan_draft_save, plan_detail, plan_edit, plan_delete, plan_toggle_status, plan_export, record_list, record_add, record_edit, record_delete, record_batch_add, get_plans_by_elderly, get_unhandled_alert_count, alert_list, alert_handle, stats_family
from .views_admin import admin_elder_list, admin_elder_detail, admin_plan_list, admin_alert_list, admin_alert_detail, admin_alert_correct, alert_export, stats_chart_data, admin_stats_dashboard, admin_stats_detail, stats_export, medication_list, medication_add, medication_edit, medication_delete, record_export_admin, plan_export_admin

urlpatterns = [
    # 老人管理
    path('', elder_list, name='elder_list'),
    path('add/', elder_add, name='elder_add'),
    path('<int:pk>/edit/', elder_edit, name='elder_edit'),
    path('<int:pk>/delete/', elder_delete, name='elder_delete'),
    
    # 服药计划管理
    path('plans/', plan_list, name='plan_list'),
    path('plans/add/', plan_add, name='plan_add'),
    path('plans/draft/save/', plan_draft_save, name='plan_draft_save'),
    path('plans/<int:pk>/', plan_detail, name='plan_detail'),
    path('plans/<int:pk>/edit/', plan_edit, name='plan_edit'),
    path('plans/<int:pk>/delete/', plan_delete, name='plan_delete'),
    path('plans/<int:pk>/toggle/<str:action>/', plan_toggle_status, name='plan_toggle_status'),
    path('plans/export/', plan_export, name='plan_export'),
    
    # 服药记录管理
    path('records/', record_list, name='record_list'),
    path('records/add/', record_add, name='record_add'),
    path('records/batch_add/', record_batch_add, name='record_batch_add'),
    path('records/<int:pk>/edit/', record_edit, name='record_edit'),
    path('records/<int:pk>/delete/', record_delete, name='record_delete'),
    path('records/get_plans/', get_plans_by_elderly, name='get_plans_by_elderly'),
    
    # 预警管理
    path('alerts/', alert_list, name='alert_list'),
    path('alerts/count/', get_unhandled_alert_count, name='get_unhandled_alert_count'),
    path('alerts/<int:pk>/handle/<str:method>/', alert_handle, name='alert_handle'),
    
    # 导出功能
    path('plans/export/', plan_export, name='plan_export'),
    path('alerts/export/', alert_export, name='alert_export'),
    
    # 统计管理
    path('stats/', stats_family, name='stats_family'),
    
    # 管理员视图
    path('admin/elders/', admin_elder_list, name='admin_elder_list'),
    path('admin/elders/<int:pk>/', admin_elder_detail, name='admin_elder_detail'),
    path('admin/plans/', admin_plan_list, name='admin_plan_list'),
    path('admin/plans/export/', plan_export_admin, name='plan_export_admin'),
    path('admin/alerts/', admin_alert_list, name='admin_alert_list'),
    path('admin/alerts/<int:pk>/', admin_alert_detail, name='admin_alert_detail'),
    path('admin/alerts/<int:pk>/correct/', admin_alert_correct, name='admin_alert_correct'),
    path('admin/alerts/export/', alert_export, name='alert_export'),
    path('admin/records/export/', record_export_admin, name='record_export_admin'),
    # 统计管理
    path('admin/stats/', admin_stats_dashboard, name='admin_stats_dashboard'),
    path('admin/stats/detail/', admin_stats_detail, name='admin_stats_detail'),
    path('admin/stats/chart-data/', stats_chart_data, name='stats_chart_data'),
    path('admin/stats/export/', stats_export, name='stats_export'),
    
    # 常用药品管理
    path('admin/medications/', medication_list, name='medication_list'),
    path('admin/medications/add/', medication_add, name='medication_add'),
    path('admin/medications/<int:pk>/edit/', medication_edit, name='medication_edit'),
    path('admin/medications/<int:pk>/delete/', medication_delete, name='medication_delete'),
]
