import { rpc, contactForm, busy, toast, copy, $, esc } from './lib.js';
const app = $('#app'), token = location.hash.slice(1);
(async () => {
  let p; try { p = token && await rpc('partner_load', { p_token: token }) } catch { app.innerHTML = '<main class="wrap center"><p>Нет связи. Обновите страницу.</p></main>'; return }
  if (!p) { app.innerHTML = '<main class="wrap center"><h1>Ссылка не работает</h1><p>Попросите администратора прислать новую ссылку.</p></main>'; return }
  const link = `${location.origin}/${p.slug}`;
  app.innerHTML = `<main class="wrap"><h1>Моя страница</h1><p class="lead">Заполните данные и нажмите «Сохранить». Эту ссылку никому не пересылайте: по ней можно изменить вашу страницу.</p>
  <div class="panel"><b>Ссылка для клиентов</b><p class="mono">${esc(link)}</p><div class="row"><button class="btn ghost" id="c">Скопировать</button><a class="btn ghost" href="/${p.slug}" target="_blank">Открыть</a></div></div>
  <form class="panel"><div class="cf"></div><div class="save"><button class="btn">Сохранить</button></div></form></main>`;
  $('#c').onclick = () => copy(link); const get = contactForm($('.cf'), p);
  $('form').onsubmit = e => { e.preventDefault(); busy($('.save .btn'), async () => { const d = get(); if (!await rpc('partner_save', { p_token: token, p_name: d.name, p_photo: d.photo, p_info: d.info })) throw new Error('Ссылка больше не работает.'); toast('Сохранено') }) };
})();
