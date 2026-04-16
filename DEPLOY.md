# 部署文档

## 环境要求
- Python 3.9+
- 2GB RAM
- 5GB 磁盘空间
- Linux/Unix系统

## 安装步骤

### 1. 克隆代码
```bash
git clone https://github.com/yourusername/medicine-box.git
cd medicine-box
```

### 2. 创建虚拟环境
```bash
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# 或
venv\Scripts\activate  # Windows
```

### 3. 安装依赖
```bash
pip install -r requirements.txt
```

### 4. 数据库迁移
```bash
python manage.py migrate
```

### 5. 收集静态文件
```bash
python manage.py collectstatic --noinput
```

## 配置

### 方法1：使用环境变量
创建`.env`文件：
```
SECRET_KEY=your-secret-key
DEBUG=False
ALLOWED_HOSTS=yourdomain.com
```

### 方法2：修改settings_production.py
编辑`medicine_box/settings_production.py`文件，修改以下配置：
- `ALLOWED_HOSTS`：添加你的域名
- `DATABASES`：配置数据库连接
- 其他配置根据需要调整

## 启动

### 方法1：使用gunicorn命令
```bash
gunicorn --config gunicorn.conf.py medicine_box.wsgi:application
```

### 方法2：使用systemd服务
1. 将`medicine_box.service`文件复制到`/etc/systemd/system/`
2. 修改文件中的路径为实际路径
3. 启动服务：
   ```bash
   sudo systemctl enable medicine_box
   sudo systemctl start medicine_box
   ```

### 方法3：使用Docker
```bash
docker build -t medicine-box .
docker run -d -p 8000:8000 --name medicine-box medicine-box
```

## 反向代理配置

1. 安装nginx
2. 将`nginx.conf`文件复制到`/etc/nginx/sites-available/`
3. 修改文件中的路径和域名
4. 创建符号链接：
   ```bash
   sudo ln -s /etc/nginx/sites-available/nginx.conf /etc/nginx/sites-enabled/
   ```
5. 测试配置：
   ```bash
   sudo nginx -t
   ```
6. 重启nginx：
   ```bash
   sudo systemctl restart nginx
   ```

## 备份配置

创建定时备份脚本`backup.sh`：
```bash
#!/bin/bash

# 创建备份目录
BACKUP_DIR="/path/to/backups"
mkdir -p $BACKUP_DIR

# 备份数据库
BACKUP_FILE="$BACKUP_DIR/db_$(date +%Y%m%d_%H%M%S).sqlite3"
cp /path/to/medicine1/db.sqlite3 $BACKUP_FILE

# 压缩备份文件
tar -czf "$BACKUP_FILE.tar.gz" $BACKUP_FILE
rm $BACKUP_FILE

# 删除7天前的备份
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

添加到crontab：
```bash
crontab -e
```

添加以下行（每天凌晨3点备份）：
```
0 3 * * * /path/to/backup.sh
```

## 更新

1. 拉取最新代码：
   ```bash
git pull
   ```

2. 激活虚拟环境：
   ```bash
source venv/bin/activate
   ```

3. 安装新依赖（如果有）：
   ```bash
pip install -r requirements.txt
   ```

4. 数据库迁移：
   ```bash
python manage.py migrate
   ```

5. 收集静态文件：
   ```bash
python manage.py collectstatic --noinput
   ```

6. 重启服务：
   ```bash
# 使用systemd
sudo systemctl restart medicine_box

# 或使用Docker
docker restart medicine-box
   ```

## 日志管理

- Django日志：`logs/django.log`
- Gunicorn日志：`logs/gunicorn_access.log`和`logs/gunicorn_error.log`
- Nginx日志：`/var/log/nginx/access.log`和`/var/log/nginx/error.log`

定期检查日志文件，确保系统正常运行。
