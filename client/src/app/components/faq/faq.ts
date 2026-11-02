import { Component, computed, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';

// Forme d'une entrée de la FAQ : une question et sa réponse
interface FaqItem {
  question: string;
  answer: string;
}

/* Met le texte en minuscules et retire les accents,
   pour que "tache" trouve aussi "tâche" */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')                // sépare la lettre de son accent : "â" devient "a" + "^"
    .replace(/[\u0300-\u036f]/g, ''); // supprime les accents isolés
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('faq')],
  templateUrl: './faq.html',
  styleUrl: './faq.css',
})
export class FaqComponent {
  // Index de la question dépliée. null = tout est replié (état de départ)
  openIndex = signal<number | null>(null);

  // Le contenu de la FAQ : un simple tableau, aucun appel serveur
  readonly items: FaqItem[] = [
    {
      question: 'faq.items.createProject.question',
      answer: 'faq.items.createProject.answer'
    },
    {
      question: 'faq.items.editProject.question',
      answer: 'faq.items.editProject.answer'
    },
    {
      question: 'faq.items.deleteProject.question',
      answer: 'faq.items.deleteProject.answer'
    },
    {
      question: 'faq.items.removeCollaborator.question',
      answer: 'faq.items.removeCollaborator.answer'
    },
    {
      question: 'faq.items.roles.question',
      answer: 'faq.items.roles.answer'
    },
    {
      question: 'faq.items.inviteMember.question',
      answer: 'faq.items.inviteMember.answer'
    },
    {
      question: 'faq.items.revokeMember.question',
      answer: 'faq.items.revokeMember.answer'
    },
    {
      question: 'faq.items.deleteAccount.question',
      answer: 'faq.items.deleteAccount.answer'
    },

  ];

  // Texte tapé dans le champ de recherche (vide au départ)
  search = signal('');

  private transloco = inject(TranslocoService);
  // Langue active en signal : le filtre se recalcule quand on change de langue
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  // Liste affichée : se recalcule automatiquement quand "search" change
  filteredItems = computed(() => {
    this.lang(); // dépendance : relance le calcul au changement de langue
    const term = normalize(this.search().trim());
    if (!term) return this.items;
    // On traduit chaque clé avant de comparer avec le texte tapé
    return this.items.filter(item =>
      normalize(this.transloco.translate(item.question)).includes(term) ||
      normalize(this.transloco.translate(item.answer)).includes(term)
    );
  });

  // Appelé à chaque lettre tapée dans le champ de recherche
  onSearch(value: string): void {
    this.search.set(value);
    // On referme tout : l'ordre des questions a changé, l'ancien index ne correspond plus
    this.openIndex.set(null);
  }

  // Appelé au clic sur une question
  toggle(index: number): void {
    // Si on clique sur la question déjà ouverte, on la referme (null).
    // Sinon on ouvre celle-ci, ce qui referme automatiquement l'autre.
    this.openIndex.update(current => (current === index ? null : index));
  }


}
