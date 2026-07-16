from django.core.validators import RegexValidator
from django.db import models

# Permite dígitos y separadores comunes de teléfono (espacios, +, -, paréntesis)
# pero nunca letras.
validador_telefono = RegexValidator(
    regex=r'^[0-9+\-\s()]+$',
    message='El teléfono solo puede contener números y los símbolos + - ( ).',
)


class Contacto(models.Model):
    """Representa un contacto de la agenda de la empresa."""

    nombre = models.CharField(
        max_length=150,
        verbose_name='Nombre completo',
    )
    correo = models.EmailField(
        max_length=254,
        verbose_name='Correo electrónico',
    )
    telefono = models.CharField(
        max_length=20,
        verbose_name='Número telefónico',
        validators=[validador_telefono],
    )
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['nombre']

    def __str__(self):
        return self.nombre

    def to_dict(self):
        """Serializa el contacto a un diccionario, tal como pide el enunciado."""
        return {
            'id': self.id,
            'nombre': self.nombre,
            'correo': self.correo,
            'telefono': self.telefono,
        }
