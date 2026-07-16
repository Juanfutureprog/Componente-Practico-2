# Índice de contactos — Agenda de empleados

Aplicación Django para gestionar la agenda de contactos de una empresa:
registrar, buscar en tiempo real, editar y eliminar contactos.

## Requisitos

- Python 3.10 o superior
- pip

## Instalación

```bash
# 1. Crear y activar un entorno virtual (recomendado)
python -m venv venv
source venv/bin/activate        # En Windows: venv\Scripts\activate

# 2. Instalar dependencias
pip install -r requirements.txt

# 3. Aplicar migraciones (crea la base de datos SQLite)
python manage.py migrate

# 4. (Opcional) crear un superusuario para usar /admin/
python manage.py createsuperuser

# 5. Ejecutar el servidor de desarrollo
python manage.py runserver
```

Luego abre **http://127.0.0.1:8000/** en el navegador.

> Nota: este proyecto fue generado en un entorno sin acceso a internet, por
> lo que la migración inicial (`contactos/migrations/0001_initial.py`) se
> escribió a mano en lugar de generarse con `makemigrations`. Si modificas el
> modelo `Contacto`, ejecuta `python manage.py makemigrations` normalmente
> para generar las migraciones siguientes.

## Estructura del proyecto

```
agenda_contactos/
├── manage.py
├── requirements.txt
├── agenda_contactos/         # Configuración del proyecto (settings, urls)
└── contactos/                 # App de la agenda
    ├── models.py               # Modelo Contacto (nombre, correo, teléfono)
    ├── forms.py                 # Validaciones de negocio (ModelForm)
    ├── views.py                 # Vista de página + API JSON (CRUD y búsqueda)
    ├── urls.py
    ├── admin.py                 # Registro en el panel de administración
    ├── migrations/
    ├── templates/contactos/index.html
    └── static/contactos/
        ├── css/style.css
        └── js/app.js             # Lógica del frontend (fetch, sin recargar la página)
```

## Cómo funciona

- **Registrar:** el formulario superior envía los datos por `fetch` (JSON)
  al endpoint `POST /api/contactos/`. Si hay errores (campo vacío, correo
  inválido, teléfono con letras), el backend los devuelve y se muestran
  junto a cada campo.
- **Listar:** `GET /api/contactos/` devuelve todos los contactos como una
  lista de objetos `{id, nombre, correo, telefono}`.
- **Buscar en tiempo real:** cada vez que el usuario escribe en la caja de
  búsqueda, el JS llama a `GET /api/contactos/?q=texto` y vuelve a pintar la
  lista, sin botón de "Buscar" ni recarga de página. La búsqueda filtra por
  nombre (contiene, sin distinguir mayúsculas/minúsculas).
- **Editar:** el botón "Editar" carga los datos del contacto en el mismo
  formulario, cambia el botón a "Actualizar" y al guardar hace
  `PUT /api/contactos/<id>/`, modificando solo ese registro.
- **Eliminar:** el botón "Eliminar" abre un modal de confirmación; al
  confirmar, hace `DELETE /api/contactos/<id>/` y el contacto desaparece de
  inmediato de la lista.
- **Validaciones:** se aplican tanto en el navegador (mensajes inmediatos,
  amigables) como en el servidor (`contactos/forms.py`), para que ningún
  dato inválido llegue a guardarse aunque se desactive JavaScript o se
  llame a la API directamente.

## Panel de administración

Como extra, los contactos también se pueden gestionar desde
`/admin/` (requiere haber creado un superusuario).
