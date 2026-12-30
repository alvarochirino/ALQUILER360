// Notificaciones al teléfono. El servidor las envía por el servicio de Expo (docs/7-APP-MOVIL.md).
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { pedir } from './api';
import { abrirRuta } from './rutas';
import { useTienda } from './tienda';

const enCelular = Platform.OS !== 'web';
const CANAL = 'general'; // el mismo nombre que usa backend/src/servicios/push.js

if (enCelular)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });

/** Pide permiso y registra el teléfono a nombre de quien entró. Devuelve '' o el motivo por el que no se pudo. */
export async function activarNotificaciones() {
  if (!enCelular) return 'Las notificaciones funcionan en el celular.';
  if (isRunningInExpoGo()) return 'En Expo Go no llegan notificaciones: instala el APK de la app.';
  if (!Device.isDevice) return 'Las notificaciones funcionan en un celular real.';
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- el linter no ve lo que la librería reexporta
    const importance = Notifications.AndroidImportance.HIGH;
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Avisos de alquiler', importance, lightColor: '#ff7a59' });
  }
  let permiso = await Notifications.getPermissionsAsync();
  if (!permiso.granted && permiso.canAskAgain) permiso = await Notifications.requestPermissionsAsync();
  if (!permiso.granted) return 'Las notificaciones están apagadas. Actívalas en los ajustes del teléfono.';
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return 'Esta versión de la app se compiló sin un proyecto de Expo.';
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await pedir('PUT', '/dispositivos', { token: data, plataforma: Platform.OS });
    return '';
  } catch (error) {
    console.warn('Notificaciones:', error.message);
    return 'No se pudieron activar las notificaciones. Se intentará al volver a abrir la app.';
  }
}

/** Registra el teléfono al entrar, actualiza los datos cuando llega un aviso y abre su pantalla al tocarlo. */
export function useNotificaciones() {
  const { yo, listo, refrescar } = useTienda();
  useEffect(() => {
    if (enCelular && yo) activarNotificaciones();
  }, [yo]);
  useEffect(() => {
    if (!enCelular || !listo) return;
    const abrir = (respuesta) => {
      if (!respuesta) return;
      refrescar();
      abrirRuta(respuesta.notification.request.content.data?.ruta);
      Notifications.clearLastNotificationResponse();
    };
    abrir(Notifications.getLastNotificationResponse()); // la app estaba cerrada y se abrió desde el aviso
    const llega = Notifications.addNotificationReceivedListener(() => refrescar());
    const toca = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => {
      llega.remove();
      toca.remove();
    };
  }, [listo, refrescar]);
}
