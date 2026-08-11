// src/app/components/organization-members/organization-members.component.ts
import { Component, inject, OnInit, signal } from '@angular/core';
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

  inviteForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.orgId = this.route.snapshot.paramMap.get('orgId')!;
    this.organizationService.getOrgMembers(this.orgId);
  }

  async onInvite(): Promise<void> {
    if (this.inviteForm.invalid) return;
    try {
      await this.invitationService.inviteMember(this.orgId, this.inviteForm.value.email);
      this.notificationService.success('Invitation envoyée');
      this.inviteForm.reset();
    } catch {
      this.notificationService.error("L'invitation n'a pu être envoyée, une erreur interne a été détectée!");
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
      } catch {
        this.notificationService.error("Le membre n'a pu être révoqué, une erreur interne a été détectée!");
      }
    }
  }
}
