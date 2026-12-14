/* ==========================================================================
   Notes Ale — Notificaciones Programadas (Web + Nativo Android Capacitor)
   ========================================================================== */

const AleNotifications = (() => {
  const CHANNEL_ID = 'notes-ale-alarms';
  const ACTION_TYPE_ID = 'ACTIVITY_CHECK';

  function isNativeCap() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications);
  }

  function hashIntId(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h % 2000000000) + 1;
  }

  async function init(onActionCallback) {
    // 1. Nativo Android (Capacitor LocalNotifications)
    if (isNativeCap()) {
      const LN = window.Capacitor.Plugins.LocalNotifications;
      try {
        await LN.requestPermissions();
        await LN.createChannel({
          id: CHANNEL_ID,
          name: 'Alarmas y Actividades Notes Ale',
          description: 'Avisos de alarmas, tareas y eventos importantes',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        await LN.registerActionTypes({
          types: [{
            id: ACTION_TYPE_ID,
            actions: [
              { id: 'done', title: '✅ Sí, cumplida' },
              { id: 'snooze', title: '⏰ Posponer 5 min' }
            ]
          }]
        });
        LN.addListener('localNotificationActionPerformed', (ev) => {
          const extra = (ev.notification && ev.notification.extra) || {};
          if (onActionCallback) {
            onActionCallback(ev.actionId, extra);
          }
        });
      } catch (e) {
        console.warn('Capacitor LocalNotifications init:', e);
      }
    }

    // 2. Mensajes desde Service Worker (PWA Web)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'NOTIFICATION_ACTION' && onActionCallback) {
          onActionCallback(event.data.action, event.data.extra || {});
        }
      });
    }
  }

  async function requestPermission() {
    if (isNativeCap()) {
      const LN = window.Capacitor.Plugins.LocalNotifications;
      const res = await LN.requestPermissions();
      return res.display === 'granted';
    }
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      return perm === 'granted';
    }
    return false;
  }

  async function showNow(title, body, extra = {}) {
    if (isNativeCap()) {
      const LN = window.Capacitor.Plugins.LocalNotifications;
      try {
        await LN.schedule({
          notifications: [{
            id: hashIntId((extra.id || title) + Date.now()),
            title,
            body,
            channelId: CHANNEL_ID,
            actionTypeId: ACTION_TYPE_ID,
            extra,
            schedule: { at: new Date(Date.now() + 250) }
          }]
        });
        return;
      } catch (_) {}
    }

    if ('serviceWorker' in navigator && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: './assets/icons/icon-192.png',
            badge: './assets/icons/icon-192.png',
            vibrate: [300, 150, 300, 150, 400],
            requireInteraction: true,
            data: extra,
            actions: [
              { action: 'done', title: '✅ Sí, cumplida' },
              { action: 'snooze', title: '⏰ Posponer 5 min' }
            ]
          });
          return;
        }
      } catch (_) {}
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: './assets/icons/icon-192.png' });
    }
  }

  function parseDateTime(dateISO, hhmm) {
    if (!dateISO || !hhmm) return null;
    const [y, m, d] = dateISO.split('-').map(Number);
    const [hh, mm] = hhmm.split(':').map(Number);
    if (!y || !m || !d || isNaN(hh) || isNaN(mm)) return null;
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }

  // Sincroniza todas las alarmas, eventos con aviso y tareas con hora en Android nativo
  async function syncAllSchedules(state) {
    if (!isNativeCap()) return;
    const LN = window.Capacitor.Plugins.LocalNotifications;
    try {
      const pending = await LN.getPending();
      if (pending && pending.notifications && pending.notifications.length > 0) {
        await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
      }

      const toSchedule = [];
      const nowMs = Date.now();

      // Alarmas y recordatorios
      (state.alarms || []).forEach(alm => {
        if (!alm.enabled) return;
        const [hh, mm] = (alm.time || '08:00').split(':').map(Number);
        if (alm.days && alm.days.length > 0) {
          alm.days.forEach(wd => {
            // Capacitor weekday: 1=Domingo .. 7=Sábado
            toSchedule.push({
              id: hashIntId(`${alm.id}-wd-${wd}`),
              title: `🦉 ${alm.title}`,
              body: alm.note || `Recordatorio programado (${alm.time})`,
              channelId: CHANNEL_ID,
              actionTypeId: ACTION_TYPE_ID,
              extra: { kind: 'alarm', id: alm.id, title: alm.title, time: alm.time },
              schedule: { on: { weekday: wd + 1, hour: hh, minute: mm }, repeats: true, allowWhileIdle: true }
            });
          });
        } else {
          const dt = parseDateTime(alm.date || AleDB.todayISO(), alm.time);
          if (dt && dt.getTime() > nowMs) {
            toSchedule.push({
              id: hashIntId(alm.id),
              title: `🦉 ${alm.title}`,
              body: alm.note || `Hora programada: ${alm.time}`,
              channelId: CHANNEL_ID,
              actionTypeId: ACTION_TYPE_ID,
              extra: { kind: 'alarm', id: alm.id, title: alm.title, time: alm.time },
              schedule: { at: dt, allowWhileIdle: true }
            });
          }
        }
      });

      // Eventos del calendario con hora
      (state.events || []).forEach(ev => {
        if (!ev.notify || !ev.time || ev.completed) return;
        const dt = parseDateTime(ev.date, ev.time);
        if (dt && dt.getTime() > nowMs) {
          toSchedule.push({
            id: hashIntId(ev.id),
            title: `🗓️ Evento: ${ev.title}`,
            body: ev.notes || `Programado para las ${ev.time}. ¿Cumpliste con este evento?`,
            channelId: CHANNEL_ID,
            actionTypeId: ACTION_TYPE_ID,
            extra: { kind: 'event', id: ev.id, title: ev.title, time: ev.time },
            schedule: { at: dt, allowWhileIdle: true }
          });
        }
      });

      // Tareas con hora límite
      (state.tasks || []).forEach(t => {
        if (t.done || !t.notify || !t.dueTime || !t.dueDate) return;
        const dt = parseDateTime(t.dueDate, t.dueTime);
        if (dt && dt.getTime() > nowMs) {
          toSchedule.push({
            id: hashIntId(t.id),
            title: `📜 Tarea: ${t.title}`,
            body: `Horario: ${t.dueTime} (${t.level || t.category}). ¿Cumpliste con esta actividad?`,
            channelId: CHANNEL_ID,
            actionTypeId: ACTION_TYPE_ID,
            extra: { kind: 'task', id: t.id, title: t.title, time: t.dueTime },
            schedule: { at: dt, allowWhileIdle: true }
          });
        }
      });

      if (toSchedule.length > 0) {
        await LN.schedule({ notifications: toSchedule });
      }
    } catch (e) {
      console.warn('Error programando notificaciones nativas:', e);
    }
  }

  return {
    init,
    requestPermission,
    showNow,
    syncAllSchedules
  };
})();
