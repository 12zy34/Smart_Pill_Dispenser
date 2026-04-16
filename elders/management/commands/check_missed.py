from django.core.management.base import BaseCommand
from elders.utils import check_missed_plans


class Command(BaseCommand):
    help = '检查漏服计划并生成预警'

    def handle(self, *args, **options):
        """
        执行漏服检查
        """
        result = check_missed_plans()
        self.stdout.write(self.style.SUCCESS(result))
