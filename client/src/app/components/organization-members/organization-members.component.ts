// src/app/components/organization-members/organization-members.component.ts
import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { OrganizationService } from '../../services/organization.service';
import { InvitationService } from '../../services/invitation.service';
import { NotificationService } from '../../services/NotificationService';
import { Membership } from '../../models/organization.model';
import { BlocHeaderMainComponent} from '../bloc-header-main.component/bloc-header-main.component';
import { environment } from '../../../environments/environment.development';


@Component({
  selector: 'app-organization-members',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, BlocHeaderMainComponent],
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
        this.notificationService.error(
          memErr?.error?.message ?? "Erreur lors du chargement des membres."
        );
      }
    });
    effect(()=>{
      // 2. Erreur lors de la récupération de mes organisations (vérification admin)
      const orgsErr = this.myOrgsError() as any;
      if (orgsErr) {
        this.notificationService.error(
          orgsErr?.error?.message ?? "Impossible de vérifier vos droits d'administration."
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
      const serverMessage = err?.error?.message;
        // Si le backend envoie un message ("Impossible : Il existe au moins un projet..."), on l'affiche !
        this.notificationService.error(serverMessage ?? "Le membre n'a pu être révoqué, une erreur interne a été détectée!");
    }
  }
}

  async changeRole(membershipId: string, newRole: string): Promise<void> {
    try {
      await this.organizationService.changeMemberRole(this.orgId, membershipId, newRole as 'admin' | 'membre');
      this.notificationService.success('Rôle mis à jour');
      this.closeModal();
    } catch (err: any) {
      this.notificationService.error(err?.error?.message ?? "Le rôle n'a pu être modifié, une erreur interne a été détectée!");
    }
  }

  /*toggleView() {
    if (this.modeView === "Card") {
      this.modeView = "list"
    } else {
      this.modeView = "Card"
    }
  }*/

}

