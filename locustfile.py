from locust import HttpUser, task, between
import json

class MedicineBoxUser(HttpUser):
    wait_time = between(1, 3)
    
    def on_start(self):
        # 登录
        self.login()
    
    def login(self):
        # 家属登录
        response = self.client.post('/login/', {
            'role': 'family',
            'account': '13800138000',  # 测试账号
            'password': '123456'
        })
        # 保存session
        self.client.cookies.update(response.cookies)
    
    @task(1)
    def test_login(self):
        # 测试登录接口
        self.client.post('/login/', {
            'role': 'family',
            'account': '13800138000',
            'password': '123456'
        })
    
    @task(2)
    def test_elder_list(self):
        # 测试老人列表接口
        self.client.get('/elders/')
    
    @task(2)
    def test_plan_list(self):
        # 测试计划列表接口
        self.client.get('/elders/plans/')
    
    @task(1)
    def test_record_add(self):
        # 测试记录添加接口
        # 注意：这里需要根据实际情况修改参数
        response = self.client.post('/elders/records/add/', {
            'elderly': '1',  # 老人ID
            'plan': '1',     # 计划ID
            'medication_status': 'TAKEN',
            'actual_time': '2024-01-01T12:00',
            'remark': '测试记录'
        })
