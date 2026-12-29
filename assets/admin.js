import { db, api, auth, rpc, upload, shrink, setSession, signOut, user, esc, href, embed, icon, ICONS, contactForm, themeBtn, busy, toast, copy, msg, $, $$ } from './lib.js';
const app = $('#app'); let dirty = false, dead = 0;
const go = h => { dirty = false; location.hash === h ? route() : location.hash = h };
const ask = () => !dirty || confirm('Есть несохранённые изменения. Уйти без сохранения?');
addEventListener('beforeunload', e => { if (dirty) e.preventDefault() });
const page = (tab, html) => { app.innerHTML = `<header><div class="hw"><nav class="tabs" aria-label="Разделы">${[['folders', 'Папки'], ['partners', 'Партнёры'], ['settings', 'Настройки']].map(([k, n]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="hr"><a href="/" target="_blank">Сайт</a>${themeBtn}</div></div></header><main class="wrap">${html}</main>`; scrollTo(0, 0) };

// ---------- Вход ----------
function login(mode = 'in', email = '') {
  const M = { in: ['Вход', 'Войти'], up: ['Первый вход', 'Создать пароль'], re: ['Забыли пароль?', 'Прислать письмо'] }[mode];
  app.innerHTML = `<main class="wrap" style="max-width:440px"><h1>${M[0]}</h1><p class="lead">${mode === 'up' ? 'Введите почту администратора и придумайте пароль. На почту придёт письмо для подтверждения.' : mode === 're' ? 'Пришлём ссылку для нового пароля.' : 'Админ-панель X AURA GLOBAL'}</p>
  <form class="panel"><label>Почта<input name="e" type="email" required autocomplete="username" value="${esc(email)}"></label>${mode === 're' ? '' : `<label>Пароль${mode === 'up' ? '<small>Не короче 8 знаков</small>' : ''}<input name="p" type="password" required minlength="8" autocomplete="${mode === 'up' ? 'new' : 'current'}-password"></label>`}<p><button class="btn">${M[1]}</button></p></form>
  ${mode === 'in' ? '<button class="lnk" data-m="up">Первый вход: создать пароль</button><br><button class="lnk" data-m="re">Забыли пароль?</button>' : '<button class="lnk" data-m="in">← Назад ко входу</button>'}</main>`;
  $$('[data-m]').forEach(b => b.onclick = () => login(b.dataset.m, $('[name=e]').value));
  const back = '?redirect_to=' + encodeURIComponent(location.origin + '/admin');
  $('form').onsubmit = e => { e.preventDefault(); const f = e.target, em = f.e.value.trim(); busy($('form .btn'), async () => {
    try {
      if (mode === 're') { await auth('recover' + back, { email: em }); login('in', em); return toast('Если почта есть в системе, письмо уже отправлено') }
      if (mode === 'up') { const d = await auth('signup' + back, { email: em, password: f.p.value }); if (!d.access_token) { login('in', em); return toast('Проверьте почту и нажмите ссылку в письме, потом войдите') } setSession(d) }
      else setSession(await auth('token?grant_type=password', { email: em, password: f.p.value }));
    } catch (x) { throw x.code === 'invalid_credentials' ? new Error('Неверная почта или пароль.') : x.code === 'email_not_confirmed' ? new Error('Сначала нажмите ссылку в письме, которое пришло на почту.') : x }
    start();
  }) };
}
function newPass() {
  app.innerHTML = `<main class="wrap" style="max-width:440px"><h1>Новый пароль</h1><form class="panel"><label>Пароль<small>Не короче 8 знаков</small><input name="p" type="password" minlength="8" required autocomplete="new-password"></label><p><button class="btn">Сохранить</button></p></form></main>`;
  $('form').onsubmit = e => { e.preventDefault(); busy($('.btn'), async () => { await api('/auth/v1/user', { method: 'PUT', body: { password: e.target.p.value } }); toast('Пароль сохранён'); start() }) };
}
async function start() {
  if (!user()) return login();
  try { if (!await rpc('am_admin')) { const m = user()?.email; signOut(); login(); return toast(`У почты ${m || ''} нет прав администратора`, true) } } catch (e) { if (!user()) return login(); app.innerHTML = `<main class="wrap center"><p>${esc(msg(e))}</p><button class="btn">Повторить</button></main>`; $('.btn').onclick = start; return }
  route();
}
let last = '';
addEventListener('hashchange', () => { if (location.hash === last) return; if (!ask()) { history.replaceState(0, '', last || '#folders'); return } dirty = false; route() });
async function route() {
  if (!user()) return login();
  last = location.hash; const me = ++dead, [k, id] = location.hash.slice(1).split('/');
  try { await ({ folder: folder, item: item, partners, partner, settings }[k] || foldersPage)(id && decodeURIComponent(id), () => me === dead) } catch (e) { if (me === dead) { console.error(e); toast(msg(e), true); if (!user()) login() } }
}

