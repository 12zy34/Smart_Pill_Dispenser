from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User

class UserAdmin(BaseUserAdmin):
    list_display = ('phone', 'username', 'role', 'status', 'failed_logins', 'locked_until', 'create_time')
    list_filter = ('role', 'status')
    search_fields = ('phone', 'username')
    readonly_fields = ('create_time', 'update_time')
    fieldsets = (
        ('基本信息', {
            'fields': ('phone', 'username', 'password', 'role', 'status')
        }),
        ('登录信息', {
            'fields': ('failed_logins', 'locked_until')
        }),
        ('权限信息', {
            'fields': ('is_staff', 'is_superuser', 'groups', 'user_permissions')
        }),
        ('时间信息', {
            'fields': ('create_time', 'update_time')
        }),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone', 'username', 'password1', 'password2', 'role', 'status', 'is_staff', 'is_superuser'),
        }),
    )
    ordering = ('-create_time',)
    filter_horizontal = ('groups', 'user_permissions')
    username_field = 'phone'

admin.site.register(User, UserAdmin)
