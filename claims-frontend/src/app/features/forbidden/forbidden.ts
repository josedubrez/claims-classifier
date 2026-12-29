import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { StateMessageComponent } from '../../shared/state-message';

@Component({
  selector: 'app-forbidden',
  imports: [StateMessageComponent, MatButtonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-card border border-rule bg-card">
      <app-state-message
        kind="error"
        title="You do not have access to this page"
        description="Your role does not allow this action. Ask an administrator if you need access."
      >
        <a mat-flat-button routerLink="/claims" class="mt-3">Back to claims</a>
      </app-state-message>
    </section>
  `,
})
export class ForbiddenComponent {}
