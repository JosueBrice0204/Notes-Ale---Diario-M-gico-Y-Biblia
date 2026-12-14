/* ==========================================================================
   Notes Ale — Bloqueo con PIN Local del Dispositivo (Inicial: 121207)
   ========================================================================== */

const AlePin = (() => {
  const PIN_STORAGE_KEY = 'notes_ale_device_pin_v1';
  const DEFAULT_PIN = '121207';

  let entered = '';
  let onUnlockCb = null;
  let unlocked = false;

  function getStoredPin() {
    try {
      const saved = localStorage.getItem(PIN_STORAGE_KEY);
      if (saved && /^\d{4,8}$/.test(saved)) return saved;
    } catch (_) {}
    return DEFAULT_PIN;
  }

  function setStoredPin(newPin) {
    localStorage.setItem(PIN_STORAGE_KEY, String(newPin));
  }

  function updateDots() {
    const targetLen = getStoredPin().length;
    const dotsBox = document.getElementById('pin-dots');
    if (!dotsBox) return;
    const count = Math.max(targetLen, entered.length);
    dotsBox.innerHTML = Array.from({ length: count }, (_, i) => `
      <span class="pin-dot ${i < entered.length ? 'filled' : ''}"></span>
    `).join('');
  }

  function showPinError(msg) {
    const errEl = document.getElementById('pin-error-msg');
    const card = document.getElementById('pin-lock-card');
    if (errEl) errEl.textContent = msg;
    if (card) {
      card.classList.remove('pin-shake');
      void card.offsetWidth;
      card.classList.add('pin-shake');
    }
    entered = '';
    updateDots();
  }

  function tryUnlock() {
    const expected = getStoredPin();
    if (entered === expected) {
      unlocked = true;
      const overlay = document.getElementById('pin-lock-overlay');
      if (overlay) overlay.classList.add('hidden');
      const errEl = document.getElementById('pin-error-msg');
      if (errEl) errEl.textContent = '';
      entered = '';
      if (onUnlockCb) {
        const cb = onUnlockCb;
        onUnlockCb = null;
        cb();
      }
      return true;
    }
    showPinError('PIN incorrecto. Intenta de nuevo.');
    return false;
  }

  function pressDigit(d) {
    const expectedLen = getStoredPin().length;
    if (entered.length >= 8) return;
    entered += String(d);
    const errEl = document.getElementById('pin-error-msg');
    if (errEl) errEl.textContent = '';
    updateDots();
    if (entered.length === expectedLen) {
      setTimeout(() => tryUnlock(), 110);
    }
  }

  function backspace() {
    entered = entered.slice(0, -1);
    updateDots();
  }

  function lockNow() {
    unlocked = false;
    entered = '';
    const overlay = document.getElementById('pin-lock-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      updateDots();
    }
  }

  function init(onFirstUnlock) {
    onUnlockCb = onFirstUnlock;
    const overlay = document.getElementById('pin-lock-overlay');
    if (!overlay) {
      if (onFirstUnlock) onFirstUnlock();
      return;
    }

    updateDots();
    overlay.classList.remove('hidden');

    overlay.querySelectorAll('[data-pin-key]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pinKey;
        if (key === 'back') backspace();
        else if (key === 'ok') tryUnlock();
        else pressDigit(key);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (overlay.classList.contains('hidden')) return;
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        tryUnlock();
      }
    });
  }

  function openChangePinModal(app) {
    app.openModal(`
      <h3 class="card-title" style="margin-bottom:8px;">🔐 Cambiar PIN de este Teléfono</h3>
      <p class="muted" style="font-size:0.84rem; margin-bottom:14px;">
        Tu clave y todo lo que guardes en Notes Ale permanece únicamente en la memoria local de este dispositivo (sin guardarse en la nube ni en otros teléfonos).
      </p>
      <form id="change-pin-form">
        <div class="form-group">
          <label class="form-label" for="cp-current">PIN actual</label>
          <input type="password" inputmode="numeric" id="cp-current" class="input" placeholder="Ingresa tu PIN actual" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="cp-new">Nuevo PIN (4 a 8 números)</label>
            <input type="password" inputmode="numeric" id="cp-new" class="input" minlength="4" maxlength="8" pattern="\\d{4,8}" placeholder="Ej. 240812" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-confirm">Confirmar nuevo PIN</label>
            <input type="password" inputmode="numeric" id="cp-confirm" class="input" minlength="4" maxlength="8" pattern="\\d{4,8}" placeholder="Repite el nuevo PIN" required />
          </div>
        </div>
        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn-outline-magic" id="cp-lock-now">🔒 Bloquear ahora</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-secondary" id="cp-cancel">Cancelar</button>
            <button type="submit" class="btn-primary">Guardar PIN</button>
          </div>
        </div>
      </form>
    `);

    document.getElementById('cp-cancel').onclick = app.closeModal;
    document.getElementById('cp-lock-now').onclick = () => {
      app.closeModal();
      lockNow();
    };
    document.getElementById('change-pin-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const curr = document.getElementById('cp-current').value.trim();
      const next = document.getElementById('cp-new').value.trim();
      const conf = document.getElementById('cp-confirm').value.trim();

      if (curr !== getStoredPin()) {
        app.toast('❌ El PIN actual no coincide');
        return;
      }
      if (!/^\d{4,8}$/.test(next)) {
        app.toast('❌ El nuevo PIN debe tener entre 4 y 8 números');
        return;
      }
      if (next !== conf) {
        app.toast('❌ Los dos campos del nuevo PIN no coinciden');
        return;
      }
      setStoredPin(next);
      app.closeModal();
      app.toast('🔐 PIN actualizado solo en este dispositivo');
    });
  }

  return {
    init,
    lockNow,
    openChangePinModal,
    isUnlocked: () => unlocked
  };
})();
