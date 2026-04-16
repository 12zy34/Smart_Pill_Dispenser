import requests
import time
import threading
import statistics
import re

# 测试配置
BASE_URL = 'http://localhost:8000'
CONCURRENT_USERS = 10  # 先测试10个并发用户
REQUESTS_PER_USER = 5  # 每个用户5个请求

# 测试结果
response_times = {}

# 获取CSRF token
def get_csrf_token(session):
    response = session.get(f'{BASE_URL}/login/')
    csrf_token = re.search(r'name="csrfmiddlewaretoken" value="(.+?)"', response.text).group(1)
    return csrf_token

# 登录获取session
def get_session():
    session = requests.Session()
    # 获取CSRF token
    csrf_token = get_csrf_token(session)
    # 登录
    response = session.post(f'{BASE_URL}/login/', {
        'csrfmiddlewaretoken': csrf_token,
        'role': 'family',
        'account': '13800138000',
        'password': '123456'
    })
    return session

# 测试登录接口
def test_login(user_id):
    session = requests.Session()
    csrf_token = get_csrf_token(session)
    start_time = time.time()
    response = session.post(f'{BASE_URL}/login/', {
        'csrfmiddlewaretoken': csrf_token,
        'role': 'family',
        'account': '13800138000',
        'password': '123456'
    })
    end_time = time.time()
    response_time = (end_time - start_time) * 1000  # 转换为毫秒
    if 'login' not in response_times:
        response_times['login'] = []
    response_times['login'].append(response_time)
    print(f'User {user_id} - Login: {response_time:.2f}ms, Status: {response.status_code}')

# 测试老人列表接口
def test_elder_list(user_id, session):
    start_time = time.time()
    response = session.get(f'{BASE_URL}/elders/')
    end_time = time.time()
    response_time = (end_time - start_time) * 1000  # 转换为毫秒
    if 'elder_list' not in response_times:
        response_times['elder_list'] = []
    response_times['elder_list'].append(response_time)
    print(f'User {user_id} - Elder List: {response_time:.2f}ms, Status: {response.status_code}')

# 测试计划列表接口
def test_plan_list(user_id, session):
    start_time = time.time()
    response = session.get(f'{BASE_URL}/elders/plans/')
    end_time = time.time()
    response_time = (end_time - start_time) * 1000  # 转换为毫秒
    if 'plan_list' not in response_times:
        response_times['plan_list'] = []
    response_times['plan_list'].append(response_time)
    print(f'User {user_id} - Plan List: {response_time:.2f}ms, Status: {response.status_code}')

# 测试记录添加接口
def test_record_add(user_id, session):
    # 获取CSRF token
    response = session.get(f'{BASE_URL}/elders/records/add/')
    csrf_token = re.search(r'name="csrfmiddlewaretoken" value="(.+?)"', response.text).group(1)
    
    start_time = time.time()
    response = session.post(f'{BASE_URL}/elders/records/add/', {
        'csrfmiddlewaretoken': csrf_token,
        'elderly': '1',
        'plan': '1',
        'medication_status': 'TAKEN',
        'actual_time': '2024-01-01T12:00',
        'remark': '测试记录'
    })
    end_time = time.time()
    response_time = (end_time - start_time) * 1000  # 转换为毫秒
    if 'record_add' not in response_times:
        response_times['record_add'] = []
    response_times['record_add'].append(response_time)
    print(f'User {user_id} - Record Add: {response_time:.2f}ms, Status: {response.status_code}')

# 单个用户的测试任务
def user_task(user_id):
    session = get_session()
    for _ in range(REQUESTS_PER_USER):
        test_login(user_id)
        test_elder_list(user_id, session)
        test_plan_list(user_id, session)
        test_record_add(user_id, session)

# 主测试函数
def run_stress_test():
    print(f'Starting stress test with {CONCURRENT_USERS} concurrent users...')
    print(f'Each user will make {REQUESTS_PER_USER} requests per endpoint')
    print('-' * 80)
    
    # 创建并启动线程
    threads = []
    for i in range(CONCURRENT_USERS):
        thread = threading.Thread(target=user_task, args=(i+1,))
        threads.append(thread)
        thread.start()
    
    # 等待所有线程完成
    for thread in threads:
        thread.join()
    
    # 计算并打印结果
    print('-' * 80)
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
    run_stress_test()
