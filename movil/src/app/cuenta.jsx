// Datos personales y clave
import { Boton, Gris, Panel, Pantalla } from '../componentes/base';
import { Campo, aNumero, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { pedir } from '../datos/api';
import { useMisDatos } from '../datos/consultas';
import { SoloRol } from '../partes/permisos';

function Cuenta() {
  const { rol, persona, enviar } = useMisDatos();
  const { aviso } = useHoja();
  const [v, cambia] = useFormulario({ nombre: persona.nombre, oficio: persona.oficio || '', ingreso: String(persona.ingreso || '') });
  const [c, cambiaClave] = useFormulario({ actual: '', nueva: '' });
  return (
    <Pantalla>
      <Panel titulo="Mis datos">
        <Campo etiqueta="Nombre completo" valor={v.nombre} onCambio={cambia('nombre')} maximo={80} autoCapitalize="words" />
        {rol === 'inquilino' && <Campo etiqueta="Ocupación" valor={v.oficio} onCambio={cambia('oficio')} maximo={60} />}
        {rol === 'inquilino' && <Campo etiqueta="Ingreso mensual (Bs)" tipo="monto" valor={v.ingreso} onCambio={cambia('ingreso')} />}
        <Gris>
          {persona.verif ? 'Identidad verificada. Si cambias tu nombre se vuelve a verificar.' : 'Identidad por verificar: el equipo te contactará.'}
        </Gris>
        <Boton
          texto="Guardar mis datos"
          onPress={async () => {
            exigir(v.nombre.trim(), 'Escribe tu nombre completo.');
            await enviar('PUT', '/acceso/perfil', { nombre: v.nombre, oficio: v.oficio, ingreso: aNumero(v.ingreso) });
            aviso('Tus datos quedaron guardados.');
          }}
        />
      </Panel>
      <Panel titulo="Cambiar mi clave">
        <Campo etiqueta="Clave actual" tipo="clave" valor={c.actual} onCambio={cambiaClave('actual')} autoComplete="current-password" />
        <Campo etiqueta="Clave nueva (8 caracteres o más)" tipo="clave" valor={c.nueva} onCambio={cambiaClave('nueva')} autoComplete="new-password" />
        <Boton
          texto="Cambiar clave"
          onPress={async () => {
            exigir(c.nueva.length >= 8, 'La clave nueva necesita 8 caracteres o más.');
            await pedir('POST', '/acceso/clave', c);
            cambiaClave('actual')('');
            cambiaClave('nueva')('');
            aviso('Clave cambiada. Cerramos tus otras sesiones.');
          }}
        />
      </Panel>
    </Pantalla>
  );
}
export default SoloRol(['inquilino', 'propietario', 'gestor'], Cuenta);
