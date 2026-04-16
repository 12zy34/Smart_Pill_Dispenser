from django.contrib.auth.decorators import user_passes_test
from django.http import HttpResponseForbidden


def family_required(function=None, login_url=None):
    """
    装饰器：检查用户角色是否为家属
    """
    def check_role(user):
        return user.role == 'family'
    
    actual_decorator = user_passes_test(
        check_role,
        login_url=login_url,
        redirect_field_name=None
    )
    
    if function:
        return actual_decorator(function)
    return actual_decorator


def admin_required(function=None, login_url=None):
    """
    装饰器：检查用户角色是否为管理员
    """
    def check_role(user):
        return user.role == 'admin'
    
    actual_decorator = user_passes_test(
        check_role,
        login_url=login_url,
        redirect_field_name=None
    )
    
    if function:
        return actual_decorator(function)
    return actual_decorator
