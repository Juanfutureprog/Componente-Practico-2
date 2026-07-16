from django.urls import path

from . import views

app_name = 'contactos'

urlpatterns = [
    path('', views.index, name='index'),
    path('api/contactos/', views.lista_contactos, name='lista_contactos'),
    path('api/contactos/<int:contacto_id>/', views.detalle_contacto, name='detalle_contacto'),
]
