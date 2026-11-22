/*
Notes:
Le validateur personnalisé du formArray assigned renvoie une erreur invalide si'il ne reste aucun manager.
Les appels removeMembers, changeMemberRole ne sont pas executé car form invalide.
Cas de 2 manager: Je change mon role manager en contributeur, les appels sont fait car il reste encore un manager,
et si  dans une autre session, un autre manager, se retire egalement, l'appel sera également fait pour la même raison,
mais le server bloquera l'action et retourne un message erreur différent du message d'erreur propre au formulaire.
*/
import { Component, inject, signal, OnInit, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { OrganizationService } from '../../../services/organization.service';
import { ProjectService } from '../../../services/project.service';
import { NotificationService } from '../../../services/NotificationService';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslocoPipe],
  providers: [provideTranslocoScope('projectForm')],
  templateUrl: './project-form.component.html',
  styleUrl: './project-form.component.css'
})
export class ProjectFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private organizationService = inject(OrganizationService);
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private notificationService = inject(NotificationService);
  private transloco = inject(TranslocoService);

  submitted = signal(false);
  projectId = signal<string | null>(null);
  isEditMode = false;

  // Mon propre id, exposé pour que le HTML distingue "moi" des autres membres
  myId = this.authService.currentUser()?._id;

  // Organisations de l'utilisateur connecté (pour le select)
  organizations = this.organizationService.myOrganizations;//Pour le template

  // Tous les membres de l'organisation sélectionnée, MOI INCLUS
  candidateMembers = this.organizationService.orgMembers;

  // Validateur : au moins un manager dans la liste (moi inclus)
  atLeastOneManager = (control: AbstractControl) => {
    const array = control as FormArray;
    const hasManager = array.controls.some(c => c.get('role')?.value === 'manager');
    return hasManager ? null : { noManager: true };
  }

  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    orgId: ['', Validators.required],
    notes: ['', [Validators.required, Validators.maxLength(500)]],
    assigned: this.fb.array([], this.atLeastOneManager)
  });

  // Snapshot des membres au chargement (mode édition), pour calculer le diff à la soumission.
  // "memberId" ici = l'_id du ProjectMember, jamais celui du User.
  private originalMembers = signal<{ memberId: string; userId: string; role: string }[]>([]);
  private creatorMembershipId: string | null = null; // renvoyé par createProject, pour changer mon propre rôle après coup

  // Retrouve la clé de traduction d'une erreur envoyée par le serveur
  private errorKey(err: any): string | undefined {
    const fields = err?.error?.errors;
    // 1) erreur d'un controller : la clé est dans err.error.message
    // 2) sinon erreur du validator : on prend le message de la première fiche
    //    fields ? A : B       = si fields existe, A, sinon B
    //    Object.values(fields) = la liste des fiches, sans les noms de champs
    //    [0]                   = la première fiche de la liste (une seule erreur affichée)
    return err?.error?.message ?? (fields ? (Object.values(fields)[0] as any)?.message : undefined);
  }

  constructor() {
    this.organizationService.getMyOrganizations();// Déclenche myOrganization()

    //Si le controller renvoie une erreur dans la recherche de projet
    effect(() => {
      const err = this.projectService.currentProjectError() as any;
      if (err) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('projectForm.messages.projectNotFound')
        );
      }
    });

    // Quand le projet à éditer arrive, on préremplit le formulaire
    effect(() => {
      const project = this.projectService.currentProject();
      const orgs = this.organizationService.myOrganizations(); // On écoute le signal des organisations
      if (!project || !this.isEditMode) return;

      this.projectForm.patchValue({
        name: project.name,
        orgId: project.orgId,
        notes: project.notes
      });


      this.projectForm.get('orgId')?.disable({ emitEvent: false }); // orgId immuable en édition

      //renvoie orgMember()->candidateMembers(): tous les membres de l'organization
      this.organizationService.getOrgMembers(project.orgId._id);
    });

    // Quand les membres du projet arrivent, on préremplit le FormArray (moi inclus)
    effect(() => {
      const members = this.projectService.projectMembers();
      if (!members || !this.isEditMode) return;

      const snapshot = members.map(m => ({
        memberId: m._id,
        userId: m.userId._id,
        role: m.role
      }));

      this.originalMembers.set(snapshot);

      this.assigned.clear();
      snapshot.forEach(m => {
        this.assigned.push(this.fb.group({
          userId: [m.userId, Validators.required],
          role: [m.role, Validators.required]
        }));
      });
    });

    //Si une erreur est détectée lors de la recherche des membres
    effect(() => {
      const err = this.projectService.currentProjectError() as any
      if (err) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('projectForm.messages.loadProjectsError')
        );
      }
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.isEditMode = true;
      this.projectId.set(id);
      // En mode édition, si un membre a été révoqué, on met à jour activeOrgId() et activeProjectId() via les resets.
      // Ce qui a pour effet d'obtenir une liste de membre actualisée.
      this.projectService.resetActiveProject();
      this.organizationService.resetActiveOrg();
      //Avec projectService.getProjectById(id) le signal projectMembers() donne les membres du projet en cours.
      //L'effect ecoute ce signal pour remplir les champs du formArray.
      this.projectService.getProjectById(id);
    } else {
      // Lors de la création, on reset le signal activeProjectId, les membres de l'organisation et le formulaire.
      this.projectService.resetActiveProject();//=>this.activeProjectId.set(null);
      this.organizationService.resetActiveOrg();//=>this.activeOrgId.set(null);=>renvoie Org[]
      this.projectForm.reset();

      this.projectForm.get('orgId')?.valueChanges.subscribe((orgId) => {
        this.assigned.clear();
        if (orgId && this.myId) {
          // Moi, précoché, manager par défaut (comme le fera automatiquement le backend)
          this.assigned.push(this.fb.group({
            userId: [this.myId, Validators.required],
            role: ['manager', Validators.required]
          }));
          this.organizationService.getOrgMembers(orgId);
        }
      });
    }
  }

  get assigned(): FormArray {
    return this.projectForm.get('assigned') as FormArray;
  }

  isMe(userId: string): boolean {
    return userId === this.myId;
  }

  isAssigned(userId: string): boolean {
    return this.assigned.controls.some(c => c.get('userId')?.value === userId);
  }

  // Non utilisable sur soi-même : on ne peut jamais se décocher, seulement changer son rôle
  toggleUser(userId: string): void {
    if (this.isMe(userId)) return;
    const index = this.assigned.controls.findIndex(c => c.get('userId')?.value === userId);
    if (index === -1) {
      this.assigned.push(this.fb.group({
        userId: [userId, Validators.required],
        role: ['contributeur', Validators.required]
      }));
    } else {
      this.assigned.removeAt(index);
    }
  }

  getRole(userId: string): string {
    const control = this.assigned.controls.find(c => c.get('userId')?.value === userId);
    return control?.get('role')?.value ?? 'contributeur';
  }

  setRole(userId: string, role: string): void {
    const control = this.assigned.controls.find(c => c.get('userId')?.value === userId);
    control?.get('role')?.setValue(role);
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    //Force le champ notes à être touché pour déclencher l'affichage du message d'erreur si nécessaire.
    this.projectForm.get('notes')?.markAsTouched();
    if (this.projectForm.invalid) return;

    const id = this.projectId();
    const { name, notes, orgId, assigned } = this.projectForm.getRawValue();
    const current: { userId: string; role: string }[] = assigned;
    const myEntry = current.find(m => m.userId === this.myId);
    const others = current.filter(m => m.userId !== this.myId);

    try {
      if (id) {
        // ─── ÉDITION ─────────────────────────────────────────────
        const blockedChanges: string[] = [];//Pour stocker les messages d'erreur.

        try {
          await this.projectService.updateProject(id, { name, notes });
        } catch (err: any) {
          const key = this.errorKey(err);
          blockedChanges.push(
            key
              // le serveur a envoyé une clé : on la traduit
              ? this.notificationService.translateError(err.error.message)
              // sinon, texte par défaut déjà traduit
              : this.transloco.translate('projectForm.messages.updateNameNotesFailed')
          );
        }

        const original = this.originalMembers();
        const originalOthers = original.filter(o => o.userId !== this.myId);
        const originalMe = original.find(o => o.userId === this.myId);

        // 1. Les AUTRES membres d'abord (jamais moi) : promotions/ajouts avant retraits,
        //    pour ne jamais faire passer le compteur de managers à 0 transitoirement.
        for (const m of others) {
          const before = originalOthers.find(o => o.userId === m.userId);
          try {
            if (!before) {
              await this.projectService.addMember(id, m.userId, m.role as 'manager' | 'contributeur');
            } else if (before.role !== m.role) {
              await this.projectService.changeMemberRole(id, before.memberId, m.role as 'manager' | 'contributeur');
            }
          } catch (err: any) {
            const key = this.errorKey(err); //appelle fonction
            blockedChanges.push(
              key
                // le serveur a envoyé une clé : on la traduit
                ? this.notificationService.translateError(key)
                // sinon, texte par défaut déjà traduit
                : this.transloco.translate('projectForm.messages.addOrRoleRefused')
            );
          }
        }
        // Retraits : chaque membre est une décision indépendante. Un retrait refusé (ex: tâche non terminée)
        // ne doit pas annuler les retraits suivants ni mon propre changement de rôle plus bas.
        for (const o of originalOthers) {
          const stillThere = others.find(m => m.userId === o.userId);
          if (!stillThere) {
            try {
              await this.projectService.removeMember(id, o.memberId);
            } catch (err: any) {
              blockedChanges.push(
                err.error?.message
                  // le serveur a envoyé une clé : on la traduit
                  ? this.notificationService.translateError(err.error.message)
                  // sinon, texte par défaut déjà traduit
                  : this.transloco.translate('projectForm.messages.removeRefused')
              );
            }
          }
        }

        // 2. MOI en dernier : si d'autres managers ont été promus juste avant,
        //    je peux maintenant céder mon rôle sans jamais laisser le projet sans manager.
        if (myEntry && originalMe && originalMe.role !== myEntry.role) {
          //id= id du projet, memberId=id de projectMember
          try {
            await this.projectService.changeMemberRole(id, originalMe.memberId, myEntry.role as 'manager' | 'contributeur');
          } catch (err: any) {
            const key = this.errorKey(err);
            // Refus (ex: dernier manager) : rejoint la liste au lieu d'écraser les avertissements déjà collectés ci-dessus.
            blockedChanges.push(
              key
                // le serveur a envoyé une clé : on la traduit
                ? this.notificationService.translateError(key)
                // sinon, texte par défaut déjà traduit
                : this.transloco.translate('projectForm.messages.myRoleRefused')
            );
          }
        }

        // Un seul message récapitulatif : succès générique, ou liste cumulée
        // de tout ce qui a été refusé (projet, ajouts/rôles, retraits, mon rôle).
        if (blockedChanges.length > 0) {
          this.notificationService.error(blockedChanges.join(' '));
        } else {
          this.notificationService.success(this.transloco.translate('projectForm.messages.updated'));
        }

      } else {
        // ─── CRÉATION ────────────────────────────────────────────
        const { project, creatorMembership } = await this.projectService.createProject(name, orgId, notes);
        this.creatorMembershipId = creatorMembership._id;

        // 1. Les autres membres cochés
        for (const m of others) {
          await this.projectService.addMember(project._id, m.userId, m.role as 'manager' | 'contributeur');
        }

        // 2. Moi en dernier, uniquement si j'ai choisi un rôle différent de "manager"
        //    (le backend m'a déjà mis manager d'office à la création)
        if (myEntry && myEntry.role !== 'manager' && this.creatorMembershipId) {
          await this.projectService.changeMemberRole(project._id, this.creatorMembershipId, myEntry.role as 'manager' | 'contributeur');
        }

        this.notificationService.success(this.transloco.translate('projectForm.messages.created'));
      }
      this.router.navigate(['/project_list']);
    } catch (err: any) {
      // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
      const key = this.errorKey(err);
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('projectForm.messages.genericError')
      );
    }
  }

  goBack(): void {
    this.location.back();
  }
}
