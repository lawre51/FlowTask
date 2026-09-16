/*
Notes:
content = 1 élément ↔ 1 control (binding automatique possible).
receivers = N éléments affichés ↔ M éléments sélectionnés, deux listes distinctes (binding automatique impossible,
pont manuel nécessaire). C'est le rôle de toggleReceiver()
*/

import { Component, inject, signal, OnInit, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { MessageService } from '../../services/message.service';
import { NotificationService } from '../../services/NotificationService';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';


@Component({
  selector: 'app-message-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, BlocHeaderMainComponent],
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

  submitted = signal(false);
  //messageId = signal<string | null>(null);
  myId = this.authService.currentUser()?._id;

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
    this.projectService.getMyProjects();//Permet d'avoir myProjects()

    effect(() => {
      const err = this.projectService.projectMembersError() as any;
      if (err) {
        const message = err.error?.message || err.message || "Impossible de récupérer les membres du projet.";
        this.notificationService.error(message);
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
      await this.messageService.createMessage(project, { content, receivers });
      this.notificationService.success('Message envoyé avec succès !');
      this.router.navigate(['/messages/mine']);
    } catch (err: any) {
      this.notificationService.error(err.error?.message ?? "Une erreur est survenue, l'action n'a pas été réalisée!");
    }
  }

  goBack(): void {
    this.location.back();
  }
}