// ---------- Списки ----------
const thumb = (o, ic) => o.photos?.[0] ? `<img src="${esc(href(o.photos[0]))}" alt="" loading="lazy">` : `<span class="sq">${icon(ic)}</span>`;
const lines = (a, kind, ic) => a.map((o, i) => `<div class="li ${o.visible ? '' : 'off'}" data-i="${i}"><a href="#${kind}/${encodeURIComponent(o.id)}">${thumb(o, ic || o.icon)}<span>${esc(o.title_ru || o.title_kk || 'Без названия')}<small>${[!o.visible && 'Скрыто', !o.title_kk && 'Нет казахского'].filter(Boolean).join(' · ')}</small></span></a><button class="x" data-up aria-label="Поднять выше" ${i ? '' : 'disabled'}>↑</button><button class="x" data-dn aria-label="Опустить ниже" ${i < a.length - 1 ? '' : 'disabled'}>↓</button></div>`).join('');
function sorter(el, a, table, redraw) {
  el.onclick = e => { const b = e.target.closest('[data-up],[data-dn]'); if (!b) return; const i = +b.closest('.li').dataset.i, j = 'up' in b.dataset ? i - 1 : i + 1; busy(b, async () => { [a[i], a[j]] = [a[j], a[i]]; for (let n = 0; n < a.length; n++) if (a[n].sort !== n) { await db.update(table, a[n].id, { sort: n }); a[n].sort = n } redraw() }) };
}
const next = a => a.reduce((m, x) => Math.max(m, x.sort + 1), 0);
async function foldersPage(_, ok) {
  const a = await db.list('folders', 'select=id,sort,icon,visible,title_ru,title_kk,photos&order=sort,id'); if (!ok()) return;
  const draw = () => { page('folders', `<h1>Папки</h1><p class="lead">Всё, что вы меняете здесь, сразу видно на сайтах всех партнёров.</p><div id="l">${lines(a, 'folder')}</div><p><button class="btn" id="add">+ Добавить папку</button></p>`); sorter($('#l'), a, 'folders', draw); $('#add').onclick = e => busy(e.target, async () => { const [n] = await db.insert('folders', { title_ru: 'Новая папка', visible: false, sort: next(a) }); go('#folder/' + n.id) }) }; draw();
}

