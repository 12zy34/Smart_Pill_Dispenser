from django.shortcuts import render, redirect
from django.contrib.auth import login, logout, authenticate
from django.contrib import messages
from django.views.decorators.csrf import csrf_protect
from django.contrib.auth.decorators import login_required
from django.core.paginator import Paginator
import re
from .models import User
from .decorators import admin_required
from common.utils import log_operation


@csrf_protect
def register_view(request):
    """
    注册视图
    """
    if request.method == 'POST':
        phone = request.POST.get('phone')
        password = request.POST.get('password')
        password2 = request.POST.get('password2')
        
        # 校验链
        errors = []
        
        # 1. phone格式：11位纯数字正则
        if not re.match(r'^1[3-9]\d{9}$', phone):
            errors.append('手机号格式不正确，必须是11位数字')
        
        # 2. phone唯一性
        if User.objects.filter(phone=phone).exists():
            errors.append('该手机号已注册')
        
        # 3. password唯一性检查（不能与其他用户的密码相同）
        password_exists = False
        for user in User.objects.all():
            if user.check_password(password):
                password_exists = True
                break
        if password_exists:
            errors.append('该密码已被其他用户使用，请设置不同的密码')
        
        # 4. password长度6-16位
        if not 6 <= len(password) <= 16:
            errors.append('密码长度必须在6-16位之间')
        
        # 5. password含字母+数字（正则）
        if not re.match(r'^(?=.*[A-Za-z])(?=.*\d).+$', password):
            errors.append('密码必须包含字母和数字')
        
        # 6. password == password2
        if password != password2:
            errors.append('两次输入的密码不一致')
        
        if errors:
            for error in errors:
                messages.error(request, error)
            log_operation(None, 'REGISTER', f'注册账号失败: 手机号={phone}', 'FAIL', request)
            return render(request, 'accounts/register.html')
        
        # 成功：create_user，log(REGISTER,SUCCESS)，messages.success，redirect('login')
        user = User.objects.create_user(phone=phone, password=password, role='family')
        log_operation(user, 'REGISTER', f'注册账号成功: 手机号={phone}', 'SUCCESS', request)
        messages.success(request, '注册成功，请登录')
        return redirect('login')
    
    # GET：渲染注册表单（模板步骤4实现，先占位）
    return render(request, 'accounts/register.html')


@csrf_protect
def login_view(request):
    """
    登录视图
    """
    if request.method == 'POST':
        role = request.POST.get('role')
        account = request.POST.get('account')
        password = request.POST.get('password')
        
        # 分支查询：role='family'查phone，role='admin'查username
        if role == 'family':
            try:
                user = User.objects.get(phone=account)
            except User.DoesNotExist:
                messages.error(request, '该手机号未注册')
                log_operation(None, 'LOGIN', f'登录失败: 手机号未注册，手机号={account}', 'FAIL', request)
                return render(request, 'accounts/login.html')
        elif role == 'admin':
            try:
                user = User.objects.get(username=account)
            except User.DoesNotExist:
                messages.error(request, '该用户名未注册')
                log_operation(None, 'LOGIN', f'登录失败: 用户名未注册，用户名={account}', 'FAIL', request)
                return render(request, 'accounts/login.html')
        else:
            messages.error(request, '请选择正确的角色')
            log_operation(None, 'LOGIN', '登录失败: 角色选择错误', 'FAIL', request)
            return render(request, 'accounts/login.html')
        
        # 校验链
        # 1. status == 'ENABLED'
        if user.status != 'ENABLED':
            messages.error(request, '账户已被禁用')
            log_operation(user, 'LOGIN', f'登录失败: 账户已被禁用，用户={user.phone if user.role == "family" else user.username}', 'FAIL', request)
            return render(request, 'accounts/login.html')
        
        # 2. is_locked（计算剩余分钟）
        if user.is_locked:
            remaining_minutes = user.get_remaining_lock_minutes()
            messages.error(request, f'账户已被锁定，请{remaining_minutes}分钟后再试')
            log_operation(user, 'LOGIN', f'登录失败: 账户已被锁定，用户={user.phone if user.role == "family" else user.username}', 'FAIL', request)
            return render(request, 'accounts/login.html')
        
        # 3. check_password（失败则record_failed_login，提示剩余次数）
        if not user.check_password(password):
            user.record_failed_login()
            remaining_attempts = 3 - user.failed_logins
            if user.is_locked:
                messages.error(request, '账户已被锁定，请1小时后再试')
                log_operation(user, 'LOGIN', f'登录失败: 密码错误，账户被锁定，用户={user.phone if user.role == "family" else user.username}', 'FAIL', request)
            else:
                messages.error(request, f'密码错误，还有{remaining_attempts}次机会')
                log_operation(user, 'LOGIN', f'登录失败: 密码错误，用户={user.phone if user.role == "family" else user.username}', 'FAIL', request)
            return render(request, 'accounts/login.html')
        
        # 成功：reset_failed_login()，login()，log(LOGIN,SUCCESS)，角色对应重定向
        user.reset_failed_login()
        login(request, user)
        log_operation(user, 'LOGIN', f'登录成功: 用户={user.phone if user.role == "family" else user.username}', 'SUCCESS', request)
        messages.success(request, '登录成功')
        
        # 角色对应重定向（先占位）
        if role == 'family':
            return redirect('/')
        else:
            return redirect('/admin/')
    
    # GET：渲染登录页，含角色选择
    return render(request, 'accounts/login.html')


