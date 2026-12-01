import { StateMessage } from '../components/StateMessage';

export function EmptyMonth({ isCurrent }: { isCurrent: boolean }) {
  return isCurrent ? (
    <StateMessage
      icon="🧾"
      title="Todavía no hay gastos este mes"
      body="Toca «Agregar gasto» para registrar el primero. Solo necesitas el monto y la categoría."
    />
  ) : (
    <StateMessage icon="🗓️" title="Sin gastos en este mes" body="No registraste nada en estas fechas." />
  );
}
