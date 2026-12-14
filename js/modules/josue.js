/* ==========================================================================
   Notes Ale — Sección Josué (Nota Especial de Cumpleaños + Fotos Alejandra y Yo)
   ========================================================================== */

const AleJosue = (() => {
  function openPhotoLightbox(idx, photos, app) {
    let current = idx;

    const renderLightbox = () => {
      const item = photos[current];
      if (!item) return;
      app.openModal(`
        <div style="text-align:center;">
          <img src="${item.src}" alt="Alejandra y Yo (${current + 1})" style="width:100%; max-height:68vh; object-fit:contain; border-radius:14px; background:#0d0614; margin-bottom:12px;" />
          <div class="muted" style="font-size:0.86rem; margin-bottom:12px;">
            📸 Recuerdo ${current + 1} de ${photos.length}
          </div>
          <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-secondary" id="jos-lb-prev" ${current === 0 ? 'disabled' : ''}>◀ Anterior</button>
              <button type="button" class="btn-secondary" id="jos-lb-next" ${current >= photos.length - 1 ? 'disabled' : ''}>Siguiente ▶</button>
            </div>
            <button type="button" class="btn-primary" id="jos-lb-close">Cerrar</button>
          </div>
        </div>
      `);

      document.getElementById('jos-lb-close').onclick = app.closeModal;
      const prevBtn = document.getElementById('jos-lb-prev');
      const nextBtn = document.getElementById('jos-lb-next');
      if (prevBtn) prevBtn.onclick = () => { if (current > 0) { current--; renderLightbox(); } };
      if (nextBtn) nextBtn.onclick = () => { if (current < photos.length - 1) { current++; renderLightbox(); } };
    };

    renderLightbox();
  }

  function render(container, app) {
    const photos = Array.isArray(window.AleJosuePhotos) ? window.AleJosuePhotos : [];

    container.innerHTML = `
      <!-- Carta Especial de Josué -->
      <article class="card parchment-card josue-letter-card" style="margin-bottom:22px;">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">💌 Nota Especial de Josué</h3>
          <span class="tag-badge" style="background:#f8bbd0; color:#880e4f;">🎂 Para ti, amiga</span>
        </div>

        <div class="josue-letter-body">
          <p>
            Feliz Cumpleaños amiga, este año ha sido un poco difícil cierto... Bueno, mira hasta donde has llegado, <strong>ERES FANTÁSTICA</strong>, y quiero que lo sepas. Gracias por escucharme y soportarme; aunque me gustaría verte más seguido, sé que tienes tus propias ocupaciones y lo entiendo, pero ten en cuenta que siempre voy a estar para lo que necesites, y si lo que necesitas no lo tengo, te ayudaré a buscarlo.
          </p>
          <p>
            Siempre recuerda que eres asombrosa y me siento orgulloso de ser amigo de una persona muy talentosa y hermosa. Acuérdate siempre de Dios, Él te ama, ámalo también, y tómate aunque sea 5 min diarios y pídele que se revele, créeme, sí funciona.
          </p>
          <p>
            Sabes, algún día será el último día, y por eso estoy comenzando a valorar las cosas pequeñas, para luego no arrepentirme de no disfrutarlo. Eres muy afortunada por muchas cosas. Ese mensaje lo dejo para que siempre recuerdes lo <strong>GENIAL</strong> que eres, y que para Dios eres muy especial y tiene un propósito muy grande contigo.
          </p>
          <p>
            Cuídate... Te deseo lo mejor todos los años, gracias por cada momento vivido; lo disfruté y si llegan a venir más, lo seguiré disfrutando, y si no, no me arrepiento de conocerte y de haber elegido pasar esos momentos contigo.
          </p>

          <div class="josue-verses-box">
            <p class="josue-verse-item">
              <strong>Y te dedico Miqueas 7:8-10:</strong><br />
              <em>“Tú, enemiga mía, no te alegres de mí, porque aunque caí, me levantaré; aunque more en tinieblas, Jehová será mi luz. La ira de Jehová soportaré, porque pequé contra él, hasta que juzgue mi causa y haga mi justicia; él me sacará a luz; veré su justicia. Y mi enemiga lo verá, y la cubrirá vergüenza; la que me decía: ¿Dónde está Jehová tu Dios? Mis ojos la verán; ahora será hollada como lodo de las calles.”</em>
            </p>
            <p class="josue-verse-item">
              <strong>Y también 1 Juan 1:9:</strong><br />
              <em>“Si confesamos nuestros pecados, él es fiel y justo para perdonar nuestros pecados, y limpiarnos de toda maldad.”</em>
            </p>
            <p class="josue-verse-item">
              <strong>Y por último Jeremías 29:11-14:</strong><br />
              <em>“Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis. Entonces me invocaréis, y vendréis y oraréis a mí, y yo os oiré; y me buscaréis y me hallaréis, porque me buscaréis de todo vuestro corazón. Y seré hallado por vosotros, dice Jehová, y haré volver vuestra cautividad, y os reuniré de todas las naciones y de todos los lugares adonde os arrojé, dice Jehová; y os haré volver al lugar de donde os hice llevar.”</em>
            </p>
          </div>

          <p class="josue-pd">
            <strong>PD:</strong> Espero que un día de estos me lleves torta. TQM, espero que Dios permita que nos volvamos a ver...
          </p>
        </div>
      </article>

      <!-- Fotos de Alejandra y Yo -->
      <section class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">📸 Alejandra y Yo (${photos.length} recuerdos)</h3>
          <span class="muted" style="font-size:0.84rem;">Toca cualquier foto para verla en grande</span>
        </div>

        ${photos.length === 0 ? '<p class="muted">No se encontraron fotos en esta sección.</p>' : `
          <div class="photo-grid josue-photo-grid">
            ${photos.map((p, idx) => `
              <div class="photo-card josue-photo-card" data-jidx="${idx}">
                <img src="${p.src}" alt="Alejandra y Yo — Recuerdo ${idx + 1}" loading="lazy" />
                <div class="photo-card-body">
                  <strong style="font-size:0.86rem;">✨ Recuerdo #${idx + 1}</strong>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    `;

    container.querySelectorAll('.josue-photo-card').forEach(card => {
      card.addEventListener('click', () => {
        openPhotoLightbox(Number(card.dataset.jidx), photos, app);
      });
    });
  }

  return { render };
})();
