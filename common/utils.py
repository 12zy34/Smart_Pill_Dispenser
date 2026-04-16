from django.http import HttpRequest, HttpResponse
from .models import OperationLog
from openpyxl import Workbook
from openpyxl.styles import Font
from io import BytesIO


def get_client_ip(request: HttpRequest) -> str:
    """
    从请求中获取客户端IP地址
    优先从X-Forwarded-For获取，其次从REMOTE_ADDR获取
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR', '')
    return ip


def log_operation(user, operation_type: str, content: str, result: str, request: HttpRequest = None):
    """
    记录操作日志
    
    Args:
        user: 用户对象
        operation_type: 操作类型
        content: 操作内容
        result: 操作结果（SUCCESS/FAIL）
        request: 请求对象，用于获取IP地址
    """
    ip_address = get_client_ip(request) if request else None
    OperationLog.objects.create(
        user=user,
        operation_type=operation_type,
        operation_content=content,
        operation_result=result,
        ip_address=ip_address
    )


def export_to_excel(queryset, fields, headers, filename):
    """
    导出数据到Excel文件
    
    Args:
        queryset: 查询集
        fields: 字段列表
        headers: 表头列表
        filename: 文件名
    
    Returns:
        HttpResponse: Excel文件响应
    """
    # 创建工作簿
    wb = Workbook()
    ws = wb.active
    
    # 写入表头，设置加粗
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = Font(bold=True)
    
    # 写入数据
    for row, obj in enumerate(queryset, 2):
        for col, field in enumerate(fields, 1):
            # 处理外键字段
            if '__' in field:
                parts = field.split('__')
                value = obj
                for part in parts:
                    if value:
                        value = getattr(value, part, '')
                ws.cell(row=row, column=col, value=value or '')
            else:
                value = getattr(obj, field, '')
                ws.cell(row=row, column=col, value=value or '')
    
    # 自动调整列宽
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            try:
                if len(str(cell.value)) > max_length:
                    max_length = len(str(cell.value))
            except:
                pass
        adjusted_width = min(max_length + 2, 50)
        ws.column_dimensions[column_letter].width = adjusted_width
    
    # 保存到内存
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    # 创建响应
    response = HttpResponse(
        buffer.getvalue(),
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response['Content-Disposition'] = f'attachment; filename={filename}.xlsx'
    
    return response
