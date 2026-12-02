import { MAX_DESCRIPTION_LENGTH } from '../expenses/expenseForm';
import { MAX_AMOUNT } from '../money/amountInput';

/** Mensaje de texto tal como lo entrega el teléfono. */
export interface SmsMessage {
  id: string;
  address: string;
  body: string;
  /** Epoch millis en que llegó o se envió. */
  date: number;
}

/** SINPE confirmado por el banco, listo para que el usuario lo acepte o lo descarte. */
export interface SinpeDetection {
  /** Comprobante del banco; identifica el SINPE aunque llegue por SMS y por correo. */
  receipt: string;
  /** Colones enteros. */
  amount: number;
  recipient: string;
  /** Número al que se envió, si se encontró el «Pase». */
  phone: string | null;
  /** Motivo escrito en el «Pase», o el que trae la confirmación. */
  reason: string | null;
  dateMillis: number;
}

export interface BcrConfirmation {
  amount: number;
  recipient: string;
  /** Texto entre «SINPE Movil,» y «Comprobante»; el banco puede ocultar parte. */
  detail: string;
  receipt: string;
}

export interface PaseCommand {
  amount: number;
  phone: string;
  reason: string | null;
}

/** Busca la confirmación en los SMS para no leer más de lo necesario. */
export const BCR_CONFIRMATION_LIKE = 'Ha enviado %SINPE M%vil%';
export const PASE_COMMAND_LIKE = 'Pase %';
/** Un «Pase» cuenta si se envió hasta este tiempo antes de la confirmación. */
export const PASE_WINDOW_MS = 2 * 60 * 60 * 1000;
/** Tolerancia por si el reloj del teléfono y el del banco no coinciden. */
const CLOCK_SKEW_MS = 60 * 1000;

const CONFIRMATION = new RegExp(
  String.raw`Ha enviado\s+([\d,]+(?:\.\d{1,2})?)\s+Colones\s+a\s+(.+?)\s+por\s+SINPE\s+M[oó]vil,?\s*(.*?)\.?\s*Comprobante:?\s*(\d{6,})`,
  'is',
);
const PASE = /^\s*pase\s+(\d{1,9})\s+(\d{8})(?:\s+(.+?))?\s*$/is;

/** "6,400.00" → 6400. Los céntimos se redondean al colón. */
function parseColones(text: string): number | null {
  const [whole, cents = '0'] = text.replace(/,/g, '').split('.');
  const amount = Math.round(Number(`${whole}.${cents}`));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_AMOUNT ? amount : null;
}

export function parseBcrConfirmation(body: string): BcrConfirmation | null {
  const match = CONFIRMATION.exec(body);
  if (!match) return null;
  const amount = parseColones(match[1]);
  if (amount === null) return null;
  return {
    amount,
    recipient: match[2].trim().replace(/\s+/g, ' '),
    detail: match[3].trim(),
    receipt: match[4],
  };
}

export function parsePaseCommand(body: string): PaseCommand | null {
  const match = PASE.exec(body);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;
  const reason = match[3]?.trim().replace(/\s+/g, ' ') || null;
  return { amount, phone: match[2], reason };
}

/** El banco oculta parte del motivo con asteriscos; así no sirve como nota. */
function usableDetail(detail: string): string | null {
  const clean = detail.replace(/\*+/g, '').trim();
  return clean.length > 0 && !detail.includes('*') ? clean : null;
}

/**
 * Convierte las confirmaciones del BCR en SINPE detectados. A cada una le busca el
 * «Pase» enviado poco antes por el mismo monto, para recuperar el número y el motivo.
 */
export function detectSinpe(
  inbox: readonly SmsMessage[],
  sent: readonly SmsMessage[],
): SinpeDetection[] {
  const commands = sent
    .map((message) => ({ message, command: parsePaseCommand(message.body) }))
    .filter((entry): entry is { message: SmsMessage; command: PaseCommand } => entry.command !== null)
    .sort((a, b) => b.message.date - a.message.date);
  const used = new Set<string>();
  const seenReceipts = new Set<string>();
  const detections: SinpeDetection[] = [];

  for (const message of [...inbox].sort((a, b) => a.date - b.date)) {
    const confirmation = parseBcrConfirmation(message.body);
    if (!confirmation || seenReceipts.has(confirmation.receipt)) continue;
    seenReceipts.add(confirmation.receipt);

    const pase = commands.find(({ message: sentMessage, command }) =>
      !used.has(sentMessage.id)
      && command.amount === confirmation.amount
      && sentMessage.date <= message.date + CLOCK_SKEW_MS
      && sentMessage.date >= message.date - PASE_WINDOW_MS,
    );
    if (pase) used.add(pase.message.id);

    detections.push({
      receipt: confirmation.receipt,
      amount: confirmation.amount,
      recipient: confirmation.recipient,
      phone: pase?.command.phone ?? null,
      reason: pase?.command.reason ?? usableDetail(confirmation.detail),
      dateMillis: message.date,
    });
  }
  return detections;
}

/** "PEREZ MORA ANA" → "Perez Mora Ana". */
export function formatRecipient(name: string): string {
  return name
    .toLocaleLowerCase('es')
    .replace(/(^|[\s'-])(\p{L})/gu, (_match, before: string, letter: string) =>
      before + letter.toLocaleUpperCase('es'));
}

/** Nota del gasto: el motivo, o a quién se le envió. */
export function sinpeDescription({ reason, recipient }: SinpeDetection): string {
  const text = reason ?? `SINPE a ${formatRecipient(recipient)}`;
  return text.length > MAX_DESCRIPTION_LENGTH ? text.slice(0, MAX_DESCRIPTION_LENGTH).trimEnd() : text;
}

/** "8888 7777" para mostrar un número de teléfono. */
export function formatPhone(phone: string): string {
  return phone.length === 8 ? `${phone.slice(0, 4)} ${phone.slice(4)}` : phone;
}
