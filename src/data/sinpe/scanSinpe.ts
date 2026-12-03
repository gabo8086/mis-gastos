import {
  BCR_CONFIRMATION_LIKE, detectSinpe, PASE_COMMAND_LIKE, PASE_WINDOW_MS, type SmsMessage,
} from '../../domain/sinpe/bcrSms';
import type { Database } from '../db/database';
import { saveDetections } from './sinpeRepository';

export type SmsBox = 'inbox' | 'sent';

/** De dónde salen los SMS; en el teléfono es el módulo nativo. */
export interface SmsSource {
  /** Mensajes con fecha mayor que `since` cuyo texto coincide con `like`, del más antiguo al más reciente. */
  read(box: SmsBox, since: number, like: string): Promise<SmsMessage[]>;
}

/** Hasta qué fecha ya se revisaron los SMS. */
export interface ScanCursor {
  load(): Promise<number>;
  save(millis: number): Promise<void>;
}

/**
 * Revisa las confirmaciones del BCR que llegaron desde la última vez y guarda los SINPE
 * nuevos. Devuelve cuántos se agregaron. Releer un mensaje no lo duplica: el comprobante
 * es la llave.
 */
export async function scanSinpe(db: Database, source: SmsSource, cursor: ScanCursor): Promise<number> {
  const since = await cursor.load();
  // Se relee el último milisegundo por si llegaron dos mensajes a la vez.
  const inbox = await source.read('inbox', since - 1, BCR_CONFIRMATION_LIKE);
  if (inbox.length === 0) return 0;

  let oldest = inbox[0].date;
  let newest = inbox[0].date;
  for (const { date } of inbox) {
    oldest = Math.min(oldest, date);
    newest = Math.max(newest, date);
  }
  const sent = await source.read('sent', oldest - PASE_WINDOW_MS, PASE_COMMAND_LIKE);
  const added = await saveDetections(db, detectSinpe(inbox, sent));
  await cursor.save(newest);
  return added;
}
