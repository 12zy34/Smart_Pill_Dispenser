from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from django.conf import settings
from django.core.management import call_command
from datetime import datetime
import logging

# 配置日志
logger = logging.getLogger(__name__)

# 创建后台调度器
scheduler = BackgroundScheduler()

def backup_db():
    """
    执行数据库备份
    """
    try:
        logger.info('开始执行数据库备份')
        call_command('backup_db')
        logger.info('数据库备份执行完成')
    except Exception as e:
        logger.error(f'数据库备份执行失败: {str(e)}')

def start_scheduler():
    """
    启动调度器
    """
    from common.models import SystemConfig
    
    # 获取系统配置
    config = SystemConfig.get_config()
    backup_time = config.backup_time
    
    # 解析备份时间
    hour = backup_time.hour
    minute = backup_time.minute
    
    # 添加定时任务
    scheduler.add_job(
        backup_db,
        CronTrigger(hour=hour, minute=minute),
        id='backup_db',
        name='数据库备份',
        replace_existing=True
    )
    
    # 启动调度器
    if not scheduler.running:
        scheduler.start()
        logger.info('调度器启动成功')

def update_scheduler():
    """
    更新调度器配置
    """
    from common.models import SystemConfig
    
    # 获取系统配置
    config = SystemConfig.get_config()
    backup_time = config.backup_time
    
    # 解析备份时间
    hour = backup_time.hour
    minute = backup_time.minute
    
    # 更新定时任务
    scheduler.reschedule_job(
        'backup_db',
        trigger=CronTrigger(hour=hour, minute=minute)
    )
    
    logger.info('调度器配置更新成功')
