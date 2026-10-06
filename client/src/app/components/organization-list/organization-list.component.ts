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


@Component({
  selector: 'app-organization-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, BlocHeaderMainComponent],
  templateUrl: './organization-list.component.html',
  styleUrl: './organization-list.component.css',
})
export class OrganizationListComponent {
  public organizationService = inject(OrganizationService);
  private notificationService = inject(NotificationService);
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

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
        const message = err.error?.message || err.message || "Impossible de récupérer vos organisations.";
        this.notificationService.error(message);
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
      this.notificationService.success('Organisation créée');
      this.isCreating.set(false);
      this.createForm.reset();
    } catch (err: any) {
      this.notificationService.error(err?.error?.message ?? "L'organisation n'a pu être créée, une erreur interne a été détectée!");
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
      this.notificationService.success('Organisation renommée');
      this.selectedOrganization.set({ ...org, name: updated.name });
      this.closeModal();
      this.isEditing.set(false);
    } catch (err: any) {
      this.notificationService.error(err?.error?.message ?? "L'organisation n'a pu être renommée, une erreur interne a été détectée!");
    }
  }

  // ─── Suppression ───────────────────────────────────────────
  async onDelete(): Promise<void> {
    const org = this.selectedOrganization();
    if (!org) return;

    if (confirm(`Supprimer définitivement "${org.name}" ? Cette action n'est possible que si aucun projet ou membre est associé`)) {
      try {
        await this.organizationService.deleteOrganization(org._id);
        this.notificationService.success('Organisation supprimée');
        this.closeModal();
      } catch (err: any) {
        this.notificationService.error(err?.error?.message ?? "L'organisation n'a pu être supprimée, une erreur interne a été détectée!");
      }
    }
  }


}
