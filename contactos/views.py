import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.views.decorators.http import require_http_methods

from .forms import ContactoForm
from .models import Contacto


def index(request):
    """Renderiza la página única de la agenda (SPA sencilla con JS)."""
    return render(request, 'contactos/index.html')


def _cuerpo_json(request):
    """Extrae un diccionario desde el body JSON de la petición."""
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode('utf-8'))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return {}


@require_http_methods(['GET', 'POST'])
def lista_contactos(request):
    """GET: lista/busca contactos por nombre (?q=). POST: crea un contacto."""
    if request.method == 'GET':
        termino = request.GET.get('q', '').strip()
        contactos = Contacto.objects.all()
        if termino:
            contactos = contactos.filter(nombre__icontains=termino)
        datos = [c.to_dict() for c in contactos]
        return JsonResponse({'ok': True, 'contactos': datos})

    # POST -> crear contacto nuevo
    datos = _cuerpo_json(request)
    form = ContactoForm(datos)
    if form.is_valid():
        contacto = form.save()
        return JsonResponse({'ok': True, 'contacto': contacto.to_dict()}, status=201)
    return JsonResponse({'ok': False, 'errores': form.errores_amigables()}, status=400)


@require_http_methods(['PUT', 'DELETE'])
def detalle_contacto(request, contacto_id):
    """PUT: actualiza un contacto existente. DELETE: lo elimina."""
    contacto = get_object_or_404(Contacto, pk=contacto_id)

    if request.method == 'DELETE':
        contacto.delete()
        return JsonResponse({'ok': True})

    # PUT -> actualizar
    datos = _cuerpo_json(request)
    form = ContactoForm(datos, instance=contacto)
    if form.is_valid():
        contacto = form.save()
        return JsonResponse({'ok': True, 'contacto': contacto.to_dict()})
    return JsonResponse({'ok': False, 'errores': form.errores_amigables()}, status=400)
