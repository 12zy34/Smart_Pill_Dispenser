from django.core.management.base import BaseCommand
from django.utils import timezone
from elders.models import PlanDraft


class Command(BaseCommand):
    help = '清理7天前的服药计划草稿'

    def handle(self, *args, **options):
        # 计算7天前的日期
        seven_days_ago = timezone.now() - timezone.timedelta(days=7)
        
        # 找到所有过期的草稿
        expired_drafts = PlanDraft.objects.filter(create_time__lt=seven_days_ago)
        
        # 统计要删除的草稿数量
        count = expired_drafts.count()
        
        # 删除过期草稿
        expired_drafts.delete()
        
        # 输出结果
        self.stdout.write(self.style.SUCCESS(f'成功清理 {count} 个过期草稿'))
