// Arma lo que cada persona puede ver. La pantalla nunca recibe datos de terceros:
// el filtro se hace aquí, no en el navegador.
import { cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { ocupa } from '@alquiler360/compartido/estadias.js';
import { calcularReputacion } from '@alquiler360/compartido/reputacion.js';
import { configuracion } from '../configuracion.js';
import { leerRegistros } from '../repositorios/cobros.js';
import { leerContratos, leerContratosDeInquilinos } from '../repositorios/contratos.js';
import { leerInmuebles } from '../repositorios/inmuebles.js';
import { leerAvisos } from '../repositorios/avisos.js';
import { leerComisiones, leerEncargos } from '../repositorios/encargos.js';
import { estadiasAbiertas, leerEstadias, leerInsumos, leerPreparaciones } from '../repositorios/estadias.js';
import { leerChats } from '../repositorios/mensajes.js';
import { leerSolicitudes, leerVisitas } from '../repositorios/solicitudes.js';
import { leerTickets } from '../repositorios/tickets.js';
import { aUsuario, aUsuarioPublico, leerUsuarios } from '../repositorios/usuarios.js';
import { leerCanjes, leerPruebas, leerVersion } from '../repositorios/varios.js';
import { crearContexto } from './contexto.js';

/** Reputación de varios inquilinos a la vez: { [id]: { nota, nivel, puntos, ... } } */
export async function reputaciones({ bd, hoy, tarifas }, usuarios) {
  const ids = usuarios.map((u) => u.id);
  const contratos = Object.values(await leerContratosDeInquilinos(bd, ids));
  const registros = await leerRegistros(bd, contratos.map((c) => c.id));
  const canjes = Object.values(await leerCanjes(bd, ids));
  return Object.fromEntries(
    usuarios.map((usuario) => {
      const suyos = contratos.filter((c) => c.inq === usuario.id);
      const cobros = suyos.flatMap((c) => cobrosDeContrato(c, registros, tarifas, hoy));
      return [usuario.id, calcularReputacion({ usuario, contratos: suyos, cobros, canjes: canjes.filter((x) => x.inq === usuario.id), tarifas, hoy })];
    }),
  );
}

/** Ids de inmuebles visibles: los publicados, los propios y los de sus contratos, solicitudes o visitas. */
async function inmueblesVisibles(bd, usuario, relacionados) {
  const { rows } = await bd.query(`select id from inmuebles where estado = 'publicado' or dueno_id = $1 or id = any($2::text[])`, [usuario?.id ?? '', relacionados]);
  return rows.map((x) => x.id);
}

const vacioSiVisitante = (usuario, leer) => (usuario ? leer() : {});

/** @param usuario fila de la tabla usuarios (con con_clave) o null si es visitante */
export async function leerEstado(bd, usuario) {
  const version = await leerVersion(bd); // primero la versión: así los datos nunca son más viejos que ella
  const ctx = await crearContexto(bd, usuario);
  const demo = configuracion.accesoDemo;
  const veTodo = demo || usuario?.rol === 'admin'; // en la demo todo es ficticio y el manual lo muestra completo
  const filtro = veTodo ? null : usuario?.id;
  const leer = (tarea) => (veTodo ? tarea() : vacioSiVisitante(usuario, tarea));

  const contratos = await leer(() => leerContratos(bd, filtro));
  const solicitudes = await leer(() => leerSolicitudes(bd, filtro));
  const visitas = await leer(() => leerVisitas(bd, filtro));
  const encargos = await leer(() => leerEncargos(bd, filtro));
  const estadias = await leer(() => leerEstadias(bd, filtro));
  const preparaciones = await leer(() => leerPreparaciones(bd, filtro));
  const comisiones = await leer(() => leerComisiones(bd, filtro));
  const idsContratos = Object.keys(contratos);
  const cobros = await leerRegistros(bd, idsContratos);
  const tickets = await leerTickets(bd, idsContratos);
  const chats = await leerChats(bd, { contratos: idsContratos, solicitudes: Object.keys(solicitudes), estadias: Object.keys(estadias), encargos: Object.keys(encargos) });

  const relaciones = [...Object.values(contratos), ...Object.values(solicitudes), ...Object.values(visitas), ...Object.values(estadias), ...Object.values(encargos), ...Object.values(preparaciones), ...Object.values(comisiones)];
  const inmuebles = await leerInmuebles(bd, veTodo ? null : await inmueblesVisibles(bd, usuario, relaciones.map((x) => x.inm)));
  // Fechas tomadas, sin decir por quién: las necesita cualquiera que quiera reservar
  const abiertas = await estadiasAbiertas(bd, Object.keys(inmuebles));
  for (const p of Object.values(inmuebles)) p.ocupado = (abiertas[p.id] || []).filter((e) => ocupa(e, ctx.hoy)).map((e) => [e.entrada, e.salida]);
  const mios = Object.values(inmuebles).filter((p) => veTodo || (usuario && [p.dueno, p.gestor].includes(usuario.id)));
  const insumos = await leerInsumos(bd, mios.map((p) => p.id));
  if (!veTodo) {
    for (const p of Object.values(inmuebles)) {
      delete p.caso;
      if (!mios.includes(p)) p.obs = '';
    }
  }

  const autores = Object.values(chats).flatMap((c) => c.msgs.map(([autor]) => autor));
  const idsPersonas = [usuario?.id, ...Object.values(inmuebles).flatMap((p) => [p.dueno, p.gestor]), ...relaciones.flatMap((x) => [x.inq, x.dueno, x.gestor, x.responsable]), ...autores];
  // El propietario elige entre los gestores registrados
  if (usuario?.rol === 'propietario') idsPersonas.push(...(await bd.query(`select id from usuarios where rol = 'gestor'`)).rows.map((x) => x.id));
  const filas = await leerUsuarios(bd, veTodo ? null : [...new Set(idsPersonas.filter(Boolean))]);

  // Ingreso y reputación: solo la propia persona, Administración y el propietario o gestor que recibió su solicitud o le alquila
  const conVinculo = [...Object.values(contratos), ...Object.values(solicitudes)]; // ni una visita ni una estadía corta muestran el ingreso
  const evaluables = new Set(conVinculo.filter((x) => ['propietario', 'gestor'].includes(usuario?.rol) || x.inq === usuario?.id).map((x) => x.inq));
  if (usuario?.rol === 'inquilino') evaluables.add(usuario.id);
  const conDetalle = Object.values(filas).filter((f) => veTodo || evaluables.has(f.id) || f.id === usuario?.id);
  const usuarios = Object.fromEntries(Object.values(filas).map((f) => [f.id, aUsuarioPublico(f)]));
  for (const f of conDetalle) usuarios[f.id] = aUsuario(f);
  const notas = await reputaciones(ctx, Object.values(usuarios).filter((u) => u.rol === 'inquilino' && conDetalle.some((f) => f.id === u.id)));
  for (const [id, rep] of Object.entries(notas)) usuarios[id].rep = rep;

  return {
    version,
    hoy: ctx.hoy,
    yo: usuario?.id || '',
    conClave: !!usuario?.con_clave,
    demo,
    pagosSimulados: configuracion.pagosSimulados,
    datos: {
      usuarios,
      inmuebles,
      contratos,
      cobros,
      solicitudes,
      visitas,
      encargos,
      estadias,
      preparaciones,
      comisiones,
      insumos,
      avisos: usuario ? await leerAvisos(bd, usuario.id) : [],
      tickets,
      chats,
      canjes: await leer(() => leerCanjes(bd, veTodo ? null : [usuario.id])),
      pruebas: demo ? await leerPruebas(bd) : {},
      config: { c: ctx.config },
    },
  };
}
