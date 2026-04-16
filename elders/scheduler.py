from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from .utils import check_missed_plans
import logging

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 创建调度器
scheduler = BackgroundScheduler()

def start_scheduler():
    """
    启动定时任务调度器
    """
    try:
        # 添加定时任务，每分钟执行一次
        scheduler.add_job(
            check_missed_plans,
            trigger=CronTrigger(minute='*'),  # 每分钟执行一次
            id='check_missed_plans',
            name='检查漏服计划',
            replace_existing=True
        )
        
        # 启动调度器
        scheduler.start()
        logger.info('定时任务调度器已启动')
    except Exception as e:
        logger.error(f'启动定时任务调度器失败: {e}')

def stop_scheduler():
    """
    停止定时任务调度器
    """
    try:
        scheduler.shutdown()
        logger.info('定时任务调度器已停止')
    except Exception as e:
        logger.error(f'停止定时任务调度器失败: {e}')