@login_required
def logout_view(request):
    """
    登出视图
    """
    user = request.user
    logout(request)
    log_operation(user, 'LOGOUT', '登出成功', 'SUCCESS', request)
    messages.info(request, '已登出')
    return redirect('login')


@csrf_protect
def forgot_password_view(request):
    """
    忘记密码视图
    单页两步：session['forgot_step']控制
    """
    # 初始化session
    if 'forgot_step' not in request.session:
        request.session['forgot_step'] = 1
    
    if request.method == 'POST':
        if request.session['forgot_step'] == 1:
            # step=1：验证phone存在性，存在则进入step=2
            phone = request.POST.get('phone')
            try:
                user = User.objects.get(phone=phone, role='family')
                request.session['forgot_phone'] = phone
                request.session['forgot_step'] = 2
                messages.success(request, '验证成功，请设置新密码')
                log_operation(user, 'FORGOT_PASSWORD', f'验证手机号成功: {phone}', 'SUCCESS', request)
            except User.DoesNotExist:
                messages.error(request, '该手机号未注册')
                log_operation(None, 'FORGOT_PASSWORD', f'验证手机号失败: {phone}', 'FAIL', request)
        
        elif request.session['forgot_step'] == 2:
            # step=2：新密码校验（同注册），更新密码，清除session，log，跳转login
            password = request.POST.get('password')
            password2 = request.POST.get('password2')
            
            # 密码校验
            errors = []
            if not 6 <= len(password) <= 16:
                errors.append('密码长度必须在6-16位之间')
            if not re.match(r'^(?=.*[A-Za-z])(?=.*\d).+$', password):
                errors.append('密码必须包含字母和数字')
            if password != password2:
                errors.append('两次输入的密码不一致')
            
            if errors:
                for error in errors:
                    messages.error(request, error)
                log_operation(None, 'FORGOT_PASSWORD', '设置新密码失败', 'FAIL', request)
            else:
                # 更新密码
                phone = request.session.get('forgot_phone')
                user = User.objects.get(phone=phone)
                user.set_password(password)
                user.save()
                
                # 清除session
                del request.session['forgot_step']
                del request.session['forgot_phone']
                
                log_operation(user, 'FORGOT_PASSWORD', '重置密码成功', 'SUCCESS', request)
                messages.success(request, '密码重置成功，请登录')
                return redirect('login')
    
    return render(request, 'accounts/forgot_password.html')


