// Entrar, crear cuenta o, en la demo, elegir un perfil de prueba
import { pendientes } from '@alquiler360/compartido/tareas.js';
import { NOMBRE_ROL } from '@alquiler360/compartido/catalogos.js';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Boton, Foto, Gris, Icono, Linea, Nota, Panel, Pantalla, Texto, Titulo } from '../componentes/base';
import { Campo, Opciones, aNumero, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';

const CASA = { inquilino: '/alquileres' };
/** Entra y abre la primera pantalla del perfil. */
function useEntrar() {
  const { entrar } = useMisDatos();
  const { aviso } = useHoja();
  return async (ruta, cuerpo, saludo) => {
    const rol = await entrar(ruta, cuerpo);
    router.replace(CASA[rol] || '/');
    if (saludo) aviso(saludo);
  };
}

export function Acceso() {
  const { d, demo } = useMisDatos();
  const destacado = Object.values(d.inmuebles)
    .filter((p) => p.estado === 'publicado' && p.verificado)
    .sort((a, b) => b.nota - a.nota)[0];
  const [nueva, setNueva] = useState(false);
  return (
    <Pantalla>
      <View style={{ justifyContent: 'flex-end', minHeight: 256, padding: 24, gap: 8, borderRadius: 24 }}>
        <Foto foto={destacado?.fotos[0]} luz="m" style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} />
        <View style={[StyleSheet.absoluteFill, { borderRadius: 24, backgroundColor: 'rgba(6, 34, 43, 0.68)' }]} />
        <View>
          <Icono nombre="house" color="#ff7a59" tam={32} />
        </View>
        <Texto peso={700} tam={28} color="#fff" accessibilityRole="header">
          ALQUILER 360
        </Texto>
        <Texto color="#fff">Alquila por días, semanas o meses, y administra tus inmuebles desde el celular.</Texto>
      </View>
      {demo ? <PerfilesDemo /> : nueva ? <Registro volver={() => setNueva(false)} /> : <Ingreso crear={() => setNueva(true)} />}
      <Boton tipo="txt" texto="Ver inmuebles sin entrar" onPress={() => router.navigate('/explorar')} />
    </Pantalla>
  );
}

function Ingreso({ crear }) {
  const entrar = useEntrar();
  const [v, cambia] = useFormulario({ correo: '', clave: '' });
  return (
    <Panel>
      <Titulo>Entrar</Titulo>
      <Campo etiqueta="Correo" tipo="correo" valor={v.correo} onCambio={cambia('correo')} autoComplete="email" />
      <Campo etiqueta="Clave" tipo="clave" valor={v.clave} onCambio={cambia('clave')} autoComplete="current-password" />
      <Boton
        texto="Entrar"
        onPress={async () => {
          exigir(v.correo.trim() && v.clave, 'Escribe tu correo y tu clave.');
          await entrar('/acceso/ingresar', v, 'Entraste a tu cuenta.');
        }}
      />
      <Boton tipo="sec" texto="Crear una cuenta" onPress={crear} />
      <Gris>¿Olvidaste tu clave? Pide una temporal a Administración y cámbiala al entrar.</Gris>
    </Panel>
  );
}

function Registro({ volver }) {
  const entrar = useEntrar();
  const [v, cambia] = useFormulario({ rol: 'inquilino', nombre: '', correo: '', clave: '', oficio: '', ingreso: '' });
  return (
    <Panel>
      <Titulo>Crear una cuenta</Titulo>
      <Opciones
        etiqueta="Quiero"
        valor={v.rol}
        onCambio={cambia('rol')}
        opciones={[
          ['inquilino', 'Alquilar un lugar'],
          ['propietario', 'Ofrecer mi inmueble'],
          ['gestor', 'Gestionar inmuebles de otros y ganar comisión'],
        ]}
      />
      <Campo etiqueta="Nombre completo" valor={v.nombre} onCambio={cambia('nombre')} maximo={80} autoComplete="name" autoCapitalize="words" />
      <Campo etiqueta="Correo" tipo="correo" valor={v.correo} onCambio={cambia('correo')} maximo={120} autoComplete="email" />
      <Campo etiqueta="Clave (8 caracteres o más)" tipo="clave" valor={v.clave} onCambio={cambia('clave')} autoComplete="new-password" />
      {v.rol === 'inquilino' && (
        <>
          <Campo etiqueta="Ocupación" valor={v.oficio} onCambio={cambia('oficio')} maximo={60} />
          <Campo
            etiqueta="Ingreso mensual (Bs)"
            tipo="monto"
            valor={v.ingreso}
            onCambio={cambia('ingreso')}
            ayuda="Solo lo ven el propietario al que envíes una solicitud, su gestor y Administración."
          />
        </>
      )}
      <Boton
        texto="Crear cuenta"
        onPress={async () => {
          exigir(v.nombre.trim(), 'Escribe tu nombre completo.');
          exigir(/^\S+@\S+\.\S+$/.test(v.correo.trim()), 'Revisa tu correo.');
          exigir(v.clave.length >= 8, 'La clave necesita 8 caracteres o más.');
          await entrar('/acceso/registrarse', { ...v, correo: v.correo.trim(), ingreso: aNumero(v.ingreso) }, 'Tu cuenta está lista.');
        }}
      />
      <Boton tipo="txt" texto="Ya tengo cuenta" onPress={volver} />
    </Panel>
  );
}

const ORDEN = ['inquilino', 'propietario', 'gestor', 'admin'];
export function PerfilesDemo() {
  const { d, yo, hoy, pagosSimulados } = useMisDatos();
  const { cerrar } = useHoja();
  const entrar = useEntrar();
  const [rol, setRol] = useState('inquilino');
  const [entrando, setEntrando] = useState('');
  const { aviso } = useHoja();
  const personas = Object.values(d.usuarios)
    .filter((u) => u.rol === rol)
    .map((u) => ({ u, p: pendientes(d, u.id, hoy, { pagosSimulados }) }))
    .sort((a, b) => b.p.filter((x) => x.u).length - a.p.filter((x) => x.u).length || b.p.length - a.p.length);
  const elegir = async (id) => {
    if (entrando) return;
    setEntrando(id);
    try {
      await entrar('/acceso/perfil-demo', { id });
      cerrar();
    } catch (error) {
      aviso(error.message);
    }
    setEntrando('');
  };
  return (
    <>
      <Titulo>Elige un perfil de prueba</Titulo>
      <Nota>Son personas ficticias y no hay contraseñas.</Nota>
      <Opciones valor={rol} onCambio={setRol} opciones={ORDEN.map((r) => [r, NOMBRE_ROL[r]])} />
      <View style={{ gap: 12 }}>
        {personas.map(({ u, p }) => (
          <PersonaDemo
            key={u.id}
            u={u}
            texto={entrando === u.id ? 'Entrando...' : u.id === yo ? 'Es tu perfil actual' : p[0]?.t || 'Sin pendientes'}
            onPress={() => elegir(u.id)}
          />
        ))}
      </View>
    </>
  );
}
const PersonaDemo = ({ u, texto, onPress }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Avatar nombre={u.nombre} />
    <View style={{ flex: 1 }}>
      <Linea titulo={u.nombre} texto={texto} onPress={onPress} />
    </View>
  </View>
);
