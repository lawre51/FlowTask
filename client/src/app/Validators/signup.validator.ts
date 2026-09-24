import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function allowedImageTypeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const file = control.value;
    if (!file) return null;

    // Si c'est un fichier sélectionné via un input file
    if (file instanceof File) {
      const isValid = ['image/jpeg', 'image/png'].includes(file.type);
      return isValid ? null : { invalidImageType: true };
    }

    // Si c'est une chaîne (ex: chemin/URL déjà existant)
    if (typeof file === 'string') {
      const isValid = /\.(jpe?g|png)$/i.test(file);
      return isValid ? null : { invalidImageType: true };
    }

    return null;
  };
}