// ---------- Редактор папки и карточки ----------
function editor(el, o, isFolder, after) {
  const st = { photos: [...o.photos || []], videos: [...o.videos || []], files: [...o.files || []], icon: o.icon };
  const lang = l => `<div data-l="${l}" ${l === 'kk' ? 'hidden' : ''}><label>Название<input name="title_${l}" maxlength="150" value="${esc(o['title_' + l])}"></label><label>Коротко<small>Одна строка под названием</small><input name="short_${l}" maxlength="250" value="${esc(o['short_' + l])}"></label><label>Подробное описание<small>Можно длинный текст. Строка с ## в начале станет заголовком, с «-» станет пунктом списка.</small><textarea name="body_${l}" rows="${isFolder ? 5 : 12}">${esc(o['body_' + l])}</textarea></label><label>Примечание внизу<textarea name="note_${l}" rows="3">${esc(o['note_' + l])}</textarea></label></div>`;
  el.innerHTML = `<form class="panel"><div class="seg"><button type="button" data-s="ru" aria-pressed="true">Русский</button><button type="button" data-s="kk" aria-pressed="false">Қазақша</button></div>${lang('ru')}${lang('kk')}
  <fieldset><legend>Фото</legend><div class="th"></div><label class="btn ghost">+ Добавить фото<input type="file" accept="image/*" multiple data-up="photos"></label></fieldset>
  <fieldset><legend>Видео</legend><small>Лучше вставить ссылку YouTube: так видео не займёт место. Файл можно до 50 МБ.</small><div class="vv"></div><input id="vu" placeholder="Ссылка на видео" aria-label="Ссылка на видео"><p class="row"><button type="button" class="btn ghost" id="va">+ Добавить ссылку</button><label class="btn ghost">Загрузить файл<input type="file" accept="video/mp4,video/webm,video/quicktime" data-up="videos"></label></p></fieldset>
  <fieldset><legend>Документы PDF</legend><div class="ff"></div><label class="btn ghost">+ Добавить PDF<input type="file" accept="application/pdf" multiple data-up="files"></label></fieldset>
  ${isFolder ? `<fieldset><legend>Значок</legend><div class="icons">${Object.keys(ICONS).map(k => `<button type="button" data-ic="${k}" aria-label="${k}" aria-pressed="${k === o.icon}">${icon(k)}</button>`).join('')}</div></fieldset>` : ''}
  <label class="chk"><input type="checkbox" name="visible" ${o.visible ? 'checked' : ''}>Показывать на сайте</label><div class="save"><button class="btn">Сохранить</button></div></form>`;
  const f = $('form', el), drop = (k, i) => { st[k].splice(i, 1); dirty = true; media() };
  const media = () => {
    $('.th', f).innerHTML = st.photos.map((u, i) => `<div><img src="${esc(href(u))}" alt="Фото ${i + 1}"><button type="button" class="x" data-d="photos" data-i="${i}" aria-label="Удалить фото ${i + 1}">✕</button>${i ? `<button type="button" class="first" data-first="${i}">На обложку</button>` : ''}</div>`).join('');
    $('.vv', f).innerHTML = st.videos.map((u, i) => `<div class="vl"><span>${embed(u)?.file ? 'Видеофайл ' + (i + 1) : esc(u)}</span><button type="button" class="x" data-d="videos" data-i="${i}" aria-label="Удалить видео">✕</button></div>`).join('');
    $('.ff', f).innerHTML = st.files.map((d, i) => `<div class="vl"><input data-ft="${i}" aria-label="Название документа" value="${esc(d.t)}"><button type="button" class="x" data-d="files" data-i="${i}" aria-label="Удалить документ">✕</button></div>`).join('');
  }; media();
  const addV = () => { const v = $('#vu', f).value.trim(); if (!v) return true; if (!href(v) || !embed(v)) { toast('Проверьте ссылку на видео', true); return false } st.videos.push(href(v)); $('#vu', f).value = ''; dirty = true; media(); return true };
  f.addEventListener('input', e => { if (e.target.dataset.ft) st.files[e.target.dataset.ft].t = e.target.value; if (e.target.type !== 'file') dirty = true });
  f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.s) { $$('[data-l]', f).forEach(x => x.hidden = x.dataset.l !== d.s); $$('[data-s]', f).forEach(x => x.setAttribute('aria-pressed', x === b)) } else if (d.d) drop(d.d, +d.i); else if (d.first) { st.photos.unshift(st.photos.splice(+d.first, 1)[0]); dirty = true; media() } else if (d.ic) { st.icon = d.ic; dirty = true; $$('[data-ic]', f).forEach(x => x.setAttribute('aria-pressed', x === b)) } else if (b.id === 'va') addV() });
  $$('[data-up]', f).forEach(inp => inp.onchange = async () => { const fs = [...inp.files], k = inp.dataset.up, s = $('.save .btn', f); inp.value = ''; s.disabled = true; try { for (const [i, x] of fs.entries()) { s.textContent = `Загружаю ${i + 1} из ${fs.length}…`; const u = await upload(k === 'photos' ? await shrink(x) : x); st[k].push(k === 'files' ? { t: x.name.replace(/\.pdf$/i, ''), u } : u); dirty = true; media() } toast('Загружено. Нажмите «Сохранить»') } catch (e) { toast(msg(e), true) } s.disabled = false; s.textContent = 'Сохранить' });
  f.onsubmit = e => { e.preventDefault(); if (!addV()) return; busy($('.save .btn', f), async () => { const b = { visible: f.visible.checked, photos: st.photos, videos: st.videos, files: st.files, updated_at: new Date().toISOString() }; if (isFolder) b.icon = st.icon; for (const x of $$('[name^=title_],[name^=short_],[name^=body_],[name^=note_]', f)) b[x.name] = x.value.trim(); if (!b.title_ru && !b.title_kk) throw new Error('Напишите название.'); await db.update(isFolder ? 'folders' : 'items', o.id, b); dirty = false; toast('Сохранено. Изменения уже на всех сайтах'); after?.(b) }) };
}
async function folder(id, ok) {
  const [[o], a] = await Promise.all([db.list('folders', 'select=*&id=eq.' + encodeURIComponent(id)), db.list('items', `select=id,sort,visible,title_ru,title_kk,photos&folder_id=eq.${encodeURIComponent(id)}&order=sort,id`)]); if (!ok()) return; if (!o) return go('#folders');
  page('folders', `<a class="back" href="#folders">← Все папки</a><h1>${esc(o.title_ru || o.title_kk)}</h1><h2>Карточки внутри: <span id="n"></span></h2><div id="l"></div><p class="row"><button class="btn" id="add">+ Добавить карточку</button><label class="btn ghost">Загрузить сразу много фото<input type="file" accept="image/*" multiple id="many"></label></p><p class="none">«Много фото» делает из каждого фото отдельную карточку. Удобно для сертификатов.</p><h2>Сама папка</h2><div id="e"></div><button class="btn danger" id="del">Удалить папку</button>`);
  const draw = () => { $('#n').textContent = a.length; $('#l').innerHTML = lines(a, 'item', o.icon) }; draw(); sorter($('#l'), a, 'items', draw); editor($('#e'), o, true, b => $('h1').textContent = b.title_ru || b.title_kk);
  $('#add').onclick = e => { if (!ask()) return; busy(e.target, async () => { const [n] = await db.insert('items', { folder_id: id, title_ru: '', visible: false, sort: next(a) }); go('#item/' + n.id) }) };
  $('#many').onchange = async e => { const fs = [...e.target.files], l = e.target.closest('label'); e.target.value = ''; l.style.pointerEvents = 'none'; try { for (const [i, x] of fs.entries()) { toast(`Загружаю ${i + 1} из ${fs.length}`); const u = await upload(await shrink(x)); const t = `${o.title_ru || 'Фото'} ${a.length + 1}`; const [n] = await db.insert('items', { folder_id: id, title_ru: t, title_kk: `${o.title_kk || o.title_ru || 'Фото'} ${a.length + 1}`, photos: [u], sort: next(a) }); a.push(n); if (ok()) draw() } toast('Готово. Названия можно поменять в карточках') } catch (x) { toast(msg(x), true) } l.style.pointerEvents = '' };
  $('#del').onclick = e => { if (confirm(`Удалить папку «${o.title_ru}» и все карточки в ней (${a.length})? Вернуть их не получится.`)) busy(e.target, async () => { await db.del('folders', id); go('#folders') }) };
}
async function item(id, ok) {
  const [o] = await db.list('items', 'select=*&id=eq.' + encodeURIComponent(id)); if (!ok()) return; if (!o) return go('#folders'); const b = '#folder/' + encodeURIComponent(o.folder_id), fresh = !o.title_ru && !o.title_kk;
  page('folders', `<a class="back" href="${b}">← К списку</a><h1>${esc(o.title_ru || o.title_kk || 'Новая карточка')}</h1><div id="e"></div><button class="btn danger" id="del">Удалить карточку</button>`);
  if (fresh) o.visible = true;
  editor($('#e'), o, false, b => $('h1').textContent = b.title_ru || b.title_kk);
  $('#del').onclick = e => { if (confirm('Удалить карточку? Вернуть её не получится.')) busy(e.target, async () => { await db.del('items', id); go(b) }) };
}

