// Полоска для самого партнёра: его ссылка, отправка и правка. Клиенты её не видят.
import { rpc, copy, $ } from './lib.js';
const K = 'xaura-mine', app = $('#app'), kk = () => location.pathname.split('/')[1] === 'kk';
const parts = location.pathname.split('/').filter(Boolean); if (parts[0] === 'kk') parts.shift();
const slug = parts[0] && parts[0] !== 'r' ? parts[0].toLowerCase() : '';
let mine = null; try { mine = JSON.parse(localStorage.getItem(K)) } catch {}
const m = /^#my=([0-9a-f]{16,80})$/.exec(location.hash);
if (m && slug) {
  mine = { slug, key: m[1] }; try { localStorage.setItem(K, JSON.stringify(mine)) } catch {}
  history.replaceState(null, '', location.pathname); // чтобы ключ не попал в пересланный адрес
}
const T = {
  ru: ['Это ваша личная страница.', 'Эту полоску видите только вы.', 'Добавьте свой WhatsApp, чтобы клиенты могли вам написать.', 'Скопировать ссылку', 'Отправить', 'Изменить данные', 'Посмотрите презентацию X-Aura:'],
  kk: ['Бұл сіздің жеке бетіңіз.', 'Бұл жолақты тек сіз көресіз.', 'Клиенттер сізге жаза алуы үшін WhatsApp нөміріңізді қосыңыз.', 'Сілтемені көшіру', 'Жіберу', 'Деректерді өзгерту', 'X-Aura таныстырылымын көріңіз:']
};
const el = (t, c, x = '') => { const n = document.createElement(t); n.className = c; n.textContent = x; return n };
if (mine && slug && mine.slug === slug) rpc('partner_load', { p_token: mine.key }).then(p => {
  if (p?.slug !== slug) { try { localStorage.removeItem(K) } catch {} return }
  const box = el('section', 'mine');
  const draw = () => {
    const t = T[kk() ? 'kk' : 'ru'], url = location.origin + (kk() ? '/kk/' : '/') + slug;
    const tx = el('p', ''), row = el('div', ''), c = el('button', 'btn', t[3]), w = el('a', 'btn wa', t[4]), e = el('a', 'btn ghost', t[5]);
    tx.append(el('b', '', t[0]), ' ' + (p.info?.whatsapp ? t[1] : t[2])); c.onclick = () => copy(url);
    w.href = 'https://wa.me/?text=' + encodeURIComponent(t[6] + '\n' + url); w.target = '_blank'; w.rel = 'noopener';
    e.href = '/edit#' + mine.key; row.append(c, w, e); box.replaceChildren(tx, row);
  };
  draw(); app.before(box);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}, () => {});
addEventListener('hashchange', () => { if (/^#my=/.test(location.hash)) location.reload() });
