from django import forms

from .models import Contacto


class ContactoForm(forms.ModelForm):
    """Formulario que valida los datos de un contacto.

    Las reglas de negocio (campos obligatorios, formato de correo y
    teléfono sin letras) se aplican aquí, de modo que la vista solo se
    encarga de orquestar la petición/respuesta.
    """

    class Meta:
        model = Contacto
        fields = ['nombre', 'correo', 'telefono']

    def clean_nombre(self):
        nombre = self.cleaned_data.get('nombre', '').strip()
        if not nombre:
            raise forms.ValidationError('El nombre es obligatorio.')
        return nombre

    def clean_correo(self):
        correo = self.cleaned_data.get('correo', '').strip()
        if not correo:
            raise forms.ValidationError('El correo electrónico es obligatorio.')
        return correo

    def clean_telefono(self):
        telefono = self.cleaned_data.get('telefono', '').strip()
        
        if not telefono:
            raise forms.ValidationError('El teléfono es obligatorio.')
            
        # Limpiamos los símbolos para aislar y contar solo los números
        telefono_limpio = telefono.replace(' ', '').replace('-', '').replace('+', '').replace('(', '').replace(')', '')
        
        if not telefono_limpio.isdigit():
            raise forms.ValidationError('El teléfono no puede contener letras.')
            
        # Verificamos que la cantidad de dígitos sea exactamente 10
        if len(telefono_limpio) != 10:
            raise forms.ValidationError('El número de celular debe tener exactamente 10 dígitos.')
            
        return telefono

    def errores_amigables(self):
        """Devuelve un diccionario simple {campo: [mensajes]} para el frontend."""
        return {campo: [str(e) for e in errores] for campo, errores in self.errors.items()}
