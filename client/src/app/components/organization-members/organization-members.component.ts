// src/app/components/organization-members/organization-members.component.ts
import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { OrganizationService } from '../../services/organization.service';
import { InvitationService } from '../../services/invitation.service';
import { NotificationService } from '../../services/NotificationService';
import { Membership } from '../../models/organization.model';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { environment } from '../../../environments/environment.development';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-organization-members',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('organizationMembers')],
  templateUrl: './organization-members.component.html',
  styleUrl: './organization-members.component.css',
})
export class OrganizationMembersComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private organizationService = inject(OrganizationService);
  private invitationService = inject(InvitationService);
  private notificationService = inject(NotificationService);
  private transloco = inject(TranslocoService);

  orgId!: string;
  //Exposer les signaux d'erreur et de statut des deux ressources
  members = this.organizationService.orgMembers;
  membersStatus = this.organizationService.orgMembersStatus;
  membersError = this.organizationService.orgMembersError;

  myOrgsError = this.organizationService.myOrganizationsError;

  selectedMember = signal<Membership | null>(null);

  path = environment.apiUrl;

  //public modeView = "Card";

  // Vrai uniquement si je suis admin de CETTE organisation précise —
  // sert à masquer le formulaire d'invitation et le bouton "Révoquer" pour un simple membre.
  isAdmin = computed(() => {
    const orgs = this.organizationService.myOrganizations() ?? [];
    return orgs.find(o => o._id === this.orgId)?.myRole === 'admin';
  });


  inviteForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    // Réagit aux erreurs de chargement des membres
    effect(() => {
      // 1. Erreur lors de la récupération des membres
      const memErr = this.membersError() as any;
      if (memErr) {
        const key = memErr?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('organizationMembers.messages.loadMembersError')
        );
      }
    });
    effect(() => {
      // 2. Erreur lors de la récupération de mes organisations (vérification admin)
      const orgsErr = this.myOrgsError() as any;
      if (orgsErr) {
        const key = orgsErr?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('organizationMembers.messages.checkRightsError')
        );
      }
    });
  }

  ngOnInit(): void {
    this.orgId = this.route.snapshot.paramMap.get('orgId')!;
    this.organizationService.getOrgMembers(this.orgId);
    this.organizationService.getMyOrganizations(); // nécessaire pour calculer isAdmin ci-dessus
  }

  async onInvite(): Promise<void> {
    if (this.inviteForm.invalid) return;
    try {
      await this.invitationService.inviteMember(this.orgId, this.inviteForm.value.email);
      this.notificationService.success(this.transloco.translate('organizationMembers.messages.invited'));
      this.inviteForm.reset();
    } catch (err: any) {
      // 1) erreur d'un controller : err.error.message
      // 2) sinon erreur du validator : err.error.errors.email.message
      const key = err?.error?.message ?? err?.error?.errors?.email?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('organizationMembers.messages.inviteError')
      );
    }
  }

  viewMember(member: Membership): void {
    this.selectedMember.set(member);
  }

  closeModal(): void {
    this.selectedMember.set(null);
  }

  async revoke(membershipId: string): Promise<void> {
    if (confirm(this.transloco.translate('organizationMembers.messages.revokeConfirm'))) {
      try {
        await this.organizationService.revokeMember(this.orgId, membershipId);
        this.notificationService.success(this.transloco.translate('organizationMembers.messages.revoked'));
        this.closeModal();
      } catch (err: any) {
        // Le serveur envoie une clé, et parfois des valeurs (params), par exemple le nom du projet
        const key = err?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key, err.error.params)
            : this.transloco.translate('organizationMembers.messages.revokeError')
        );
      }
    }
  }

  async changeRole(membershipId: string, newRole: string): Promise<void> {
    try {
      await this.organizationService.changeMemberRole(this.orgId, membershipId, newRole as 'admin' | 'membre');
      this.notificationService.success(this.transloco.translate('organizationMembers.messages.roleUpdated'));
      this.closeModal();
    } catch (err: any) {
      // 1) erreur d'un controller : err.error.message
      // 2) sinon erreur du validator : err.error.errors.role.message
      const key = err?.error?.message ?? err?.error?.errors?.role?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('organizationMembers.messages.roleError')
      );
    }
  }

}

