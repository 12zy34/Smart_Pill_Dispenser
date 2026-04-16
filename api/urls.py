from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet, ElderViewSet, MedicationPlanViewSet,
    MedicationRecordViewSet, MissedAlertViewSet,
    LoginView, RegisterView, LogoutView, UserProfileView,
    DashboardStatsView, StatsView, FamilyListView, FamilyDetailView
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'elders', ElderViewSet, basename='elder')
router.register(r'plans', MedicationPlanViewSet, basename='plan')
router.register(r'records', MedicationRecordViewSet, basename='record')
router.register(r'alerts', MissedAlertViewSet, basename='alert')

urlpatterns = [
    path('', include(router.urls)),
    # 认证相关
    path('auth/login/', LoginView.as_view(), name='api_login'),
    path('auth/register/', RegisterView.as_view(), name='api_register'),
    path('auth/logout/', LogoutView.as_view(), name='api_logout'),
    path('auth/profile/', UserProfileView.as_view(), name='api_profile'),
    # 仪表板统计
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    # 详细统计数据
    path('stats/', StatsView.as_view(), name='stats'),
    # 家属管理（管理员）
    path('families/', FamilyListView.as_view(), name='family_list'),
    path('families/<int:pk>/', FamilyDetailView.as_view(), name='family_detail'),
]
