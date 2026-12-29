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
        title="No tienes acceso a esta página"
        description="Tu rol no permite esta acción. Pide acceso a un administrador si lo necesitas."
      >
        <a mat-flat-button routerLink="/claims" class="mt-3">Volver a reclamos</a>
      </app-state-message>
    </section>
  `,
})
export class ForbiddenComponent {}
