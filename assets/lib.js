export const URL_ = 'https://xongkqitcxdbzbsfajrv.supabase.co';
const KEY = 'sb_publishable_eOd7ztGjj8nRShWKAiKtKw_uJITG1ic'; // публичный ключ: права ограничены правилами базы
const S = 'xaura-session';
const store = { get() { try { return JSON.parse(localStorage.getItem(S)) } catch { return null } }, set(v) { try { v ? localStorage.setItem(S, JSON.stringify(v)) : localStorage.removeItem(S) } catch {} } };
let session = store.get(), refreshing;
export const user = () => session?.user;
export const setSession = d => { session = d?.access_token ? { access_token: d.access_token, refresh_token: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, user: d.user } : null; store.set(session) };
export const signOut = () => setSession(null);

async function call(path, o = {}, token) {
  const h = { apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...o.headers };
  let body = o.body;
  if (body !== undefined && !(body instanceof Blob)) { h['Content-Type'] = 'application/json'; body = JSON.stringify(body) }
  const r = await fetch(URL_ + path, { method: o.method || 'GET', headers: h, body });
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null } catch { d = t }
  if (!r.ok) { const e = new Error(d?.message || d?.msg || d?.error_description || 'Ошибка ' + r.status); e.status = r.status; e.code = d?.code || d?.error_code; throw e }
  return d;
}
async function token() {
  if (!session) return;
  if (session.exp - Date.now() < 60000) {
    refreshing ||= call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } })
      .then(setSession, e => { if (e.status) setSession(null); throw e }).finally(() => refreshing = null);
    await refreshing;
  }
  return session?.access_token;
}
export const api = async (path, o) => call(path, o, await token());
export const auth = (path, body, method = 'POST', tok) => call('/auth/v1/' + path, { method, body }, tok);
export const rpc = (fn, body = {}) => api('/rest/v1/rpc/' + fn, { method: 'POST', body });
export const db = {
  list: (t, q = '') => api(`/rest/v1/${t}?${q}`),
  async all(t, q) { let out = [], p; do { p = await db.list(t, `${q}&limit=1000&offset=${out.length}`); out.push(...p) } while (p.length === 1000); return out },
  insert: (t, b) => api('/rest/v1/' + t, { method: 'POST', body: b, headers: { Prefer: 'return=representation' } }),
  async update(t, id, b) { const r = await api(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: b, headers: { Prefer: 'return=representation' } }); if (!r?.length) throw new Error('Не сохранилось: нет доступа. Войдите заново.'); return r[0] },
  del: (t, id) => api(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' })
};
export async function upload(file) {
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'application/pdf': 'pdf' }[file.type];
  if (!ext) throw new Error('Такой формат не подходит. Можно JPG, PNG, MP4, MOV или PDF.');
  if (file.size > 50 * 1024 * 1024) throw new Error('Файл больше 50 МБ. Загрузите видео на YouTube и вставьте ссылку.');
  const p = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  await api('/storage/v1/object/media/' + p, { method: 'POST', body: file, headers: { 'Content-Type': file.type, 'cache-control': 'max-age=31536000' } });
  return `${URL_}/storage/v1/object/public/media/${p}`;
}
// Уменьшаем фото прямо в телефоне, чтобы сайт открывался быстро
export async function shrink(file, max = 1600, q = .84) {
  if (file.type === 'image/gif' && max > 500) return file;
  let bmp; try { bmp = await createImageBitmap(file) } catch { throw new Error('Не получилось открыть фото. Сохраните его как JPG и попробуйте снова.') }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', q));
}
export const dataUrl = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b) });

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const href = u => { u = String(u || '').trim(); if (!u) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u; try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : '' } catch { return '' } };
export const phone = v => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10 && d[0] === '7') d = '7' + d; return d.length >= 9 && d.length <= 15 ? d : '' };
const soc = { telegram: 'https://t.me/', instagram: 'https://instagram.com/', tiktok: 'https://www.tiktok.com/@', youtube: 'https://www.youtube.com/@', facebook: 'https://facebook.com/' };
export const SOC = { telegram: 'Telegram', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook' };
export const social = (k, v) => { v = String(v || '').trim(); if (!v) return ''; if (/^https?:|[/]|\.(com|me|ru|kz)$/i.test(v)) return href(v); return soc[k] + encodeURIComponent(v.replace(/^@/, '')) };

export function embed(u) {
  u = href(u); if (!u) return null; const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, ''); let m;
  if (h === 'youtu.be') m = x.pathname.slice(1).split('/')[0];
  else if (/^(youtube|youtube-nocookie)\.com$/.test(h)) m = x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1];
  if (m && /^[\w-]{6,20}$/.test(m)) return { frame: 'https://www.youtube-nocookie.com/embed/' + m, tall: /shorts/.test(x.pathname) };
  if (h === 'vimeo.com' && (m = x.pathname.match(/^\/(\d+)/))) return { frame: 'https://player.vimeo.com/video/' + m[1] };
  if (h === 'rutube.ru' && (m = x.pathname.match(/\/(?:video|shorts|play\/embed)\/([a-z0-9]+)/i))) return { frame: 'https://rutube.ru/play/embed/' + m[1] };
  if ((h === 'vk.com' || h === 'vkvideo.ru') && (m = (x.pathname + x.search).match(/video(-?\d+)_(\d+)/))) return { frame: `https://vk.com/video_ext.php?oid=${m[1]}&id=${m[2]}` };
  if (/\.(mp4|webm|mov)$/i.test(x.pathname)) return { file: u };
  return { link: u };
}
const flag = (a, b, c, x = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"><clipPath id="clp"><rect x="4" y="9" width="40" height="30" rx="5"/></clipPath><g clip-path="url(#clp)"><path fill="${a}" d="M4 9h40v10H4z"/><path fill="${b}" d="M4 19h40v10H4z"/><path fill="${c}" d="M4 29h40v10H4z"/>${x}</g></svg>`;
const line = d => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const ICONS = {
  folder: line('M6 14h13l4 5h19v20H6z'), company: line('M8 42h32M12 42V8h16v34M28 20h10v22M17 15h6M17 22h6M17 29h6'),
  goods: line('M24 5l17 9v20l-17 9-17-9V14zM7 14l17 9 17-9M24 23v20'), results: line('M7 8h34v25H25l-9 8v-8H7zM21 15v11l9-5.500z'),
  cert: line('M20 38H10V6h26v14M16 14h14M16 21h8M31 36a7 7 0 1 0 0-14 7 7 0 0 0 0 14M27 35l-2 8 6-3 6 3-2-8'), chart: line('M7 41h34M12 34V24M21 34V16M30 34V21M39 34V8'),
  star: line('M24 6l5.500 11.500 12.500 1.700-9.200 8.700 2.300 12.600L24 34.400 12.900 40.500l2.300-12.600L6 19.200l12.500-1.700z'), book: line('M24 12c-5-4-11-4-17-3v28c6-1 12-1 17 3 5-4 11-4 17-3V9c-6-1-12-1-17 3zM24 12v28'),
  gift: line('M8 20h32v22H8zM5 12h38v8H5zM24 12v30M24 12c-9 0-11-8-6-8 4 0 6 8 6 8zM24 12c9 0 11-8 6-8-4 0-6 8-6 8z'), people: line('M17 22a7 7 0 1 0 0-14 7 7 0 0 0 0 14M5 40c0-8 5-12 12-12s12 4 12 12M32 9a7 7 0 0 1 0 13M35 28c5 1 8 5 8 12'),
  molecule: line('M24 29a5 5 0 1 0 0-10 5 5 0 0 0 0 10M10 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8M39 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M9 41a4 4 0 1 0 0-8 4 4 0 0 0 0 8M37 43a4 4 0 1 0 0-8 4 4 0 0 0 0 8M13 13l7.500 8M36 14.500l-8 6M12 34.500l8-7M34.500 36l-7-8'),
  lotus: line('M24 40c-6-5-9-11-9-17s4-11 9-15c5 4 9 9 9 15s-3 12-9 17zM15 22c-3-2-5-3-8-3 0 9 6 19 17 21M33 22c3-2 5-3 8-3 0 9-6 19-17 21M8 29c-2 0-4 1-5 2 4 6 12 9 21 9M40 29c2 0 4 1 5 2-4 6-12 9-21 9'),
  diamond: line('M12 9h24l8 11-20 21L4 20zM4 20h40M12 9l5 11 7 21 7-21 5-11M17 20l7-11 7 11'),
  growth: line('M5 42h38M9 42V31h5v11M19 42V26h5v16M29 42V21h5v21M39 42V16h4M7 22l12-7 9 3L42 6M34 6h8v8'),
  heart: line('M24 41C10 31 5 24 5 17a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 7-5 14-19 24z'),
  ru: flag('#fff', '#1c57a7', '#d52b1e'), kz: flag('#00afca', '#00afca', '#00afca', '<circle cx="24" cy="22" r="7" fill="#ffd23f"/><path d="M13 29q11 9 22 0" stroke="#ffd23f" stroke-width="3" fill="none"/>'),
  az: flag('#00b5e2', '#ef3340', '#509e2f', '<circle cx="23" cy="24" r="4.500" fill="#fff"/><circle cx="24.500" cy="24" r="3.600" fill="#ef3340"/>'), uz: flag('#0099b5', '#fff', '#1eb53a', '<path d="M4 19h40M4 29h40" stroke="#ce1126" stroke-width="1.500"/><circle cx="12" cy="14" r="3" fill="#fff"/><circle cx="13.300" cy="14" r="2.600" fill="#0099b5"/>')
};
let n = 0; export const icon = k => (ICONS[k] || ICONS.folder).replaceAll('clp', 'clp' + (++n));

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function toast(t, bad) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), bad ? 7000 : 3000) }
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Скопировано') } catch { prompt('Скопируйте:', t) } }
export const msg = e => e.status === undefined && e instanceof TypeError ? 'Нет связи. Проверьте интернет и попробуйте ещё раз.' : e.code === '23505' ? 'Такой адрес страницы уже занят.' : e.code === '42501' ? 'Нет доступа. Войдите заново.' : e.message;
export async function busy(b, f) { b.disabled = true; try { return await f() } catch (e) { toast(msg(e), true) } finally { b.disabled = false } }

