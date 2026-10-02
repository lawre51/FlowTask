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

// AJOUT : règle de complexité du mot de passe (même définition que côté serveur).
// La longueur minimale (8) reste gérée par Validators.minLength(8), on ne la contrôle pas ici.
export function passwordComplexityValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    // Champ vide : c'est Validators.required qui s'en occupe
    // (et en mode edit, le champ password n'a pas de validateurs, il ne doit pas bloquer).
    if (!value || typeof value !== 'string') return null;

    // Flag "u" : "é" compte comme une lettre, pas comme un caractère spécial
    /*
    / ... / : une expression régulière, un motif à chercher dans un texte.
    \p{Ll} : « une lettre minuscule » (Lowercase Letter), dans n'importe quelle langue, donc a mais aussi é ou ñ.
    u : option qui active la syntaxe \p{...}. Sans elle, ça ne marche pas.
    .test(value) : renvoie true si le motif est trouvé dans le texte, false sinon.
    ! : inverse le résultat.
    */
    const errors = {
      missingLowercase: !/\p{Ll}/u.test(value),
      missingUppercase: !/\p{Lu}/u.test(value),
      missingDigit: !/\p{N}/u.test(value),
      // Caractère spécial = ni lettre, ni chiffre, ni espace
      missingSpecial: !/[^\p{L}\p{N}\s]/u.test(value)
    };

    // On renvoie l'objet détaillé uniquement s'il manque au moins un élément,
    // ce qui permet au template d'afficher le message précis.
    //Object.values(errors) en extrait les valeurs : [false, true, false, true].
    //.some(Boolean) demande « y a-t-il au moins un true dans la liste ? ».
    return Object.values(errors).some(Boolean) ? { passwordComplexity: errors } : null;
  };
}
