import { Component, Injectable, inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';

export type NotificationKind = 'success' | 'warning' | 'error';

interface NotificationData {
  kind: NotificationKind;
  message: string;
}

const ICONS: Record<NotificationKind, string> = {
  success: 'check_circle',
  warning: 'warning',
  error: 'error_outline',
};

const DURATIONS: Record<NotificationKind, number> = { success: 3000, warning: 5000, error: 6000 };

@Component({
  selector: 'app-notification-snack',
  imports: [MatIconModule],
  template: `
    <div class="notify-body" [attr.role]="data.kind === 'error' ? 'alert' : 'status'">
      <mat-icon class="notify-icon" aria-hidden="true">{{ icon }}</mat-icon>
      <span class="notify-message">{{ data.message }}</span>
      <button type="button" class="notify-close" aria-label="Dismiss" (click)="ref.dismiss()">
        <mat-icon aria-hidden="true">close</mat-icon>
      </button>
    </div>
  `,
})
export class NotificationSnackComponent {
  protected readonly data = inject<NotificationData>(MAT_SNACK_BAR_DATA);
  protected readonly ref = inject(MatSnackBarRef);
  protected readonly icon = ICONS[this.data.kind];
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show('success', message);
  }

  warning(message: string): void {
    this.show('warning', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  private show(kind: NotificationKind, message: string): void {
    this.snackBar.openFromComponent(NotificationSnackComponent, {
      data: { kind, message },
      duration: DURATIONS[kind],
      panelClass: 'notify-' + kind,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}
