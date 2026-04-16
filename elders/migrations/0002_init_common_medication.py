from django.db import migrations


def init_common_medication(apps, schema_editor):
    CommonMedication = apps.get_model('elders', 'CommonMedication')
    
    medications = [
        {'name': '硝苯地平缓释片', 'normal_dose': '1-2片'}, 
        {'name': '二甲双胍片', 'normal_dose': '1-2片'}, 
        {'name': '阿司匹林肠溶片', 'normal_dose': '1片'}, 
        {'name': '阿托伐他汀钙片', 'normal_dose': '1片'}, 
        {'name': '氨氯地平片', 'normal_dose': '1片'}, 
        {'name': '美托洛尔片', 'normal_dose': '1-2片'}, 
    ]
    
    for med in medications:
        CommonMedication.objects.create(**med)


class Migration(migrations.Migration):

    dependencies = [
        ('elders', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(init_common_medication),
    ]
