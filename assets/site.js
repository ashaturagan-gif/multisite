import { db, rpc, esc, href, phone, social, SOC, embed, icon, $, $$ } from './lib.js';
const T = {
  ru: { pick: 'Разделы сайта', all: '← На главную', more: 'Узнать больше', join: 'Присоединиться', joint: 'Присоединиться к команде', band: 'Стань частью великого движения', bandp: 'Вместе мы создаем новую культуру партнёрства, раскрываем потенциал, меняем жизнь к лучшему.', feat: ['Международный бренд', 'Инновационный продукт', 'Выгодные возможности', 'Поддержка и развитие'], other: 'Другие разделы', empty: 'Здесь скоро появится информация.', nf: 'Такой страницы нет', home: 'На главную', err: 'Не удалось загрузить страницу. Проверьте интернет.', again: 'Попробовать ещё раз', wa: 'Написать в WhatsApp', call: 'Позвонить', cons: 'Ваш консультант', ask: 'Что вам интересно?', askp: 'Нажмите, и откроется WhatsApp с готовым сообщением.', contacts: 'Контакты', search: 'Найти по названию', none: 'Ничего не нашлось.', video: 'Видео', docs: 'Документы', open: 'Открыть', doc: 'Документ', close: 'Закрыть',
    q: [['Хочу выбрать продукт', 'Здравствуйте! Хочу подобрать продукт.'], ['Хочу узнать о партнёрстве', 'Здравствуйте! Расскажите подробнее о партнёрстве.'], ['Просто есть вопрос', 'Здравствуйте! У меня есть вопрос.']], hi: 'Здравствуйте! Пишу с вашего сайта.', about: x => `Здравствуйте! Интересует: ${x}` },
  kk: { pick: 'Сайт бөлімдері', all: '← Басты бетке', more: 'Толығырақ', join: 'Қосылу', joint: 'Командаға қосылу', band: 'Ұлы қозғалыстың бір бөлігі бол', bandp: 'Біз бірге серіктестіктің жаңа мәдениетін құрамыз, әлеуетті ашамыз, өмірді жақсартамыз.', feat: ['Халықаралық бренд', 'Инновациялық өнім', 'Тиімді мүмкіндіктер', 'Қолдау және даму'], other: 'Басқа бөлімдер', empty: 'Мұнда жақында ақпарат пайда болады.', nf: 'Мұндай бет жоқ', home: 'Басты бетке', err: 'Бетті жүктеу мүмкін болмады. Интернетті тексеріңіз.', again: 'Қайталап көру', wa: 'WhatsApp-қа жазу', call: 'Қоңырау шалу', cons: 'Сіздің кеңесшіңіз', ask: 'Сізді не қызықтырады?', askp: 'Басыңыз, дайын хабарламасы бар WhatsApp ашылады.', contacts: 'Байланыс', search: 'Атауы бойынша іздеу', none: 'Ештеңе табылмады.', video: 'Бейне', docs: 'Құжаттар', open: 'Ашу', doc: 'Құжат', close: 'Жабу',
    q: [['Өнім таңдағым келеді', 'Сәлеметсіз бе! Өнім таңдағым келеді.'], ['Серіктестік туралы білгім келеді', 'Сәлеметсіз бе! Серіктестік туралы толығырақ айтып беріңізші.'], ['Сұрағым бар', 'Сәлеметсіз бе! Менің сұрағым бар.']], hi: 'Сәлеметсіз бе! Сайтыңыздан жазып тұрмын.', about: x => `Сәлеметсіз бе! Мені қызықтырады: ${x}` }
};
const PIC = { company: 'company', molecule: 'product', goods: 'product', lotus: 'beauty', gift: 'bonus', chart: 'bonus', people: 'team' };
const pic = f => PIC[f.icon] ? `/assets/img/${PIC[f.icon]}.webp` : href(f.photos?.[0]);
// Главная на русском: картинка assets/img/main2.jpg целиком, поверх неё ссылки [раздел, x, y, ширина, высота, вид] в пикселях картинки.
// Вид card: карточка раздела с золотой подсветкой, cta: золотая кнопка, без вида: невидимая ссылка
const W = 1290, H = 2040, SPOTS = [['company', 350, 20, 118, 60], ['molecule', 486, 20, 114, 60], ['lotus', 616, 20, 106, 60], ['gift', 739, 20, 168, 60], ['people', 924, 20, 106, 60], ['join', 1054, 24, 212, 50], ['company', 54, 424, 260, 53],
  ['molecule', 39, 723, 394, 208, 'card'], ['lotus', 448, 723, 394, 208, 'card'], ['gift', 857, 723, 394, 208, 'card'], ['company', 243, 946, 394, 208, 'card'], ['people', 652, 946, 394, 208, 'card'], ['join', 32, 1733, 400, 63, 'cta']];
