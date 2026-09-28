/**
 * The welfare portal's server calls (FR10). Never throws: every answer is a
 * value the screen can say something about.
 *
 * The request table cannot be read or written directly — only through the two
 * functions in supabase/migrations/20260928140000_welfare_unlinked.sql — and
 * neither stores who called. The code is hashed here, on the phone, so the
 * server never sees it either.
 */

import * as Crypto from 'expo-crypto';

import {
  WelfareStatus,
  welfareServiceTypeFromWire,
  welfareStatusFromWire,
  type WelfareServiceType,
} from '@/domain/models/enums';
import { codeFromBytes, normaliseCode } from './welfareCode';

export interface WelfareService {
  readonly serviceId: string;
  readonly name: string;
  readonly type: WelfareServiceType;
  readonly description: string | null;
  /** Shown verbatim: while it reads "PENDING VERIFICATION", the student sees that. */
  readonly contactInfo: string | null;
}

export type Failure = { readonly ok: false; readonly offline: boolean; readonly message: string };

async function client() {
  return (await import('./supabase')).supabase;
}

function failed(error: { message?: string } | null, status?: number): Failure {
  const message = error?.message ?? 'Something went wrong';
  const offline = status === 0 || /network|fetch|timed out/i.test(message);
  return { ok: false, offline, message };
}

export async function welfareServices(): Promise<{ ok: true; services: WelfareService[] } | Failure> {
  try {
    const { data, error, status } = await (await client())
      .from('welfare_service')
      .select('service_id, name, service_type, description, contact_info')
      .eq('is_active', true)
      .order('name');
    if (error !== null) return failed(error, status);
    return {
      ok: true,
      services: (data ?? []).map((row) => ({
        serviceId: String(row.service_id),
        name: String(row.name),
        type: welfareServiceTypeFromWire(String(row.service_type)),
        description: row.description === null ? null : String(row.description),
        contactInfo: row.contact_info === null ? null : String(row.contact_info),
      })),
    };
  } catch (error) {
    return failed(error instanceof Error ? error : null);
  }
}

/** A fresh code from the platform's random bytes. */
export function newWelfareCode(): string {
  return codeFromBytes(Crypto.getRandomBytes(8));
}

async function hashOf(code: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, normaliseCode(code));
}

export async function submitWelfareRequest(
  serviceId: string,
  code: string
): Promise<{ ok: true; createdAt: string } | Failure> {
  try {
    const { data, error, status } = await (await client()).rpc('submit_welfare_request', {
      p_service_id: serviceId,
      p_code_hash: await hashOf(code),
    });
    if (error !== null) return failed(error, status);
    return { ok: true, createdAt: String(data) };
  } catch (error) {
    return failed(error instanceof Error ? error : null);
  }
}

export interface RequestStatus {
  readonly status: WelfareStatus;
  /** ISO instant of the last change. */
  readonly updatedAt: string;
}

/** Null when the server has no request under this code (it never had one, or it was removed). */
export async function welfareStatus(code: string): Promise<{ ok: true; status: RequestStatus | null } | Failure> {
  try {
    const { data, error, status } = await (await client()).rpc('welfare_request_status', {
      p_code_hash: await hashOf(code),
    });
    if (error !== null) return failed(error, status);
    const row = (data as { status: string; updated_at: string }[] | null)?.[0];
    return {
      ok: true,
      status: row === undefined ? null : { status: welfareStatusFromWire(row.status), updatedAt: row.updated_at },
    };
  } catch (error) {
    return failed(error instanceof Error ? error : null);
  }
}

/** How a status reads to the student. */
export const STATUS_WORD: Record<WelfareStatus, string> = {
  [WelfareStatus.submitted]: 'Sent',
  [WelfareStatus.received]: 'Received',
  [WelfareStatus.actioned]: 'Acted on',
  [WelfareStatus.closed]: 'Closed',
};
