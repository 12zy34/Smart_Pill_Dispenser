from django.apps import AppConfig

class CommonConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'common'

    def ready(self):
        # 启动调度器
        from common.scheduler import start_scheduler
        start_scheduler()
