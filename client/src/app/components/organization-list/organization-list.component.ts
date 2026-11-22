// src/app/components/organization-list/organization-list.component.ts
import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { OrganizationService } from '../../services/organization.service';
import { NotificationService } from '../../services/NotificationService';
import { Organization } from '../../models/organization.model';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { ProjectService } from '../../services/project.service';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-organization-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('organizationList')],
  templateUrl: './organization-list.component.html',
  styleUrl: './organization-list.component.css',
})
export class OrganizationListComponent {
  public organizationService = inject(OrganizationService);
  private notificationService = inject(NotificationService);
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  organizations = this.organizationService.myOrganizations;
  status = this.organizationService.myOrganizationsStatus;

  // État de la modale
  selectedOrganization = signal<Organization | null>(null);
  isEditing = signal<boolean>(false);

  // État du formulaire de création (affiché/masqué)
  isCreating = signal<boolean>(false);

  createForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  editForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  //Signal qui indique les projets de l'utilisateur connecté.
  myProjects = this.projectService.myProjects;

  constructor() {

    this.projectService.getMyProjects(); // Récupère les projets de l'utilisateur pour le menu de navigation

    effect(() => {
      const err = this.organizationService.myOrganizationsError() as any;
      if (err) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('organizationList.messages.loadError')
        );
      }
    });
  }

  // ─── Création ──────────────────────────────────────────────
  toggleCreateForm(): void {
    this.isCreating.set(!this.isCreating());
    this.createForm.reset();
  }

  async onCreate(): Promise<void> {
    if (this.createForm.invalid) return;
    try {
      await this.organizationService.createOrganization(this.createForm.value.name);
      this.notificationService.success(this.transloco.translate('organizationList.messages.created'));
      this.isCreating.set(false);
      this.createForm.reset();
    } catch (err: any) {
      // 1) erreur d'un controller : err.error.message
      // 2) sinon erreur du validator : err.error.errors.name.message
      const key = err?.error?.message ?? err?.error?.errors?.name?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('organizationList.messages.createError')
      );
    }
  }

  // ─── Modale détail ─────────────────────────────────────────
  viewOrganization(org: Organization): void {
    this.selectedOrganization.set(org);
    this.isEditing.set(false);
  }

  closeModal(): void {
    this.selectedOrganization.set(null);
    this.isEditing.set(false);
    this.organizationService.resetActiveOrg(); // Nettoie le signal
  }

  goToMembers(orgId: string): void {
    this.router.navigate(['/organizations', orgId, 'members']);
  }

  // ─── Édition inline (rename) ──────────────────────────────
  startEdit(): void {
    const org = this.selectedOrganization();
    if (!org) return;
    this.editForm.setValue({ name: org.name });
    this.isEditing.set(true);
  }

  cancelEdit(): void {
    this.closeModal();
  }

  async onRename(): Promise<void> {
    const org = this.selectedOrganization();
    if (!org || this.editForm.invalid) return;

    try {
      const updated = await this.organizationService.renameOrganization(org._id, this.editForm.value.name);
      this.notificationService.success(this.transloco.translate('organizationList.messages.renamed'));
      this.selectedOrganization.set({ ...org, name: updated.name });
      this.closeModal();
      this.isEditing.set(false);
    } catch (err: any) {
      // 1) erreur d'un controller : err.error.message
      // 2) sinon erreur du validator : err.error.errors.name.message
      const key = err?.error?.message ?? err?.error?.errors?.name?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('organizationList.messages.renameError')
      );
    }
  }

  // ─── Suppression ───────────────────────────────────────────
  async onDelete(): Promise<void> {
    const org = this.selectedOrganization();
    if (!org) return;

    if (confirm(this.transloco.translate('organizationList.messages.deleteConfirm'))) {
      try {
        await this.organizationService.deleteOrganization(org._id);
        this.notificationService.success(this.transloco.translate('organizationList.messages.deleted'));
        this.closeModal();
      } catch (err: any) {
        const key = err?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('organizationList.messages.deleteError')
        );
      }
    }
  }


}
