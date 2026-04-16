from django.core.management.base import BaseCommand
from common.models import SystemConfig

class Command(BaseCommand):
    help = '初始化系统配置'

    def handle(self, *args, **kwargs):
        # 获取或创建系统配置
        config = SystemConfig.get_config()
        self.stdout.write(self.style.SUCCESS(f'系统配置初始化成功：漏服判断时长 = {config.missed_judge_minutes}分钟'))