@login_required
@csrf_protect
def profile_view(request):
    """
    个人中心视图
    """
    if request.method == 'POST':
        action = request.POST.get('action')
        
        if action == 'change_password':
            # 修改密码
            old_password = request.POST.get('old_password')
            new_password = request.POST.get('new_password')
            confirm_password = request.POST.get('confirm_password')
            
            # 校验原密码
            if not request.user.check_password(old_password):
                messages.error(request, '原密码错误')
                log_operation(request.user, 'CHANGE_PASSWORD', '修改密码失败：原密码错误', 'FAIL', request)
                return redirect('profile')
            
            # 校验新密码
            errors = []
            if not 6 <= len(new_password) <= 16:
                errors.append('密码长度必须在6-16位之间')
            if not re.match(r'^(?=.*[A-Za-z])(?=.*\d).+$', new_password):
                errors.append('密码必须包含字母和数字')
            if new_password != confirm_password:
                errors.append('两次输入的密码不一致')
            
            if errors:
                for error in errors:
                    messages.error(request, error)
                log_operation(request.user, 'CHANGE_PASSWORD', '修改密码失败：密码格式错误', 'FAIL', request)
                return redirect('profile')
            
            # 更新密码
            request.user.set_password(new_password)
            request.user.save()
            log_operation(request.user, 'CHANGE_PASSWORD', '修改密码成功', 'SUCCESS', request)
            messages.success(request, '密码修改成功，请重新登录')
            return redirect('login')
        
        elif action == 'change_phone':
            # 修改手机号（仅家属）
            if request.user.role != 'family':
                messages.error(request, '管理员账号无法修改手机号')
                return redirect('profile')
            
            new_phone = request.POST.get('new_phone')
            phone_password = request.POST.get('phone_password')
            
            # 校验密码
            if not request.user.check_password(phone_password):
                messages.error(request, '密码错误')
                log_operation(request.user, 'CHANGE_PHONE', '修改手机号失败：密码错误', 'FAIL', request)
                return redirect('profile')
            
            # 校验手机号
            if not re.match(r'^1[3-9]\d{9}$', new_phone):
                messages.error(request, '手机号格式不正确，必须是11位数字')
                log_operation(request.user, 'CHANGE_PHONE', '修改手机号失败：手机号格式错误', 'FAIL', request)
                return redirect('profile')
            
            # 校验手机号唯一性
            if User.objects.filter(phone=new_phone).exists():
                messages.error(request, '该手机号已被使用')
                log_operation(request.user, 'CHANGE_PHONE', '修改手机号失败：手机号已被使用', 'FAIL', request)
                return redirect('profile')
            
            # 更新手机号
            request.user.phone = new_phone
            request.user.save()
            log_operation(request.user, 'CHANGE_PHONE', f'修改手机号成功：{new_phone}', 'SUCCESS', request)
            messages.success(request, '手机号修改成功')
            return redirect('profile')
    
    return render(request, 'accounts/profile.html')


@admin_required
@csrf_protect
def user_list_view(request):
    """
    管理员用户管理视图
    """
    # 获取所有家属账号
    family_users = User.objects.filter(role='family').order_by('-create_time')
    
    # 分页
    paginator = Paginator(family_users, 10)
    page_number = request.GET.get('page')
    users = paginator.get_page(page_number)
    
    return render(request, 'admin/user_list.html', {'users': users, 'paginator': paginator})


@admin_required
@csrf_protect
def user_toggle_view(request):
    """
    切换用户状态视图
    """
    if request.method == 'POST':
        user_id = request.POST.get('user_id')
        status = request.POST.get('status')
        
        try:
            user = User.objects.get(id=user_id, role='family')
            user.status = status
            user.save()
            
            action = '启用' if status == 'ENABLED' else '禁用'
            log_operation(request.user, 'TOGGLE_USER_STATUS', f'{action}用户：{user.phone}', 'SUCCESS', request)
            messages.success(request, f'账号{action}成功')
        except User.DoesNotExist:
            messages.error(request, '用户不存在')
            log_operation(request.user, 'TOGGLE_USER_STATUS', '切换用户状态失败：用户不存在', 'FAIL', request)
    
    return redirect('user_list')