// Общая форма контактов: для партнёра, админа и главного сайта
export function contactForm(el, { name = '', photo = '', info = {} }, main) {
  const f = (k, l, h = '', type = 'text') => `<label>${l}${h ? `<small>${h}</small>` : ''}<input name="${k}" type="${type}" maxlength="200" value="${esc(info[k])}"></label>`;
  el.innerHTML = `${main ? '' : `<div class="ph"><span class="ava">${photo ? `<img src="${esc(photo)}" alt="">` : '?'}</span><div><label class="btn ghost">Выбрать фото<input type="file" accept="image/*" hidden></label><button type="button" class="lnk" data-nophoto>Убрать фото</button></div></div>
  <label>Имя и фамилия<input name="name" maxlength="80" required value="${esc(name)}"></label>${f('city', 'Город')}
  <label>О себе (на русском)<textarea name="about_ru" rows="4" maxlength="1500">${esc(info.about_ru)}</textarea></label><label>О себе (на казахском)<textarea name="about_kk" rows="4" maxlength="1500">${esc(info.about_kk)}</textarea></label>`}
  ${f('whatsapp', 'WhatsApp', 'Номер, например +7 701 123 45 67. Сюда придут заявки.', 'tel')}${f('phone', 'Телефон для звонков', '', 'tel')}
  ${Object.entries(SOC).map(([k, l]) => f(k, l, 'Ник или ссылка')).join('')}
  <fieldset><legend>Реферальные и другие ссылки</legend><div class="rl"></div><button type="button" class="btn ghost" data-addl>+ Добавить ссылку</button></fieldset>`;
  const rl = $('.rl', el), row = (t = '', u = '') => { const d = document.createElement('div'); d.className = 'rlr'; d.innerHTML = `<input aria-label="Название кнопки" placeholder="Название: Регистрация" maxlength="80" value="${esc(t)}"><input aria-label="Ссылка" placeholder="https://…" maxlength="500" value="${esc(u)}"><button type="button" class="x" aria-label="Удалить ссылку">✕</button>`; $('.x', d).onclick = () => d.remove(); rl.append(d) };
  (info.links || []).forEach(l => row(l.t, l.u)); $('[data-addl]', el).onclick = () => row();
  const file = $('input[type=file]', el);
  if (file) {
    file.onchange = async () => { try { photo = await dataUrl(await shrink(file.files[0], 420, .8)); $('.ava', el).innerHTML = `<img src="${photo}" alt="">` } catch (e) { toast(msg(e), true) } file.value = '' };
    $('[data-nophoto]', el).onclick = () => { photo = ''; $('.ava', el).textContent = '?' };
  }
  return () => {
    const i = {}; $$('input[name],textarea[name]', el).forEach(x => { if (x.name !== 'name' && x.value.trim()) i[x.name] = x.value.trim() });
    if (i.whatsapp && !phone(i.whatsapp)) throw new Error('Проверьте номер WhatsApp: нужен полный номер с кодом страны.');
    i.links = $$('.rlr', rl).map(d => { const [t, u] = $$('input', d).map(x => x.value.trim()); if (u && !href(u)) throw new Error('Проверьте ссылку: ' + u); return { t: t || u, u: href(u) } }).filter(l => l.u);
    return { name: $('[name=name]', el)?.value.trim(), photo, info: i };
  };
}

export const themeBtn = '<button class="tbtn" data-theme aria-label="Светлая или тёмная тема"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/></svg></button>';
