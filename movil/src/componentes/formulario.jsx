// Campos de formulario. Cada formulario guarda sus valores con useFormulario.
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { pedirFotos } from '../datos/fotos';
import { Acciones, Boton, Foto, Icono, Texto } from './base';
import { LETRA, porTema, useColores } from './tema';

/** const [v, cambia] = useFormulario({ nombre: '' }); <Campo valor={v.nombre} onCambio={cambia('nombre')} /> */
export function useFormulario(inicial) {
  const [valores, setValores] = useState(inicial);
  return [valores, (clave) => (valor) => setValores((v) => ({ ...v, [clave]: valor }))];
}
/** "1.250,50" o "1250.5" -> número */
export const aNumero = (texto) => {
  const t = String(texto ?? '').trim();
  return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t) || 0;
};
/** Lanza un error legible si falta un dato. Boton lo muestra. */
export const exigir = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje);
};

const TECLADO = { entero: 'number-pad', monto: 'decimal-pad', correo: 'email-address' };
export function Campo({ etiqueta, valor, onCambio, tipo = 'texto', maximo, largo, ayuda, ...resto }) {
  const C = useColores();
  const e = estilos(C);
  const [activo, setActivo] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Texto peso={600} tam={14}>
        {etiqueta}
      </Texto>
      <TextInput
        value={String(valor ?? '')}
        onChangeText={onCambio}
        onFocus={() => setActivo(true)}
        onBlur={() => setActivo(false)}
        accessibilityLabel={etiqueta}
        maxLength={maximo}
        multiline={largo}
        keyboardType={TECLADO[tipo]}
        secureTextEntry={tipo === 'clave'}
        autoCapitalize={tipo === 'texto' ? 'sentences' : 'none'}
        placeholderTextColor={C.gris}
        style={[e.campo, activo && { borderColor: C.pri }, largo && { minHeight: 96, textAlignVertical: 'top' }]}
        {...resto}
      />
      {ayuda && (
        <Texto tam={14} color={C.gris}>
          {ayuda}
        </Texto>
      )}
    </View>
  );
}

/** Elegir una opción: [[valor, texto]]. */
export const Opciones = ({ etiqueta, opciones, valor, onCambio }) => (
  <View style={{ gap: 8 }}>
    {etiqueta && (
      <Texto peso={600} tam={14}>
        {etiqueta}
      </Texto>
    )}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      {opciones.map(([v, t]) => (
        <Ficha key={String(v)} texto={t} activa={v === valor} onPress={() => onCambio(v)} rol="radio" />
      ))}
    </View>
  </View>
);
export function Ficha({ texto, activa, onPress, rol = 'button', icono }) {
  const C = useColores();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={rol}
      aria-checked={rol === 'button' ? undefined : activa}
      accessibilityState={rol === 'button' ? { selected: activa } : { checked: activa }}
      style={[estilos(C).ficha, activa && { backgroundColor: C.pri, borderColor: C.pri }]}
    >
      {icono && <Icono nombre={icono} tam={16} color={activa ? C.priT : C.pri} />}
      <Texto tam={14} peso={600} color={activa ? C.priT : C.tinta}>
        {texto}
      </Texto>
    </Pressable>
  );
}

/** Fotos ya subidas, con cámara y galería. onCambio recibe la lista nueva y puede devolver una promesa. */
export function Fotos({ fotos, onCambio, maximo }) {
  const agregar = (origen) => async () => {
    const nuevas = await pedirFotos(origen, maximo - fotos.length);
    if (nuevas.length) await onCambio([...fotos, ...nuevas]);
  };
  return (
    <View style={{ gap: 12 }}>
      {fotos.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {fotos.map((f, i) => (
            <View key={f}>
              <Foto foto={f} etiqueta={`Foto ${i + 1}`} style={{ width: 96, height: 96, borderRadius: 12 }} />
              <View style={{ position: 'absolute', top: 2, right: 2 }}>
                <Quitar etiqueta={`Quitar foto ${i + 1}`} onPress={() => onCambio(fotos.filter((x) => x !== f))} />
              </View>
            </View>
          ))}
        </View>
      )}
      {fotos.length < maximo && (
        <Acciones>
          <Boton tipo="sec" icono="camera" texto="Tomar foto" onPress={agregar('camara')} />
          <Boton tipo="sec" icono="plus" texto="Galería" onPress={agregar('galeria')} />
        </Acciones>
      )}
    </View>
  );
}
const Quitar = ({ etiqueta, onPress }) => (
  <Pressable
    onPress={onPress}
    hitSlop={8}
    accessibilityRole="button"
    accessibilityLabel={etiqueta}
    style={{ backgroundColor: 'rgba(16, 39, 46, 0.8)', borderRadius: 16, padding: 8 }}
  >
    <Icono nombre="x" tam={16} color="#fff" />
  </Pressable>
);

const estilos = porTema((C) => ({
  campo: {
    borderWidth: 1,
    borderColor: C.borde,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: LETRA[400],
    color: C.tinta,
    backgroundColor: C.campo,
  },
  ficha: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: C.sup,
    borderWidth: 1,
    borderColor: C.borde,
    justifyContent: 'center',
  },
}));
