from django.apps import AppConfig


class EldersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'elders'
    
    def ready(self):
        """
        应用启动时执行
        """
        # 导入调度器模块
        from .scheduler import start_scheduler
        # 启动定时任务调度器
        start_scheduler()
