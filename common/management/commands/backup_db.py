import os
import shutil
from datetime import datetime, timedelta
from django.core.management.base import BaseCommand
from django.conf import settings

class Command(BaseCommand):
    help = '备份数据库并清理过期备份'
    
    def handle(self, *args, **kwargs):
        # 获取系统配置
        from common.models import SystemConfig
        config = SystemConfig.get_config()
        
        # 创建备份目录
        backup_dir = os.path.join(settings.BASE_DIR, 'backup')
        if not os.path.exists(backup_dir):
            os.makedirs(backup_dir)
        
        # 备份数据库
        db_path = os.path.join(settings.BASE_DIR, 'db.sqlite3')
        if os.path.exists(db_path):
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_filename = 'db_{}.sqlite3'.format(timestamp)
            backup_path = os.path.join(backup_dir, backup_filename)
            
            shutil.copy2(db_path, backup_path)
            self.stdout.write(self.style.SUCCESS('数据库备份成功: {}'.format(backup_filename)))
        else:
            self.stdout.write(self.style.ERROR('数据库文件不存在'))
        
        # 清理过期备份
        keep_days = config.backup_keep_days
        cutoff_date = datetime.now() - timedelta(days=keep_days)
        
        for file in os.listdir(backup_dir):
            if file.endswith('.sqlite3'):
                file_path = os.path.join(backup_dir, file)
                file_mtime = datetime.fromtimestamp(os.path.getmtime(file_path))
                
                if file_mtime < cutoff_date:
                    os.remove(file_path)
                    self.stdout.write(self.style.SUCCESS('清理过期备份: {}'.format(file)))
