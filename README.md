# 老人智能分药盒系统

一个基于 Django 的纯软件网页端系统，专注于老人服药计划管理、漏服监测和数据统计分析，帮助家属远程管理老人用药，保障用药安全。

## 项目简介

本项目为纯软件网页端系统，暂无接入任何硬件，聚焦家属对老人服药的远程管理需求和管理员的全局管控需求。通过服药计划制定、漏服自动监测、服药记录录入、数据统计分析等核心功能，解决老人用药安全痛点。

## 技术栈

- **后端**：Django 4.2+、Python 3.9+
- **数据库**：SQLite 3.0+
- **前端**：Django 模板引擎
- **部署**：支持本地服务器部署，适配 PC 端与移动端自适应显示

## 核心功能

### 家属端
- 账号注册登录、密码找回
- 老人信息管理（添加、修改、删除、查看）
- 服药计划管理（制定、修改、生效/失效）
- 服药记录录入（已服/漏服/手动补服）
- 漏服预警接收与处理
- 历史用药数据查看

### 管理员端
- 家属账号管控（启用/禁用）
- 全量数据查看（老人、计划、记录、预警）
- 服药数据统计与报表导出
- 系统参数配置
- 操作日志查看

## 用户角色

- **家属**：管理自己添加的老人信息、服药计划、服药记录，接收漏服预警
- **管理员**：全局管控所有数据，管理家属账号，配置系统参数
- **老人**：仅作为服药计划执行主体，无网页端操作权限

## 快速开始

### 环境要求
- Python 3.9+
- Django 4.2+
- SQLite 3.0+

### 安装步骤

1. 克隆项目
```bash
git clone 
cd Smart_Pill_Dispenser
```

2. 创建虚拟环境
```bash
python -m venv venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac
```

3. 安装依赖
```bash
pip install -r requirements.txt
```

4. 数据库迁移
```bash
python manage.py makemigrations
python manage.py migrate
```

5. 创建超级用户（管理员账号）
```bash
python manage.py createsuperuser
```

6. 启动开发服务器
```bash
python manage.py runserver
```

7. 访问系统
- 家属端：http://127.0.0.1:8000/family/
- 管理员端：http://127.0.0.1:8000/admin/
