// src/app/components/organization-members/organization-members.component.ts
import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { OrganizationService } from '../../services/organization.service';
import { InvitationService } from '../../services/invitation.service';
import { NotificationService } from '../../services/NotificationService';
import { Membership } from '../../models/organization.model';

@Component({
  selector: 'app-organization-members',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './organization-members.component.html',
  styleUrl: './organization-members.component.css',
})
export class OrganizationMembersComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private organizationService = inject(OrganizationService);
  private invitationService = inject(InvitationService);
  private notificationService = inject(NotificationService);

  orgId!: string;
  members = this.organizationService.orgMembers;
  status = this.organizationService.orgMembersStatus;

  selectedMember = signal<Membership | null>(null);

  // Vrai uniquement si je suis admin de CETTE organisation précise —
  // sert à masquer le formulaire d'invitation et le bouton "Révoquer" pour un simple membre.
  isAdmin = computed(() => {
    const orgs = this.organizationService.myOrganizations() ?? [];
    return orgs.find(o => o._id === this.orgId)?.myRole === 'admin';
  });

  inviteForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.orgId = this.route.snapshot.paramMap.get('orgId')!;
    this.organizationService.getOrgMembers(this.orgId);
    this.organizationService.getMyOrganizations(); // nécessaire pour calculer isAdmin ci-dessus
  }

  async onInvite(): Promise<void> {
    if (this.inviteForm.invalid) return;
    try {
      await this.invitationService.inviteMember(this.orgId, this.inviteForm.value.email);
      this.notificationService.success('Invitation envoyée');
      this.inviteForm.reset();
    } catch (err:any) {
      this.notificationService.error(err?.error?.message ?? "L'invitation n'a pu être envoyée, une erreur interne a été détectée!");
    }
  }

  viewMember(member: Membership): void {
    this.selectedMember.set(member);
  }

  closeModal(): void {
    this.selectedMember.set(null);
  }

  async revoke(membershipId: string): Promise<void> {
  if (confirm('Révoquer ce membre de l\'organisation ?')) {
    try {
      await this.organizationService.revokeMember(this.orgId, membershipId);
      this.notificationService.success('Membre révoqué');
      this.closeModal();
    } catch (err: any) {
      // HttpClient encapsule la réponse du serveur (message d'erreur précis (err.error.message)) dans un objet 'error',
      const serverMessage = err?.error?.message || err?.message;
      if (serverMessage) {
        // Si le backend envoie un message ("Impossible : Il existe au moins un projet..."), on l'affiche !
        this.notificationService.error(serverMessage);
      } else {
        // Si vraiment il n'y a aucun message (ex: crash serveur total), on met le message générique
        this.notificationService.error("Le membre n'a pu être révoqué, une erreur interne a été détectée!");
      }
    }
  }
}

  async changeRole(membershipId: string, newRole: string): Promise<void> {
    try {
      await this.organizationService.changeMemberRole(this.orgId, membershipId, newRole as 'admin' | 'membre');
      this.notificationService.success('Rôle mis à jour');
      this.closeModal();
    } catch (err: any) {
      this.notificationService.error(err.error?.message ?? "Le rôle n'a pu être modifié, une erreur interne a été détectée!");
    }
  }


}