// ---------- Партнёры ----------
const TR = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slugify = s => { s = [...s.toLowerCase()].map(c => TR[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32).replace(/-+$/, ''); return s.length < 2 || ['ru', 'kk', 'admin', 'edit', 'assets', 'api'].includes(s) ? 'partner-' + (s || '1') : s };
const pub = p => `${location.origin}/${p.slug}`, key = p => `${location.origin}/edit#${(Array.isArray(p.partner_keys) ? p.partner_keys[0] : p.partner_keys)?.token}`;
const invite = p => `${p.name}, ваша страница X AURA GLOBAL готова.\n\nСсылка для клиентов: ${pub(p)}\n\nВаша личная ссылка, чтобы поставить фото, контакты и ссылки (никому её не пересылайте): ${key(p)}`;
async function partners(_, ok) {
  const a = await db.all('partners', 'select=id,slug,name,active,created_at,partner_keys(token)&order=created_at.desc,id'); if (!ok()) return; let shown = 50;
  page('partners', `<h1>Партнёры: ${a.length}</h1><form class="panel" id="new"><label>Добавить партнёров<small>Одно имя на строке. Можно вставить сразу целый список.</small><textarea name="t" rows="4" placeholder="Айгерим Сапарова&#10;Иван Петров" required></textarea></label><p><button class="btn">Создать страницы</button></p></form>${a.length ? `<input id="q" type="search" placeholder="Найти по имени" aria-label="Найти по имени"><div id="l"></div><p><button class="btn ghost" id="more">Показать ещё</button></p><button class="btn ghost" id="csv">Скачать все ссылки таблицей</button>` : '<p class="none">Пока никого нет. Добавьте первого партнёра.</p>'}`);
  $('#new').onsubmit = e => { e.preventDefault(); busy($('#new .btn'), async () => {
    const used = new Set(a.map(p => p.slug)), names = e.target.t.value.split('\n').map(x => x.trim().slice(0, 80)).filter(Boolean);
    const rows = names.map(name => { const b = slugify(name); let s = b, i = 2; while (used.has(s)) s = b + '-' + i++; used.add(s); return { name, slug: s } });
    for (let i = 0; i < rows.length; i += 200) await db.insert('partners', rows.slice(i, i + 200)); toast('Создано страниц: ' + rows.length); go('#partners') }) };
  if (!a.length) return;
  const draw = () => { const q = $('#q').value.trim().toLowerCase(), f = a.filter(p => (p.name + ' ' + p.slug).toLowerCase().includes(q)); $('#l').innerHTML = f.slice(0, shown).map(p => `<div class="li ${p.active ? '' : 'off'}"><a href="#partner/${p.id}"><span>${esc(p.name)}<small>/${esc(p.slug)}${p.active ? '' : ' · Отключён'}</small></span></a><button class="btn ghost" data-inv="${p.id}">Скопировать приглашение</button></div>`).join('') || '<p class="none">Никого не нашлось.</p>'; $('#more').hidden = f.length <= shown }; draw();
  $('#q').oninput = () => { shown = 50; draw() }; $('#more').onclick = () => { shown += 100; draw() };
  $('#l').onclick = e => { const i = e.target.dataset.inv; if (i) copy(invite(a.find(p => p.id === i))) };
  $('#csv').onclick = () => { const c = s => `"${String(s).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`, u = URL.createObjectURL(new Blob(['\ufeff' + [['Имя', 'Ссылка для клиентов', 'Личная ссылка для изменений'], ...a.map(p => [p.name, pub(p), key(p)])].map(r => r.map(c).join(';')).join('\r\n')], { type: 'text/csv' })), l = document.createElement('a'); l.href = u; l.download = 'partners.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) };
}
async function partner(id, ok) {
  const [p] = await db.list('partners', 'select=*,partner_keys(token)&id=eq.' + encodeURIComponent(id)); if (!ok()) return; if (!p) return go('#partners');
  page('partners', `<a class="back" href="#partners">← Все партнёры</a><h1>${esc(p.name)}</h1><div class="panel"><p class="mono">${esc(pub(p))}</p><div class="row"><button class="btn" id="inv">Скопировать приглашение</button><a class="btn ghost" href="/${p.slug}" target="_blank">Открыть страницу</a><button class="btn ghost" id="rst">Сменить личную ссылку</button></div></div>
  <form class="panel"><label>Адрес страницы<small>Латинские буквы, цифры и дефис. Старый адрес перестанет работать.</small><input name="slug" required pattern="[a-z0-9][a-z0-9\\-]{1,39}" value="${esc(p.slug)}"></label><div class="cf"></div><label class="chk"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}>Страница работает</label><div class="save"><button class="btn">Сохранить</button></div></form><button class="btn danger" id="del">Удалить партнёра</button>`);
  const get = contactForm($('.cf'), p), f = $('form'); f.addEventListener('input', () => dirty = true);
  $('#inv').onclick = () => copy(invite(p));
  $('#rst').onclick = e => { if (confirm('Старая личная ссылка перестанет работать. Сменить?')) busy(e.target, async () => { const t = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); const r = await api('/rest/v1/partner_keys?partner_id=eq.' + id, { method: 'PATCH', body: { token: t }, headers: { Prefer: 'return=representation' } }); if (!r?.length) throw new Error('Не получилось сменить ссылку.'); p.partner_keys = { token: t }; toast('Новая личная ссылка готова') }) };
  f.onsubmit = e => { e.preventDefault(); busy($('.save .btn'), async () => { const d = get(), r = await db.update('partners', id, { ...d, slug: f.slug.value.trim(), active: f.active.checked }); dirty = false; p.slug = r.slug; p.name = r.name; toast('Сохранено'); route() }) };
  $('#del').onclick = e => { if (confirm(`Удалить страницу «${p.name}»? Вернуть её не получится. Можно просто снять галочку «Страница работает».`)) busy(e.target, async () => { await db.del('partners', id); go('#partners') }) };
}

// ---------- Настройки ----------
async function settings(_, ok) {
  const s = (await db.list('settings', 'select=data&id=eq.1'))[0]?.data || {}; if (!ok()) return; let logo = s.logo || '';
  const f = (k, l) => `<label>${l}<textarea name="${k}" rows="2">${esc(s[k])}</textarea></label>`;
  page('settings', `<h1>Настройки</h1><form><div class="panel" id="g"><label>Название компании<input name="company" value="${esc(s.company)}"></label><fieldset><legend>Логотип</legend><div class="th" id="lg"></div><label class="btn ghost">Выбрать логотип<input type="file" accept="image/*" id="lf"></label></fieldset>${f('title_ru', 'Заголовок на русском')}${f('title_kk', 'Заголовок на казахском')}${f('intro_ru', 'Коротко о компании на русском')}${f('intro_kk', 'Коротко о компании на казахском')}${f('band_ru', 'Текст рядом с фото команды на русском')}${f('band_kk', 'Текст рядом с фото команды на казахском')}${f('disc_ru', 'Текст внизу сайта на русском')}${f('disc_kk', 'Текст внизу сайта на казахском')}</div>
  <h2>Контакты главного сайта</h2><p class="none">На страницах партнёров показываются их собственные контакты.</p><div class="panel"><div class="cf"></div><div class="save"><button class="btn">Сохранить</button></div></div></form><button class="btn ghost" id="out">Выйти</button>`);
  const get = contactForm($('.cf'), { info: s.contact || {} }, true), lg = () => { $('#lg').innerHTML = logo ? `<div><img src="${esc(href(logo))}" alt="Логотип" style="object-fit:contain"><button type="button" class="x" aria-label="Убрать логотип">✕</button></div>` : ''; const x = $('#lg .x'); if (x) x.onclick = () => { logo = ''; dirty = true; lg() } }; lg();
  $('form').addEventListener('input', e => { if (e.target.type !== 'file') dirty = true });
  $('#lf').onchange = async e => { try { const x = e.target.files[0]; if (x.size > 3e6) throw new Error('Логотип слишком большой. Нужен файл до 3 МБ.'); logo = await upload(x); dirty = true; lg(); toast('Загружено. Нажмите «Сохранить»') } catch (x) { toast(msg(x), true) } e.target.value = '' };
  $('form').onsubmit = e => { e.preventDefault(); busy($('.save .btn'), async () => { const d = { ...s, logo, contact: get().info }; $$('#g [name]').forEach(x => d[x.name] = x.value.trim()); await db.update('settings', 1, { data: d, updated_at: new Date().toISOString() }); dirty = false; toast('Сохранено. Изменения уже на всех сайтах') }) };
  $('#out').onclick = () => { if (ask()) { dirty = false; signOut(); login() } };
}

// Возврат по ссылке из письма
const h = new URLSearchParams(location.hash.slice(1));
if (h.get('access_token')) {
  const tok = h.get('access_token'), rec = h.get('type') === 'recovery'; history.replaceState(0, '', '/admin');
  auth('user', undefined, 'GET', tok).then(u => { setSession({ access_token: tok, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in'), user: u }); rec ? newPass() : start() }, () => login());
} else if (h.get('error')) { history.replaceState(0, '', '/admin'); login(); toast('Ссылка из письма устарела. Попробуйте ещё раз.', true) } else start();
