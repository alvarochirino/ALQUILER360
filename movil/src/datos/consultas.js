// Preguntas sobre los datos. Las reglas de negocio están en compartido/, igual que en la web.
import { cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { calcularCostos } from '@alquiler360/compartido/costos.js';
import { modsMensuales, porDias } from '@alquiler360/compartido/estadias.js';
import { conversaciones, pendientes } from '@alquiler360/compartido/tareas.js';
import { useMemo } from 'react';
import { useTienda } from './tienda';

/** Todo lo que necesita una pantalla, ya filtrado para la persona que entró. */
export function useMisDatos() {
  const t = useTienda();
  const { datos: d, yo, hoy, pagosSimulados } = t;
  return useMemo(() => {
    const persona = d.usuarios[yo];
    const rol = persona?.rol || 'visita';
    const { tarifas } = d.config.c;
    const lista = (nombre) => Object.values(d[nombre]);
    const esMio = (inm) => !!yo && [d.inmuebles[inm]?.dueno, d.inmuebles[inm]?.gestor].includes(yo);
    const costos = (canon, expensas = 0) => calcularCostos(canon, expensas, tarifas);
    const precio = (p) => costos(p.canon, p.expensas).totalInq;
    const soloPorDias = (p) => !modsMensuales(p).length;
    return {
      ...t,
      d,
      persona,
      rol,
      tarifas,
      esMio,
      costos,
      precio,
      soloPorDias,
      administra: rol === 'propietario' || rol === 'gestor',
      /** Precio del buscador: por noche si se busca por días o si solo se ofrece así. */
      precioVisto: (p, porNoche) =>
        porDias(p) && (porNoche || soloPorDias(p)) ? { monto: p.precioDia, por: 'por noche' } : { monto: precio(p), por: 'al mes' },
      nombre: (id) => d.usuarios[id]?.nombre || 'Usuario',
      titulo: (id) => d.inmuebles[id]?.titulo || 'Inmueble retirado',
      cobrosDe: (c) => cobrosDeContrato(c, d.cobros, tarifas, hoy),
      misInmuebles: lista('inmuebles').filter((p) => esMio(p.id)),
      misContratos: lista('contratos').filter((c) => [c.inq, c.dueno, c.gestor].includes(yo)),
      misEstadias: lista('estadias')
        .filter((e) => e.inq === yo || esMio(e.inm))
        .sort((a, b) => a.entrada.localeCompare(b.entrada)),
      misPreparaciones: lista('preparaciones').filter((l) => l.responsable === yo || esMio(l.inm)),
      encargoDe: (inm) => lista('encargos').find((e) => e.inm === inm && ['activo', 'propuesto'].includes(e.estado)),
      preparacionAbierta: (inm) => lista('preparaciones').find((l) => l.inm === inm && l.estado !== 'lista'),
      comisionDe: (origenId) =>
        lista('comisiones')
          .filter((c) => c.origenId === origenId && ['cobro', 'ajuste'].includes(c.origen))
          .reduce((a, c) => a + c.monto, 0),
      pendientes: () => pendientes(d, yo, hoy, { pagosSimulados }),
      chats: () => conversaciones(d, yo),
      sinLeer: d.avisos.filter((a) => !a.leida).length,
    };
  }, [t, d, yo, hoy, pagosSimulados]);
}
