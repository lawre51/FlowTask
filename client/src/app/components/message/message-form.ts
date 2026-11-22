/*
Notes:
content = 1 élément ↔ 1 control (binding automatique possible).
receivers = N éléments affichés ↔ M éléments sélectionnés, deux listes distinctes (binding automatique impossible,
pont manuel nécessaire). C'est le rôle de toggleReceiver()
*/

import { Component, inject, signal, OnInit, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { MessageService, ReplyPrefill } from '../../services/message.service';
import { NotificationService } from '../../services/NotificationService';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-message-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, BlocHeaderMainComponent, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('messageForm')],
  templateUrl: './message-form.html',
  styleUrl: './message-form.css'
})
export class MessageForm implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private projectService = inject(ProjectService);
  private messageService = inject(MessageService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private notificationService = inject(NotificationService);
  private transloco = inject(TranslocoService);

  submitted = signal(false);
  myId = this.authService.currentUser()?._id;

  // Mode réponse : renseigné si on arrive depuis "Répondre" dans messages-list
  parentMessageId: string | null = null;
  private pendingReceiverIds: string[] | null = null;

  // Mes projets (select, création uniquement)
  myProjects = this.projectService.myProjects;
  // Membres du projet sélectionné (cases à cocher, création uniquement)
  candidateMembers = this.projectService.projectMembers;//projectMembers est défini grâce à getProjectById(projectId)

  // Validateur : au moins un destinataire coché
  atLeastOneReceiver = (control: AbstractControl) => {
    const array = control as FormArray;
    return array.length > 0 ? null : { noReceiver: true };
  };

  messageForm: FormGroup = this.fb.group({
    project: ['', Validators.required],
    content: ['', [Validators.required, Validators.maxLength(5000)]],
    receivers: this.fb.array([], this.atLeastOneReceiver)
  });

  constructor() {
    this.projectService.getMyProjects();//Déclenche la recherche de projet et permet d'avoir myProjects()

    effect(() => {
      const err = this.projectService.projectMembersError() as any;
      if (err) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('messageForm.messages.loadMembersError')
        );
      }
    });


    // Pré-coche les destinataires suggérés (mode réponse) dès que la liste des
    // membres du projet est disponible. Ne s'exécute qu'une fois : pendingReceiverIds
    // est vidé juste après, pour ne pas re-cocher si l'utilisateur décoche ensuite.
    effect(() => {
      const members = this.candidateMembers();
      if (members && this.pendingReceiverIds) {
        const idsToCheck = this.pendingReceiverIds;
        this.pendingReceiverIds = null;
        idsToCheck
          .filter(id => members.some(m => m.userId._id === id))
          .forEach(id => this.toggleReceiver(id));
      }
    });
  }



  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    this.projectService.resetActiveProject();
    this.messageForm.reset();

    this.messageForm.get('project')?.valueChanges.subscribe((projectId) => {
      this.receivers.clear();
      if (projectId) {
        this.projectService.getProjectById(projectId);//Définit candidateMembers
      }
    });


    const reply: ReplyPrefill | null = this.messageService.consumeReplyPrefill();
    if (reply) {
      this.parentMessageId = reply.parentMessageId;
      this.pendingReceiverIds = reply.suggestedReceiverIds;
      // setValue déclenche le subscribe ci-dessus : charge les membres du bon projet.
      this.messageForm.get('project')?.setValue(reply.projectId);
      // Une réponse reste dans le projet du fil d'origine : projet non modifiable.
      this.messageForm.get('project')?.disable();
    }
  }

  get receivers(): FormArray {
    return this.messageForm.get('receivers') as FormArray;
  }

  isSelected(userId: string): boolean {
    return this.receivers.controls.some(c => c.value === userId);
  }

  toggleReceiver(userId: string): void {
    const index = this.receivers.controls.findIndex(c => c.value === userId);
    if (index === -1) {
      this.receivers.push(this.fb.control(userId));
    } else {
      this.receivers.removeAt(index);
    }
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    if (this.messageForm.invalid) return;

    const { project, content, receivers } = this.messageForm.getRawValue();

    try {
      await this.messageService.createMessage(project, {
        content,
        receivers,
        ...(this.parentMessageId ? { parentMessage: this.parentMessageId } : {})
      });
      this.notificationService.success(this.transloco.translate('messageForm.messages.sent'));
      // Une réponse ramène vers la liste des messages reçus (contexte de départ) ;
      // un nouveau message garde le comportement existant.
      this.router.navigate([''])
    } catch (err: any) {
       const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
       const key = err?.error?.message ?? validatorError?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('messageForm.messages.genericError')
      );
    }
  }

  goBack(): void {
    this.location.back();
  }
}
