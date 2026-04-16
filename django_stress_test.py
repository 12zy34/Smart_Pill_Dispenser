import time
import statistics
from django.test import Client
from django.utils import timezone

# 测试配置
TOTAL_REQUESTS = 200  # 总共200个请求

# 测试结果
response_times = {
    'login': [],
    'elder_list': [],
    'plan_list': [],
    'record_add': []
}

# 主测试函数
def run_stress_test():
    print(f'Starting stress test with {TOTAL_REQUESTS} total requests...')
    print('-' * 80)
    
    # 创建测试客户端
    client = Client()
    
    # 登录
    start_time = time.time()
    response = client.post('/login/', {
        'role': 'family',
        'account': '13800138000',
        'password': '123456'
    })
    end_time = time.time()
    login_time = (end_time - start_time) * 1000
    response_times['login'].append(login_time)
    print(f'Initial Login: {login_time:.2f}ms, Status: {response.status_code}')
    
    # 执行测试
    for i in range(TOTAL_REQUESTS):
        print(f'\nRequest {i+1}/{TOTAL_REQUESTS}:')
        
        # 测试登录
        start_time = time.time()
        response = client.post('/login/', {
            'role': 'family',
            'account': '13800138000',
            'password': '123456'
        })
        end_time = time.time()
        login_time = (end_time - start_time) * 1000
        response_times['login'].append(login_time)
        print(f'Login: {login_time:.2f}ms, Status: {response.status_code}')
        
        # 测试老人列表
        start_time = time.time()
        response = client.get('/elders/')
        end_time = time.time()
        elder_list_time = (end_time - start_time) * 1000
        response_times['elder_list'].append(elder_list_time)
        print(f'Elder List: {elder_list_time:.2f}ms, Status: {response.status_code}')
        
        # 测试计划列表
        start_time = time.time()
        response = client.get('/elders/plans/')
        end_time = time.time()
        plan_list_time = (end_time - start_time) * 1000
        response_times['plan_list'].append(plan_list_time)
        print(f'Plan List: {plan_list_time:.2f}ms, Status: {response.status_code}')
        
        # 测试记录添加
        start_time = time.time()
        response = client.post('/elders/records/add/', {
            'elderly': '1',
            'plan': '1',
            'medication_status': 'TAKEN',
            'actual_time': timezone.now().strftime('%Y-%m-%dT%H:%M'),
            'remark': '测试记录'
        })
        end_time = time.time()
        record_add_time = (end_time - start_time) * 1000
        response_times['record_add'].append(record_add_time)
        print(f'Record Add: {record_add_time:.2f}ms, Status: {response.status_code}')
    
    # 计算并打印结果
    print('\n' + '-' * 80)
    print('Stress Test Results:')
    print('-' * 80)
    
    for endpoint, times in response_times.items():
        if times:
            avg_time = statistics.mean(times)
            min_time = min(times)
            max_time = max(times)
            p95_time = sorted(times)[int(len(times) * 0.95)]
            print(f'{endpoint}:')
            print(f'  Average: {avg_time:.2f}ms')
            print(f'  Minimum: {min_time:.2f}ms')
            print(f'  Maximum: {max_time:.2f}ms')
            print(f'  95th Percentile: {p95_time:.2f}ms')
            print(f'  Total Requests: {len(times)}')
            print()

if __name__ == '__main__':
    import os
    import django
    
    # 设置Django环境
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'medicine_box.settings')
    django.setup()
    
    run_stress_test()
