import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type CustomerTier = 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
export type Priority = 'P0' | 'P1' | 'P2' | 'P3';
export type ClaimStatus = 'RECEIVED' | 'PROCESSING' | 'CLASSIFIED' | 'NEEDS_REVIEW' | 'FAILED';

export interface CreateClaimRequest {
  customerId: string;
  customerTier: CustomerTier;
  text: string;
  metadata: Record<string, string>;
}

export interface ActionSuggestion {
  actionCode: string;
  description: string;
  requiresApproval: boolean;
  missingParams: string[];
}

export interface Incident {
  id: string;
  moduleCode: string;
  title: string;
  severity: string;
}

export interface Claim {
  id: string;
  status: ClaimStatus;
  customerId: string;
  customerTier: CustomerTier;
  text: string;
  moduleCode: string | null;
  claimType: string | null;
  priority: Priority | null;
  justification: string | null;
  activeIncidents: Incident[];
  availableActions: ActionSuggestion[];
  createdAt: string;
  createdBy: string | null;
}

export interface ClaimSummary {
  id: string;
  status: ClaimStatus;
  customerId: string;
  customerTier: CustomerTier;
  moduleCode: string | null;
  claimType: string | null;
  priority: Priority | null;
  createdAt: string;
  createdBy: string | null;
}

export interface ClaimPage {
  items: ClaimSummary[];
  page: number;
  size: number;
  total: number;
}

export function parseMetadata(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const index = line.indexOf('=');
    const key = index > 0 ? line.slice(0, index).trim() : '';
    if (key) {
      result[key] = line.slice(index + 1).trim();
    }
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class ClaimsApi {
  private readonly http = inject(HttpClient);

  submit(request: CreateClaimRequest): Observable<Claim> {
    return this.http.post<Claim>('/api/claims', request);
  }

  get(id: string): Observable<Claim> {
    return this.http.get<Claim>(`/api/claims/${encodeURIComponent(id)}`);
  }

  list(page: number, size: number): Observable<ClaimPage> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ClaimPage>('/api/claims', { params });
  }
}
