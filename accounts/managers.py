from django.contrib.auth.models import BaseUserManager
from django.core.exceptions import ValidationError

class UserManager(BaseUserManager):
    def create_user(self, phone=None, username=None, password=None, role='family', **extra_fields):
        if role == 'family':
            if not phone:
                raise ValidationError('Phone is required for family role')
            username = ''
        elif role == 'admin':
            if not username:
                raise ValidationError('Username is required for admin role')
            phone = ''
        else:
            raise ValidationError('Invalid role')
        
        user = self.model(
            phone=phone,
            username=username,
            role=role,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, username, password, **extra_fields):
        extra_fields.setdefault('role', 'admin')
        extra_fields.setdefault('status', 'ENABLED')
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        
        if extra_fields.get('role') != 'admin':
            raise ValidationError('Superuser must have role=admin')
        
        return self.create_user(
            username=username,
            password=password,
            **extra_fields
        )
