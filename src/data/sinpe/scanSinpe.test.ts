import type { SmsMessage } from '../../domain/sinpe/bcrSms';
import { createNodeDatabase } from '../../testing/nodeDatabase';
import { migrateDatabase } from '../db/migrations';
import { scanSinpe, type ScanCursor, type SmsBox, type SmsSource } from './scanSinpe';
import { listPendingSinpe } from './sinpeRepository';

// Datos inventados.
const MINUTE = 60 * 1000;
const base = Date.UTC(2026, 11, 2, 18, 0);
const confirmation = (amount: string, receipt: string) =>
  `Ha enviado ${amount} Colones a PEREZ MORA ANA por SINPE Movil, pedido***. Comprobante ${receipt}.`;

/** Imita la consulta del módulo nativo: fecha mayor que `since` y LIKE de SQLite. */
class FakePhone implements SmsSource {
  inbox: SmsMessage[] = [];
  sent: SmsMessage[] = [];
  reads: { box: SmsBox; since: number }[] = [];
  private next = 0;

  receive(body: string, date: number) {
    this.inbox.push({ id: String(++this.next), address: '2276', body, date });
  }

  send(body: string, date: number) {
    this.sent.push({ id: String(++this.next), address: '2276', body, date });
  }

  async read(box: SmsBox, since: number, like: string): Promise<SmsMessage[]> {
    this.reads.push({ box, since });
    const pattern = new RegExp(
      `^${like.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`,
      'is',
    );
    return this[box]
      .filter((message) => message.date > since && pattern.test(message.body))
      .sort((a, b) => a.date - b.date);
  }
}

function memoryCursor(start: number): ScanCursor & { value: number } {
  return {
    value: start,
    async load() { return this.value; },
    async save(millis) { this.value = millis; },
  };
}

describe('scanSinpe', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  const dayRange = () => ({ start: 0, end: 1 });
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  it('guarda los SINPE nuevos con el motivo del «Pase» y avanza el cursor', async () => {
    const phone = new FakePhone();
    phone.send('Pase 2000 88887777 uber', base - MINUTE);
    phone.receive(confirmation('2,000.00', '100001'), base);
    phone.receive('Su código es 123456', base + MINUTE);
    const cursor = memoryCursor(base - 60 * MINUTE);

    expect(await scanSinpe(db, phone, cursor)).toBe(1);
    expect(cursor.value).toBe(base);
    const [pending] = await listPendingSinpe(db, dayRange);
    expect(pending).toMatchObject({ receipt: '100001', amount: 2000, reason: 'uber', phone: '88887777' });
  });

  it('no lee mensajes anteriores a donde empezó', async () => {
    const phone = new FakePhone();
    phone.receive(confirmation('1,000.00', '100002'), base - 2 * MINUTE);
    expect(await scanSinpe(db, phone, memoryCursor(base))).toBe(0);
  });

  it('volver a revisar no duplica, y encuentra los que llegaron después', async () => {
    const phone = new FakePhone();
    const cursor = memoryCursor(base - MINUTE);
    phone.receive(confirmation('1,000.00', '100003'), base);
    await scanSinpe(db, phone, cursor);
    expect(await scanSinpe(db, phone, cursor)).toBe(0);

    phone.receive(confirmation('3,500.00', '100004'), base + 5 * MINUTE);
    expect(await scanSinpe(db, phone, cursor)).toBe(1);
    expect((await listPendingSinpe(db, dayRange)).map(({ receipt }) => receipt)).toEqual(['100004', '100003']);
  });

  it('busca los «Pase» desde un rato antes de la confirmación más vieja', async () => {
    const phone = new FakePhone();
    phone.receive(confirmation('1,000.00', '100005'), base);
    await scanSinpe(db, phone, memoryCursor(base - MINUTE));
    expect(phone.reads).toEqual([
      { box: 'inbox', since: base - MINUTE - 1 },
      { box: 'sent', since: base - 2 * 60 * MINUTE },
    ]);
  });

  it('sin confirmaciones nuevas no lee los enviados', async () => {
    const phone = new FakePhone();
    await scanSinpe(db, phone, memoryCursor(base));
    expect(phone.reads.map(({ box }) => box)).toEqual(['inbox']);
  });
});
