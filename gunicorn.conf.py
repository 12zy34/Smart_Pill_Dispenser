# Gunicorn配置文件

# 绑定地址和端口
bind = '0.0.0.0:8000'

# 工作进程数
workers = 4

# 工作进程类型
worker_class = 'sync'

# 超时时间（秒）
timeout = 30

# 访问日志
accesslog = 'logs/gunicorn_access.log'

# 错误日志
errorlog = 'logs/gunicorn_error.log'

# 日志级别
loglevel = 'info'

# 进程名称
proc_name = 'medicine_box'
