import csv
from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment
from django.utils import timezone


def get_field_value(obj, field_name, format_func=None):
    """
    获取对象的字段值，支持外键关联
    :param obj: 模型对象
    :param field_name: 字段名，支持外键关联，如 'elderly__name'
    :param format_func: 格式化函数
    :return: 字段值
    """
    # 处理外键关联
    if '__' in field_name:
        parts = field_name.split('__')
        current_obj = obj
        for part in parts:
            try:
                current_obj = getattr(current_obj, part)
                if current_obj is None:
                    return ''
            except AttributeError:
                return ''
        value = current_obj
    else:
        # 处理普通字段
        try:
            value = getattr(obj, field_name)
        except AttributeError:
            return ''
    
    # 处理 choices 字段
    if hasattr(obj, f'get_{field_name}_display'):
        value = getattr(obj, f'get_{field_name}_display')()
    
    # 处理日期时间字段
    if hasattr(value, 'strftime'):
        value = value.strftime('%Y-%m-%d %H:%M:%S')
    
    # 应用格式化函数
    if format_func:
        value = format_func(value)
    
    return value


def export_queryset_to_excel(queryset, field_mapping, filename):
    """
    导出查询集到Excel文件
    :param queryset: 要导出的查询集
    :param field_mapping: 字段映射，格式为 {'db_field': ('列标题', '格式化函数')}
    :param filename: 文件名
    :return: HttpResponse
    """
    # 创建工作簿
    wb = Workbook()
    ws = wb.active
    
    # 设置表头
    headers = [title for _, (title, _) in field_mapping.items()]
    ws.append(headers)
    
    # 设置表头样式
    for col in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col)
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal='center')
    
    # 填充数据
    for obj in queryset:
        row_data = []
        for field, (_, format_func) in field_mapping.items():
            value = get_field_value(obj, field, format_func)
            row_data.append(value)
        ws.append(row_data)
    
    # 调整列宽
    for col in range(1, len(headers) + 1):
        ws.column_dimensions[chr(64 + col)].auto_size = True
    
    # 创建响应
    response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response['Content-Disposition'] = f'attachment; filename={filename}.xlsx'
    
    # 保存工作簿到响应
    wb.save(response)
    
    return response


def export_queryset_to_csv(queryset, field_mapping, filename):
    """
    导出查询集到CSV文件
    :param queryset: 要导出的查询集
    :param field_mapping: 字段映射，格式为 {'db_field': ('列标题', '格式化函数')}
    :param filename: 文件名
    :return: HttpResponse
    """
    # 创建响应
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename={filename}.csv'
    
    # 创建CSV写入器
    writer = csv.writer(response)
    
    # 写入表头
    headers = [title for _, (title, _) in field_mapping.items()]
    writer.writerow(headers)
    
    # 写入数据
    for obj in queryset:
        row_data = []
        for field, (_, format_func) in field_mapping.items():
            value = get_field_value(obj, field, format_func)
            row_data.append(value)
        writer.writerow(row_data)
    
    return response


def export_queryset(queryset, field_mapping, filename, format='xlsx'):
    """
    导出查询集到文件
    :param queryset: 要导出的查询集
    :param field_mapping: 字段映射，格式为 {'db_field': ('列标题', '格式化函数')}
    :param filename: 文件名
    :param format: 导出格式，'xlsx' 或 'csv'
    :return: HttpResponse
    """
    if format == 'csv':
        return export_queryset_to_csv(queryset, field_mapping, filename)
    else:
        return export_queryset_to_excel(queryset, field_mapping, filename)
