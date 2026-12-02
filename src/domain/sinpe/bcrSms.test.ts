import {
  detectSinpe, formatPhone, formatRecipient, parseBcrConfirmation, parsePaseCommand,
  sinpeDescription, type SmsMessage,
} from './bcrSms';

// Datos inventados; ninguno corresponde a una persona ni a un comprobante real.
const confirmationText = (amount: string, name: string, detail: string, receipt: string) =>
  `Ha enviado ${amount} Colones a ${name} por SINPE Movil, ${detail}. Comprobante ${receipt}.`;

const MINUTE = 60 * 1000;
const base = Date.UTC(2026, 11, 2, 18, 0);
let next = 0;
function sms(body: string, date: number): SmsMessage {
  next += 1;
  return { id: String(next), address: '2276', body, date };
}

describe('parseBcrConfirmation', () => {
  it('lee monto, destinatario, detalle y comprobante', () => {
    expect(parseBcrConfirmation(
      confirmationText('6,400.00', 'PEREZ MORA ANA LUCIA', 'pedido*****', '2026120214000011112222333'),
    )).toEqual({
      amount: 6400,
      recipient: 'PEREZ MORA ANA LUCIA',
      detail: 'pedido*****',
      receipt: '2026120214000011112222333',
    });
  });

  it('acepta montos sin miles, millones y tildes en Móvil', () => {
    expect(parseBcrConfirmation(
      'Ha enviado 500.00 Colones a SOLIS RUIZ JUAN por SINPE Móvil, cafe. Comprobante 123456789.',
    )?.amount).toBe(500);
    expect(parseBcrConfirmation(
      confirmationText('1,250,000.00', 'SOLIS RUIZ JUAN', 'alquiler', '123456789'),
    )?.amount).toBe(1_250_000);
  });

  it('redondea los céntimos al colón', () => {
    expect(parseBcrConfirmation(confirmationText('1,000.50', 'X Y', 'a', '123456'))?.amount).toBe(1001);
  });

  it('ignora otros mensajes del banco', () => {
    expect(parseBcrConfirmation('Ha recibido 5,000.00 Colones de PEREZ por SINPE Movil.')).toBeNull();
    expect(parseBcrConfirmation('Su código de verificación es 123456')).toBeNull();
    expect(parseBcrConfirmation(confirmationText('0.00', 'X', 'a', '123456'))).toBeNull();
  });
});

describe('parsePaseCommand', () => {
  it('lee monto, número y motivo', () => {
    expect(parsePaseCommand('Pase 2000 88887777 uber')).toEqual({
      amount: 2000, phone: '88887777', reason: 'uber',
    });
    expect(parsePaseCommand('PASE 15000 60001111 regalo de cumple')).toEqual({
      amount: 15000, phone: '60001111', reason: 'regalo de cumple',
    });
  });

  it('el motivo es opcional', () => {
    expect(parsePaseCommand('pase 2000 88887777')).toEqual({ amount: 2000, phone: '88887777', reason: null });
  });

  it('rechaza comandos incompletos', () => {
    expect(parsePaseCommand('Pase 2000')).toBeNull();
    expect(parsePaseCommand('Pase 2.000 88887777')).toBeNull();
    expect(parsePaseCommand('Pase 2000 8888777 uber')).toBeNull();
    expect(parsePaseCommand('Hola, pase 2000 88887777')).toBeNull();
  });
});

describe('detectSinpe', () => {
  it('usa el motivo y el número del «Pase» enviado antes por el mismo monto', () => {
    const sent = [sms('Pase 2000 88887777 uber', base - 2 * MINUTE)];
    const inbox = [sms(confirmationText('2,000.00', 'PEREZ MORA ANA', 'ub***', '111111'), base)];
    expect(detectSinpe(inbox, sent)).toEqual([{
      receipt: '111111', amount: 2000, recipient: 'PEREZ MORA ANA',
      phone: '88887777', reason: 'uber', dateMillis: base,
    }]);
  });

  it('cada «Pase» se usa una sola vez, el más cercano primero', () => {
    const sent = [
      sms('Pase 1000 80000001 primero', base - 10 * MINUTE),
      sms('Pase 1000 80000002 segundo', base - 5 * MINUTE),
    ];
    const inbox = [
      sms(confirmationText('1,000.00', 'A B', 'x', '222221'), base - 4 * MINUTE),
      sms(confirmationText('1,000.00', 'C D', 'x', '222222'), base),
    ];
    expect(detectSinpe(inbox, sent).map(({ reason }) => reason)).toEqual(['segundo', 'primero']);
  });

  it('no empareja un «Pase» de otro monto ni uno muy viejo', () => {
    const sent = [
      sms('Pase 3000 88887777 otro', base - MINUTE),
      sms('Pase 2000 88887777 viejo', base - 3 * 60 * MINUTE),
    ];
    const [detection] = detectSinpe([sms(confirmationText('2,000.00', 'A B', 'luz', '333333'), base)], sent);
    expect(detection.phone).toBeNull();
    expect(detection.reason).toBe('luz');
  });

  it('no usa el detalle del banco si viene oculto con asteriscos', () => {
    const [detection] = detectSinpe([sms(confirmationText('2,000.00', 'A B', 'pedido****', '444444'), base)], []);
    expect(detection.reason).toBeNull();
  });

  it('no repite un comprobante que llegó dos veces', () => {
    const text = confirmationText('2,000.00', 'A B', 'luz', '555555');
    expect(detectSinpe([sms(text, base), sms(text, base + MINUTE)], [])).toHaveLength(1);
  });

  it('ignora los mensajes que no son confirmaciones', () => {
    expect(detectSinpe([sms('Su saldo es 10,000.00', base)], [])).toEqual([]);
  });
});

describe('textos', () => {
  const detection = {
    receipt: '1', amount: 1, recipient: 'PEREZ MORA ANA', phone: null, reason: null, dateMillis: 0,
  };

  it('usa el motivo como nota, o a quién se le envió', () => {
    expect(sinpeDescription({ ...detection, reason: 'uber' })).toBe('uber');
    expect(sinpeDescription(detection)).toBe('SINPE a Perez Mora Ana');
  });

  it('no pasa del largo máximo de la nota', () => {
    expect(sinpeDescription({ ...detection, reason: 'a'.repeat(200) })).toHaveLength(80);
  });

  it('da formato al nombre y al número', () => {
    expect(formatRecipient('NUÑEZ D\'AVILA MARIA-JOSE')).toBe("Nuñez D'Avila Maria-Jose");
    expect(formatPhone('88887777')).toBe('8888 7777');
  });
});
