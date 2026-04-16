from accounts.models import User

# 检查管理员是否存在
admin_exists = User.objects.filter(username='admin').exists()
print('管理员是否存在:', admin_exists)

if admin_exists:
    admin = User.objects.get(username='admin')
    print('is_superuser:', admin.is_superuser)
    print('is_staff:', admin.is_staff)
    print('is_active:', admin.is_active)
    print('密码校验:', admin.check_password('admin123'))
    print('角色:', admin.role)
    print('状态:', admin.status)
    
    # 测试失败登录记录
    print('\n测试失败登录记录:')
    admin.reset_failed_login()
    print('初始 failed_logins:', admin.failed_logins)
    print('初始 is_locked:', admin.is_locked)
    
    admin.record_failed_login()
    print('第一次失败后 failed_logins:', admin.failed_logins)
    
    admin.record_failed_login()
    print('第二次失败后 failed_logins:', admin.failed_logins)
    
    admin.record_failed_login()
    print('第三次失败后 failed_logins:', admin.failed_logins)
    print('is_locked:', admin.is_locked)
    print('剩余锁定分钟数:', admin.get_remaining_lock_minutes())
    
    # 测试重置失败登录
    admin.reset_failed_login()
    print('\n重置后:')
    print('failed_logins:', admin.failed_logins)
    print('is_locked:', admin.is_locked)
