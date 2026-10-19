import { Component, computed, signal } from '@angular/core';
import { RouterLink}from '@angular/router';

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
  imports: [RouterLink],
  templateUrl: './faq.html',
  styleUrl: './faq.css',
})
export class FaqComponent {
  // Index de la question dépliée. null = tout est replié (état de départ)
  openIndex = signal<number | null>(null);

  // Le contenu de la FAQ : un simple tableau, aucun appel serveur
  readonly items: FaqItem[] = [
    {
      question: 'Comment créer un projet ?',
      answer: 'Depuis la liste des projets, cliquez sur le bouton de création, donnez un nom au projet puis choisissez les membres que vous souhaitez faire collaborer.',
    },
    {
      question: 'Comment modifer un projet ?',
      answer: 'Depuis la liste des projets, cliquez sur le lien détails, et modifier dans la fenêtre flottante.',
    },
    {
      question: 'Puis-je supprimer un projet ?',
      answer: `Pour supprimer un projet, il necessaire que vous soyez manager, et qu'aucun autre membre ne participe à ce projet.
      Si tel est le cas, il sera necessaire de désactiver les membres : lien détails puis modifer, décochez les membres.
      Ces derniers ne pourront plus voir votre projet.
      Attention: si le membre à des tâches en cours, vous ne pourrez pas l'enlever du projet; ce dernier devra réassigner ses tâches au manager.`,
    },
    {
      question: 'Puis-je enlever un collaborateur d\'un projet ?',
      answer: `Tant que le collaborateur a des tâches propres ou assignées non terminées, vous ne pouvez pas l'enlever du projet.
      Il sera necessaire soit qu'il termine ses tâches ou qu'il réassigne aux autre membrtes du projet afin d'être liberé. `
    },
    {
      question: 'Quelle est la différence entre manager et contributeur ?',
      answer: `Le manager gère le projet et ses membres. Le contributeur travaille sur les tâches qui lui sont assignées ou celles qu'il crée.`
    },
    {
      question: 'Comment inviter un collaborateur dans mon organisation ?',
      answer: `Depuis la page de votre organisation, envoiez une invitation par e-mail. La personne recevra un lien pour créer son compte. Si la personne invitée à dejà un compte, elle sera invité à se connecter et a accepter d'intégrer l'organisation`,
    },
    {
      question: 'Comment révoquer un collaborateur dans mon organisation ?',
      answer: `Depuis la page de votre organisation, sélectionner gérer les membres de votre organisation, puis révoquez.
      Cette action n'est disponible que pour les administrateurs.
      La révocation n'est pas possible si la personne est l'unique manager d'un projet.
      Elle devra soit supprimer son projet, soit ajouter ou rétrocéder son projet à un autre manager.
      ATTENTION: Toute révocation supprime le collaborateur de l'organisation, les projets auxquels il est lié et ses tâches propres ou assignées.
      Cela ne supprime pas le compte de cet utilisateur.`,
    },
    {
      question: 'Comment supprimer mon compte ?',
      answer: `Depuis la page profil, cliquez sur le lien supprimer mon compte.
      La suppression n'est possible que si vous êtes seul et administrateur dans l'oganisation ET seul et manager dans des projets.
      Toute suppression du compte entraine la suppression de l'organisation et projets et tâches. `,
    },

  ];

  // Texte tapé dans le champ de recherche (vide au départ)
  search = signal('');

  // Liste affichée : se recalcule automatiquement quand "search" change
  filteredItems = computed(() => {
    const term = normalize(this.search().trim());

    // Champ vide : on affiche toutes les questions
    if (!term) return this.items;

    // Sinon on garde celles dont la question ou la réponse contient le texte tapé
    return this.items.filter(item =>
      normalize(item.question).includes(term) ||
      normalize(item.answer).includes(term)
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
