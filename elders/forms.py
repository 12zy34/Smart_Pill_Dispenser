from django import forms
from django.utils import timezone
import re
from .models import Elder, MedicationPlan, CommonMedication, MedicationRecord


class ElderForm(forms.ModelForm):
    class Meta:
        model = Elder
        fields = ['name', 'gender', 'age', 'remark']
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-input'}),
            'gender': forms.Select(attrs={'class': 'form-input'}),
            'age': forms.NumberInput(attrs={'class': 'form-input'}),
            'remark': forms.TextInput(attrs={'class': 'form-input'}),
        }
    
    def clean_name(self):
        name = self.cleaned_data.get('name')
        if name:
            name = name.strip()
            if len(name) < 2:
                raise forms.ValidationError('姓名至少2个字符')
        return name
    
    def clean_age(self):
        age = self.cleaned_data.get('age')
        if age is not None:
            if age < 1 or age > 120:
                raise forms.ValidationError('年龄必须在1-120岁之间')
        return age


class MedicationPlanForm(forms.ModelForm):
    # 生成服药时间选项（00:00-23:30整点半点）
    MEDICATION_TIME_CHOICES = []
    for hour in range(24):
        MEDICATION_TIME_CHOICES.append((f'{hour:02d}:00', f'{hour:02d}:00'))
        MEDICATION_TIME_CHOICES.append((f'{hour:02d}:30', f'{hour:02d}:30'))
    
    medication_time = forms.ChoiceField(
        choices=MEDICATION_TIME_CHOICES,
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    
    # 药品名下拉选择
    medication_select = forms.ModelChoiceField(
        queryset=CommonMedication.objects.all(),
        required=False,
        empty_label="手动输入",
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    
    class Meta:
        model = MedicationPlan
        fields = ['elderly', 'medication_select', 'medication_name', 'dose', 'medication_time', 'frequency', 'remark', 'effective_date']
        widgets = {
            'elderly': forms.Select(attrs={'class': 'form-input'}),
            'medication_name': forms.TextInput(attrs={'class': 'form-input'}),
            'dose': forms.TextInput(attrs={'class': 'form-input'}),
            'frequency': forms.Select(attrs={'class': 'form-input'}),
            'remark': forms.TextInput(attrs={'class': 'form-input'}),
            'effective_date': forms.DateInput(attrs={'class': 'form-input', 'type': 'date'}),
        }
    
    def __init__(self, *args, **kwargs):
        # 获取family参数
        self.family = kwargs.pop('family', None)
        super().__init__(*args, **kwargs)
    
    def clean_medication_name(self):
        medication_name = self.cleaned_data.get('medication_name')
        if medication_name:
            medication_name = medication_name.strip()
            # 模糊词列表
            fuzzy_words = ['降压', '降糖', '感冒', '止痛', '消炎', '抗生素', '药', '片', '胶囊', '颗粒']
            # 检查是否包含模糊词且长度短于10字符
            if len(medication_name) < 10:
                for word in fuzzy_words:
                    if word in medication_name:
                        raise forms.ValidationError('药物名称不能使用模糊词汇，请使用具体药物名称')
        return medication_name
    
    def clean_dose(self):
        dose = self.cleaned_data.get('dose')
        if dose:
            dose = dose.strip()
            # 正则验证剂量格式
            dose_pattern = r'^\d+(\.\d+)?(片|粒|克|毫克)$'
            if not re.match(dose_pattern, dose):
                raise forms.ValidationError('剂量格式不正确，例如：1片、0.5毫克')
        return dose
    
    def clean_effective_date(self):
        effective_date = self.cleaned_data.get('effective_date')
        if effective_date:
            # 检查是否为过去日期
            today = timezone.now().date()
            if effective_date < today:
                raise forms.ValidationError('生效日期不能为过去日期')
        return effective_date
    
    def clean(self):
        cleaned_data = super().clean()
        elderly = cleaned_data.get('elderly')
        medication_time = cleaned_data.get('medication_time')
        frequency = cleaned_data.get('frequency')
        medication_select = cleaned_data.get('medication_select')
        medication_name = cleaned_data.get('medication_name')
        
        # 处理药品名称：select优先，否则manual
        if medication_select:
            cleaned_data['medication_name'] = medication_select.name
        elif not medication_name:
            raise forms.ValidationError('请选择或输入药品名称')
        
        # 唯一性检查（elderly+time+frequency）
        if elderly and medication_time and frequency:
            # 转换medication_time为TimeField格式
            import datetime
            hour, minute = map(int, medication_time.split(':'))
            medication_time_obj = datetime.time(hour, minute)
            
            # 检查是否已存在相同的计划
            existing_plan = MedicationPlan.objects.filter(
                elderly=elderly,
                medication_time=medication_time_obj,
                frequency=frequency
            )
            
            # 如果是编辑模式，排除当前实例
            if self.instance.pk:
                existing_plan = existing_plan.exclude(pk=self.instance.pk)
            
            if existing_plan.exists():
                raise forms.ValidationError('该老人在指定时间和频率下已存在服药计划')
        
        return cleaned_data


class LimitedPlanForm(forms.ModelForm):
    # 生成服药时间选项（00:00-23:30整点半点）
    MEDICATION_TIME_CHOICES = []
    for hour in range(24):
        MEDICATION_TIME_CHOICES.append((f'{hour:02d}:00', f'{hour:02d}:00'))
        MEDICATION_TIME_CHOICES.append((f'{hour:02d}:30', f'{hour:02d}:30'))
    
    medication_time = forms.ChoiceField(
        choices=MEDICATION_TIME_CHOICES,
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    
    class Meta:
        model = MedicationPlan
        fields = ['medication_name', 'dose', 'medication_time', 'remark', 'effective_date']
        widgets = {
            'medication_name': forms.TextInput(attrs={'class': 'form-input'}),
            'dose': forms.TextInput(attrs={'class': 'form-input'}),
            'medication_time': forms.Select(attrs={'class': 'form-input'}),
            'remark': forms.TextInput(attrs={'class': 'form-input'}),
            'effective_date': forms.DateInput(attrs={'class': 'form-input', 'type': 'date'}),
        }
    
    def __init__(self, *args, **kwargs):
        # 获取family参数
        self.family = kwargs.pop('family', None)
        super().__init__(*args, **kwargs)
    
    def clean_medication_name(self):
        medication_name = self.cleaned_data.get('medication_name')
        if medication_name:
            medication_name = medication_name.strip()
            # 模糊词列表
            fuzzy_words = ['降压', '降糖', '感冒', '止痛', '消炎', '抗生素', '药', '片', '胶囊', '颗粒']
            # 检查是否包含模糊词且长度短于10字符
            if len(medication_name) < 10:
                for word in fuzzy_words:
                    if word in medication_name:
                        raise forms.ValidationError('药物名称不能使用模糊词汇，请使用具体药物名称')
        return medication_name
    
    def clean_dose(self):
        dose = self.cleaned_data.get('dose')
        if dose:
            dose = dose.strip()
            # 正则验证剂量格式
            dose_pattern = r'^\d+(\.\d+)?(片|粒|克|毫克)$'
            if not re.match(dose_pattern, dose):
                raise forms.ValidationError('剂量格式不正确，例如：1片、0.5毫克')
        return dose
    
    def clean_effective_date(self):
        effective_date = self.cleaned_data.get('effective_date')
        if effective_date:
            # 检查是否为过去日期
            today = timezone.now().date()
            if effective_date < today:
                raise forms.ValidationError('生效日期不能为过去日期')
        return effective_date
    
    def clean(self):
        cleaned_data = super().clean()
        medication_time = cleaned_data.get('medication_time')
        
        # 唯一性检查（elderly+time+frequency）- 使用instance中的值
        if medication_time and self.instance:
            # 转换medication_time为TimeField格式
            import datetime
            hour, minute = map(int, medication_time.split(':'))
            medication_time_obj = datetime.time(hour, minute)
            
            # 检查是否已存在相同的计划
            existing_plan = MedicationPlan.objects.filter(
                elderly=self.instance.elderly,
                medication_time=medication_time_obj,
                frequency=self.instance.frequency
            )
            
            # 排除当前实例
            existing_plan = existing_plan.exclude(pk=self.instance.pk)
            
            if existing_plan.exists():
                raise forms.ValidationError('该老人在指定时间和频率下已存在服药计划')
        
        return cleaned_data


class MedicationRecordForm(forms.Form):
    elderly = forms.ModelChoiceField(
        queryset=Elder.objects.none(),
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    plan = forms.ModelChoiceField(
        queryset=MedicationPlan.objects.none(),
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    medication_status = forms.ChoiceField(
        choices=[
            ('TAKEN', '已服'),
            ('MISSED', '漏服'),
            ('MAKEUP', '手动补服'),
        ],
        widget=forms.Select(attrs={'class': 'form-input'})
    )
    actual_time = forms.DateTimeField(
        widget=forms.DateTimeInput(attrs={'class': 'form-input', 'type': 'datetime-local'})
    )
    remark = forms.CharField(
        max_length=50,
        required=False,
        widget=forms.TextInput(attrs={'class': 'form-input'})
    )
    
    def __init__(self, *args, **kwargs):
        # 获取family参数
        self.family = kwargs.pop('family', None)
        super().__init__(*args, **kwargs)
        
        # 限制老人为该家属的老人
        if self.family:
            self.fields['elderly'].queryset = Elder.objects.filter(family=self.family)
        
        # 如果有elderly_id参数，动态过滤计划
        elderly_id = kwargs.get('initial', {}).get('elderly')
        if elderly_id:
            self.fields['plan'].queryset = MedicationPlan.objects.filter(
                elderly=elderly_id,
                status='ENABLED'
            )
    
    def clean(self):
        cleaned_data = super().clean()
        elderly = cleaned_data.get('elderly')
        plan = cleaned_data.get('plan')
        medication_status = cleaned_data.get('medication_status')
        actual_time = cleaned_data.get('actual_time')
        
        # 验证计划必须属于所选老人且状态为已生效
        if plan and elderly:
            if plan.elderly != elderly:
                raise forms.ValidationError('所选计划不属于该老人')
            if plan.status != 'ENABLED':
                raise forms.ValidationError('所选计划状态不是已生效')
        
        # 验证MAKEUP状态时，与计划时间间隔≥1小时
        if medication_status == 'MAKEUP' and plan and actual_time:
            import datetime
            # 获取计划时间
            plan_time = plan.medication_time
            # 构建当天的计划时间
            plan_datetime = datetime.datetime.combine(actual_time.date(), plan_time)
            # 计算时间差
            time_diff = abs(actual_time - plan_datetime)
            if time_diff < datetime.timedelta(hours=1):
                raise forms.ValidationError('手动补服状态与计划时间间隔必须≥1小时')
        
        return cleaned_data
    
    def clean_actual_time(self):
        actual_time = self.cleaned_data.get('actual_time')
        plan = self.cleaned_data.get('plan')
        
        if actual_time and plan:
            from .utils import validate_actual_time
            is_valid, error_msg = validate_actual_time(plan, actual_time)
            if not is_valid:
                raise forms.ValidationError(error_msg)
        
        return actual_time


class LimitedRecordForm(forms.Form):
    """
    限制修改的记录表单（仅可修改备注）
    """
    remark = forms.CharField(
        max_length=50,
        required=False,
        widget=forms.TextInput(attrs={'class': 'form-input'})
    )
