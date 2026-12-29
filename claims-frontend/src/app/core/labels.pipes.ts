import { Pipe, PipeTransform } from '@angular/core';
import {
  claimTypeLabel,
  priorityLabel,
  roleDescription,
  roleLabel,
  severityLabel,
  statusLabel,
  tierLabel,
} from './labels.es';

type Code = string | null | undefined;

@Pipe({ name: 'roleLabel' })
export class RoleLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return roleLabel(value);
  }
}

@Pipe({ name: 'roleDescription' })
export class RoleDescriptionPipe implements PipeTransform {
  transform(value: Code): string {
    return roleDescription(value);
  }
}

@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return statusLabel(value);
  }
}

@Pipe({ name: 'claimTypeLabel' })
export class ClaimTypeLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return claimTypeLabel(value);
  }
}

@Pipe({ name: 'tierLabel' })
export class TierLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return tierLabel(value);
  }
}

@Pipe({ name: 'priorityLabel' })
export class PriorityLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return priorityLabel(value);
  }
}

@Pipe({ name: 'severityLabel' })
export class SeverityLabelPipe implements PipeTransform {
  transform(value: Code): string {
    return severityLabel(value);
  }
}