const crop = (x, y, w, h) => `background-size:${W / w * 100}% ${H / h * 100}%;background-position:${x / (W - w) * 100}% ${y / (H - h) * 100}%`;
const app = $('#app'), cache = {}; let set, folders, partner, run = 0;
const route = () => { const p = location.pathname.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x) } catch { return x } }); const lang = p[0] === 'kk' ? (p.shift(), 'kk') : 'ru'; const slug = p[0] && p[0] !== 'r' ? p.shift().toLowerCase() : ''; const inr = p.shift() === 'r'; return { lang, slug, folder: inr ? p[0] : '', item: inr ? p[1] : '' } };
const to = (r, f = '', i = '') => '/' + [r.lang === 'kk' && 'kk', r.slug, f && 'r', f, i].filter(Boolean).map(encodeURIComponent).join('/');
const text = s => { // ## заголовок, списки, ссылки
  let out = '', li = '', tag = ''; const end = () => { if (li) out += `<${tag}>${li}</${tag}>`; li = '' };
  const inl = x => esc(x).replace(/https?:\/\/[^\s<]+[^\s<.,;)]/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  for (const l of String(s || '').split('\n')) { const m = l.match(/^\s*(?:([-•])|(\d+)[.)])\s+(.+)/); if (m) { const t = m[1] ? 'ul' : 'ol'; if (t !== tag) end(); tag = t; li += `<li>${inl(m[3])}</li>`; continue } end(); if (/^##\s/.test(l)) out += `<h2>${inl(l.slice(3))}</h2>`; else if (l.trim()) out += `<p>${inl(l)}</p>` } end(); return out;
};
async function show() {
  const me = ++run, r = route(), t = T[r.lang], L = (o, k) => (r.lang === 'kk' ? o[k + '_kk'] || o[k + '_ru'] : o[k + '_ru'] || o[k + '_kk']) || '';
  document.documentElement.lang = r.lang;
  try {
    const [s, f, p] = await Promise.all([set || db.list('settings', 'select=data&id=eq.1').then(x => x[0]?.data || {}), folders || db.list('folders', 'select=*,items(count)&visible=is.true&order=sort,id'), !r.slug ? null : partner?.slug === r.slug ? partner : rpc('get_partner', { p_slug: r.slug })]);
    set = s; folders = f; partner = p; let its = [], it;
    const fo = r.folder && f.find(x => x.id === r.folder);
    if (fo) { its = cache[fo.id] ||= await db.list('items', `select=*&visible=is.true&folder_id=eq.${encodeURIComponent(fo.id)}&order=sort,id`); it = r.item && its.find(x => x.id === r.item) }
    if (me !== run) return;
    if ((r.slug && !p) || (r.folder && !fo) || (r.item && !it)) { document.title = t.nf; app.innerHTML = `<main class="wrap center"><h1>${t.nf}</h1><a class="btn" href="${to({ lang: r.lang, slug: p ? r.slug : '' })}">${t.home}</a></main>`; return }
    const c = p ? p.info : s.contact || {}, wa = phone(c.whatsapp), tel = phone(c.phone) || wa, waL = m => `https://wa.me/${wa}?text=${encodeURIComponent(m)}`;
    const cur = it || fo, name = cur ? L(cur, 'title') : '', co = s.company || 'X AURA GLOBAL';
    document.title = name ? `${name} — ${co}` : p ? `${p.name} — ${co}` : co;
    const sw = to({ ...r, lang: r.lang === 'kk' ? 'ru' : 'kk' }, r.folder, r.item), lo = href(s.logo);
    const lng = (l, n) => r.lang === l ? `<b aria-current="true">${n}</b>` : `<a href="${sw}" lang="${l}">${n}</a>`;
    const word = big => { const w = co.trim().split(/\s+/), z = w.length > 1 ? w.pop() : ''; return lo ? `<img src="${esc(lo)}" alt="${esc(co)}">` : `<span class="wm${big ? ' big' : ''}"><b>${esc(w.join(' '))}</b>${z ? `<i>${esc(z)}</i>` : ''}</span>` };
    const bonus = f.find(x => x.icon === 'gift') || f[f.length - 1], jh = wa ? `href="${waL(t.q[1][1])}" target="_blank" rel="noopener"` : bonus ? `href="${to(r, bonus.id)}"` : `href="${to(r)}"`;
    const head = `<header><div class="hw"><a class="logo" href="${to(r)}" aria-label="${esc(co)}">${word()}</a><nav class="nav" aria-label="${t.pick}">${f.map(x => `<a href="${to(r, x.id)}"${fo === x ? ' aria-current="page"' : ''}>${esc(L(x, 'title'))}</a>`).join('')}</nav><div class="hr"><nav class="lang" aria-label="Тіл / Язык">${lng('ru', 'РУС')}${lng('kk', 'ҚАЗ')}</nav><a class="pill" ${jh}>${t.join} <i>→</i></a></div></div></header>`;
    const tile = x => `<a class="tile" href="${to(r, x.id)}"><span class="tp">${pic(x) ? `<img src="${esc(pic(x))}" alt="">` : ''}</span><span class="ti">${icon(x.icon)}</span><b>${esc(L(x, 'title'))}</b><span class="ts">${esc(L(x, 'short'))}</span><i class="go" aria-hidden="true">→</i></a>`;
    const media = o => `${(o.photos || []).length ? `<div class="gal${o.photos.length === 1 ? ' one' : ''}">${o.photos.map((u, i) => href(u) ? `<button data-zoom="${esc(href(u))}" aria-label="${t.open} ${i + 1}"><img src="${esc(href(u))}" alt="${esc(L(o, 'title'))}" ${i ? 'loading="lazy"' : ''}></button>` : '').join('')}</div>` : ''}
      ${text(L(o, 'body')) ? `<div class="txt">${text(L(o, 'body'))}</div>` : ''}
      ${(o.videos || []).length ? `<section><h2>${t.video}</h2><div class="vids">${o.videos.map(v => { const e = embed(v); return !e ? '' : e.frame ? `<iframe class="${e.tall ? 'tall' : ''}" src="${esc(e.frame)}" title="${t.video}" loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : e.file ? `<video src="${esc(e.file)}" controls playsinline preload="metadata"></video>` : `<a class="btn ghost" href="${esc(e.link)}" target="_blank" rel="noopener">▶ ${t.video}</a>` }).join('')}</div></section>` : ''}
      ${(o.files || []).length ? `<section><h2>${t.docs}</h2>${o.files.map(d => href(d.u) ? `<a class="file" href="${esc(href(d.u))}" target="_blank" rel="noopener">${esc(d.t || t.doc)}</a>` : '').join('')}</section>` : ''}`;
    const note = o => L(o, 'note') ? `<p class="note">${esc(L(o, 'note'))}</p>` : '';
    let main; const pict = !cur && r.lang === 'ru';
    const ban = (o, x, back, bt) => `<div class="ban"><div class="bw"><div class="bt"><a class="back" href="${back}">${bt}</a><h1>${esc(L(o, 'title'))}</h1><i class="rule"></i><p>${esc(L(o, 'short'))}</p></div><div class="bp${o === x ? '' : ' bi'}">${o === x && pic(x) ? `<img src="${esc(pic(x))}" alt="">` : ''}<span class="ti">${icon(x.icon)}</span></div></div></div>`;
    if (it) main = `<main>${ban(it, fo, to(r, fo.id), '← ' + esc(L(fo, 'title')))}<div class="wrap">${media(it)}${note(it)}</div></main>`;
    else if (fo) main = `<main>${ban(fo, fo, to(r), t.all)}<div class="wrap">${media(fo)}
      ${its.length > 8 ? `<input class="find" type="search" placeholder="${t.search}" aria-label="${t.search}">` : ''}
      <div class="cards">${its.map(x => `<a class="card" href="${to(r, fo.id, x.id)}"><span class="pic">${x.photos?.[0] && href(x.photos[0]) ? `<img src="${esc(href(x.photos[0]))}" alt="" loading="lazy">` : icon(fo.icon)}</span><b>${esc(L(x, 'title'))}</b><span>${esc(L(x, 'short'))}</span><i class="go" aria-hidden="true">→</i></a>`).join('')}</div><p class="none" hidden>${t.none}</p>
      ${!its.length && !L(fo, 'body') && !fo.photos?.length && !fo.videos?.length && !fo.files?.length ? `<p class="none">${t.empty}</p>` : ''}${note(fo)}
      <h2 class="oh">${t.other}</h2><div class="tiles sm">${f.filter(x => x !== fo).map(tile).join('')}</div></div></main>`;
    else {
      const who = p ? `<section class="who"><span class="ava">${/^data:image\//.test(p.photo) ? `<img src="${esc(p.photo)}" alt="">` : esc(p.name[0])}</span><div><small>${t.cons}</small><b>${esc(p.name)}</b>${c.city ? `<span>${esc(c.city)}</span>` : ''}</div></section>${text(L(c, 'about')) ? `<div class="bio">${text(L(c, 'about'))}</div>` : ''}` : '';
      const con = [wa && `<a class="btn wa" href="${waL(t.hi)}" target="_blank" rel="noopener">${t.wa}</a>`, tel && `<a class="btn ghost" href="tel:+${tel}">${t.call}</a>`, ...(c.links || []).map(l => href(l.u) ? `<a class="btn gold" href="${esc(href(l.u))}" target="_blank" rel="noopener">${esc(l.t)}</a>` : ''), ...Object.entries(SOC).map(([k, n]) => social(k, c[k]) ? `<a class="btn ghost" href="${esc(social(k, c[k]))}" target="_blank" rel="noopener">${n}</a>` : '')].filter(Boolean).join('');
      const by = k => k === 'join' ? jh : (x => x && `href="${to(r, x.id)}"`)(f.find(x => x.icon === k)), nm = k => k === 'join' ? t.join : L(f.find(x => x.icon === k), 'title');
      if (pict) main = `<main><h1 class="sr">${esc(co)}. ${esc(L(s, 'title'))}</h1><div class="pict"><img src="/assets/img/main2.jpg" width="${W}" height="${H}" alt="${esc(co)}. ${esc(L(s, 'intro'))}" fetchpriority="high">${SPOTS.map(([k, x, y, w, h, v]) => by(k) ? `<a ${by(k)}${v ? ` class="${v}"` : ''} aria-label="${esc(nm(k))}" style="left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%${v === 'card' ? ';' + crop(x, y, w, h) : ''}"></a>` : '').join('')}</div>
      ${who ? `<div class="wrap">${who}</div>` : ''}
      ${wa || con ? `<div class="wrap duo">${wa ? `<section class="ask"><h2>${t.ask}</h2><p>${t.askp}</p>${t.q.map(q => `<a href="${waL(q[1])}" target="_blank" rel="noopener">${q[0]}<i>→</i></a>`).join('')}</section>` : ''}
      ${con ? `<section class="con"><h2>${t.contacts}</h2><div>${con}</div></section>` : ''}</div>` : ''}</main>`;
      else main = `<main><section class="hero"><div class="hi"><h1><span>${esc(co)}</span><em>${esc(L(s, 'title'))}</em></h1><i class="rule"></i><p>${esc(L(s, 'intro')).replace(/\n/g, '<br>')}</p><button class="pill" data-to="razdely">${t.more} <i>→</i></button></div></section>
      <div class="wrap up">${who}<h2 class="sr">${t.pick}</h2><div class="tiles" id="razdely" style="--n:${Math.min(f.length, 5)}">${f.map(tile).join('')}</div></div>
      <section class="band"><div class="bdt"><h2>${t.band} <em>${esc(co)}</em></h2><p>${esc(L(s, 'band') || t.bandp)}</p><a class="pill full" ${jh}>${t.joint} <i>→</i></a></div></section>
      ${wa || con ? `<div class="wrap duo">${wa ? `<section class="ask"><h2>${t.ask}</h2><p>${t.askp}</p>${t.q.map(q => `<a href="${waL(q[1])}" target="_blank" rel="noopener">${q[0]}<i>→</i></a>`).join('')}</section>` : ''}
      ${con ? `<section class="con"><h2>${t.contacts}</h2><div>${con}</div></section>` : ''}</div>` : ''}</main>`;
    }
    app.innerHTML = pict ? `${main}<footer class="mini"><nav class="lang" aria-label="Тіл / Язык">${lng('ru', 'РУС')}${lng('kk', 'ҚАЗ')}</nav><p>${esc(L(s, 'disc'))}</p></footer>` : `${head}${main}<footer><div class="ft">${['diamond', 'lotus', 'growth', 'heart'].map((k, i) => `<div class="fe">${icon(k)}<span>${t.feat[i]}</span></div>`).join('')}<a class="logo" href="${to(r)}" aria-label="${esc(co)}">${word(1)}</a></div><p>${esc(L(s, 'disc'))}</p></footer>${wa && cur ? `<div class="bar"><a class="btn wa" href="${waL(t.about(name))}" target="_blank" rel="noopener">${t.wa}</a></div>` : ''}`;
    const q = $('.find'); if (q) q.oninput = () => { let n = 0; $$('.card').forEach(x => { x.hidden = !x.textContent.toLowerCase().includes(q.value.trim().toLowerCase()); n += !x.hidden }); $('.none').hidden = n > 0 };
  } catch (e) { if (me !== run) return; console.error(e); app.innerHTML = `<main class="wrap center"><p>${t.err}</p><button class="btn" id="re">${t.again}</button></main>`; $('#re').onclick = show }
}
addEventListener('click', e => {
  const g = e.target.closest('[data-to]'); if (g) { $('#' + g.dataset.to)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return }
  const z = e.target.closest('[data-zoom]');
  if (z) { const d = document.createElement('dialog'); d.className = 'zoom'; d.innerHTML = `<img src="${esc(z.dataset.zoom)}" alt=""><button class="btn">${T[route().lang].close}</button>`; document.body.append(d); d.onclick = () => d.close(); d.onclose = () => d.remove(); d.showModal(); return }
  const a = e.target.closest('a[href^="/"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); history.pushState(0, '', a.getAttribute('href')); scrollTo(0, 0); show();
});
addEventListener('popstate', show); show();
