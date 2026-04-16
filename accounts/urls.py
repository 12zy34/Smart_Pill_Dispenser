from django.urls import path
from django.views.generic import RedirectView
from .views import register_view, login_view, logout_view, forgot_password_view, profile_view, user_list_view, user_toggle_view

urlpatterns = [
    path('', RedirectView.as_view(url='/login/', permanent=False), name='home'),
    path('register/', register_view, name='register'),
    path('login/', login_view, name='login'),
    path('logout/', logout_view, name='logout'),
    path('forgot/', forgot_password_view, name='forgot_password'),
    path('profile/', profile_view, name='profile'),
    path('user/list/', user_list_view, name='user_list'),
    path('user/toggle/', user_toggle_view, name='user_toggle'),
]
