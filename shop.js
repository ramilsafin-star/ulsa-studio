'use strict';
const $ = s => document.querySelector(s), panel = $('#panel'), content = $('#content');
const item = id => products.find(p => p.id === id);
const icon = (id, c = '') => '<svg aria-hidden="true" class="' + c + '"><use href="#' + id + '"/></svg>';
const money = n => new Intl.NumberFormat('ru-RU').format(n).replace(/^(\d)(\d{3})$/, '$1\u00a0$2') + '\u00a0₽';
const photo = n => 'images/' + n + '.jpg';
const flip = n => ['772-0', '772-6', '693-1', '693-2', '693-3', '693-5', '863-1', '863-0', '863-3'].includes(n) ? 'reverse' : '';
const minPrice = p => p.variants ? Math.min(...p.variants.map(v => v.price)) : p.price;
const priceLabel = p => (p.variants && new Set(p.variants.map(v => v.price)).size > 1 ? 'от\u00a0' : '') + money(minPrice(p));
const unitPrice = c => {
  const p = item(c.id);
  if (!p) return 0;
  if (c.variant && p.variants) {
    const v = p.variants.find(x => x.label === c.variant);
    if (v) return v.price;
  }
  return p.price;
};

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem('ulsa.' + key));
    if (Array.isArray(v)) return v;
  } catch {}
  return [];
}

let liked = read('fav').filter(id => item(id));
let cart = read('cart').filter(c => {
  const p = c && item(c.id);
  if (!p || !p.colors.includes(c.color) || !Number.isInteger(c.q) || c.q <= 0 || c.q > 99) return false;
  if (p.variants && (!c.variant || !p.variants.some(v => v.label === c.variant))) return false;
  return true;
});

let filter = 'all', slide = 0, current, color = 0, variantIdx = 0, shot = 0, message = '', city = '', note = '', delivery = 'Самовывоз в Казани (ул. Чистопольская)';
const features = [
  ['kobura', '772-0'],
  ['box-ornament', '532-0'],
  ['turquoise', '863-1'],
  ['shopper', '809-3'],
  ['boomerang', '275-3']
];

function sync() {
  try {
    localStorage.setItem('ulsa.cart', JSON.stringify(cart));
    localStorage.setItem('ulsa.fav', JSON.stringify(liked));
  } catch {}
  $('#count').textContent = cart.reduce((a, c) => a + c.q, 0);
  $('.tools i').hidden = !liked.length;
  document.querySelectorAll('.fav').forEach(b => b.setAttribute('aria-pressed', liked.includes(b.dataset.id)));
}

function hero(step) {
  slide = (slide + step + features.length) % features.length;
  const [id, n] = features[slide], p = item(id), img = $('#main-photo');
  img.className = flip(n);
  img.src = photo(n);
  img.alt = p.name + ' · ' + p.colors[0];
  $('#hero-title').textContent = p.name + ' · ' + priceLabel(p);
}

function fav(p) {
  return '<button class="round fav" data-act="fav" data-id="' + p.id + '" aria-label="В избранное · ' + p.name + '" aria-pressed="' + liked.includes(p.id) + '">' + icon('heart') + '</button>';
}

function cardMeta(p) {
  const parts = [];
  if (p.size) parts.push(p.size);
  parts.push(p.colors[0] + (p.colors.length > 1 ? ' +' + (p.colors.length - 1) : ''));
  return parts.join(' · ');
}

function card(p) {
  const n = p.photos[0];
  const needsPick = p.colors.length > 1 || (p.variants && p.variants.length > 1);
  return '<article><button class="card" data-act="product" data-id="' + p.id + '"><span class="image">' +
    (p.limited ? '<span class="badge">Лимит</span>' : '') +
    '<img loading="lazy" class="' + flip(n) + '" src="' + photo(n) + '" alt="' + p.name + ' — ' + p.colors[0] + '"></span><strong>' + p.name + '</strong><small>' + cardMeta(p) + '</small><span class="price">' + priceLabel(p) + '</span></button>' +
    fav(p) +
    '<button class="round add" data-act="' + (needsPick ? 'product' : 'add') + '" data-id="' + p.id + '" aria-label="В корзину · ' + p.name + '">' + icon('plus') + '</button></article>';
}

function list() {
  const a = products.filter(p => filter === 'all' || filter === p.type);
  $('#goods').innerHTML = a.map(card).join('');
  $('#qty').textContent = a.length;
  document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === filter));
}

function show(html, view) {
  panel.className = view;
  content.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  $('.exit').focus({ preventScroll: true });
}

const body = (title, html, back = '') => '<div class="body">' + (back ? '<button class="back" data-act="' + back + '">← Назад</button>' : '') + '<h2 id="headline">' + title + '</h2>' + html + '</div>';
const primary = (act, label) => '<button class="primary" data-act="' + act + '">' + label + icon('arrow') + '</button>';

function favorites() {
  show(body('Избранное', liked.length ? '<div class="grid">' + liked.map(id => card(item(id))).join('') + '</div>' : '<p>Нажмите на сердечко у понравившейся модели, чтобы сохранить её здесь.</p>' + primary('catalog', 'Открыть каталог')), 'liked');
}

function product(id) {
  current = item(id);
  color = 0;
  variantIdx = 0;
  shot = 0;
  const activePrice = current.variants ? current.variants[0].price : current.price;
  const labelText = (current.limited ? 'Лимитированная серия' : 'Ручная работа') + (current.size && !current.variants ? ' · ' + current.size : '');
  const variantsHtml = current.variants
    ? '<small>Вариант</small><div class="pills">' + current.variants.map((v, i) => '<button data-act="variant" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' + v.label + ' — ' + money(v.price) + '</button>').join('') + '</div>'
    : '';
  const extraNote = current.note
    ? current.note
    : 'Расцветку хлопковой подкладки, наличие и точные сроки пошива Марина согласует с вами в переписке.';
  show(
    '<div class="gallery"><img id="detail"><div class="caption"><button class="round" data-act="previous" aria-label="Предыдущее фото">' + icon('arrow', 'left') + '</button><span id="position"></span><button class="round" data-act="following" aria-label="Следующее фото">' + icon('arrow') + '</button></div></div>' +
    '<div class="body"><div class="label"><span></span>' + labelText + '</div><h2 id="headline">' + current.name + '</h2><div class="price" id="detail-price">' + money(activePrice) + '</div><p>' + current.description + '</p>' +
    variantsHtml +
    '<small>Цвет</small><div class="pills">' + current.colors.map((c, i) => '<button data-act="color" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' + c + '</button>').join('') + '</div>' +
    '<p class="spec-note">' + extraNote + '</p>' +
    '<div class="row">' + primary('addCurrent', 'В корзину') + fav(current) + '</div></div>',
    'product'
  );
  gallery(0);
}

function gallery(step) {
  const a = current.photos;
  shot = (shot + step + a.length) % a.length;
  const img = $('#detail');
  img.src = photo(a[shot]);
  img.className = flip(a[shot]);
  img.alt = current.name + ' — фото ' + (shot + 1);
  $('#position').textContent = (shot + 1) + ' / ' + a.length;
}

function add(p, colorIdx, vIdx = 0) {
  const col = p.colors[colorIdx];
  const varLabel = p.variants ? p.variants[vIdx].label : '';
  const existing = cart.find(x => x.id === p.id && x.color === col && (x.variant || '') === varLabel);
  if (existing) existing.q = Math.min(99, existing.q + 1);
  else cart.push({ id: p.id, color: col, variant: varLabel, q: 1 });
  sync();
  basket();
}

const total = () => cart.reduce((a, c) => a + unitPrice(c) * c.q, 0);
const sumLine = () => '<div class="row total"><span>Итого за товары</span><span>' + money(total()) + '</span></div>';

function basket() {
  const items = cart.map((c, i) => {
    const p = item(c.id), n = p.photos[0], price = unitPrice(c);
    const meta = [c.variant, c.color].filter(Boolean).join(' · ');
    return '<div class="item"><img class="' + flip(n) + '" src="' + photo(n) + '" alt=""><div><h3>' + p.name + '</h3><small>' + meta + '</small><div class="row"><div class="step"><button data-act="minus" data-i="' + i + '" aria-label="Уменьшить">−</button>' + c.q + '<button data-act="plus" data-i="' + i + '" aria-label="Увеличить">+</button></div><strong>' + money(price * c.q) + '</strong></div><button data-act="remove" class="remove" data-i="' + i + '">Удалить</button></div></div>';
  }).join('');
  show(body('Корзина', items ? items + sumLine() + '<p class="muted">Стоимость доставки, наличие и сроки пошива Марина подтвердит в переписке.</p>' + primary('checkout', 'Оформить заказ') + '<button class="under" data-act="catalog">Продолжить покупки</button>' : '<p>Корзина пока пуста.</p>' + primary('catalog', 'Открыть каталог')), 'cart');
}

function checkout() {
  show(body('Оформление', sumLine() + '<form id="order"><label for="delivery-type">Как получить заказ</label><select id="delivery-type"><option>Самовывоз в Казани (ул. Чистопольская)</option><option>Доставка по России (Яндекс / СДЭК / Почта / Ozon)</option></select><div id="place"><label for="city">Город</label><input id="city" maxlength="60" autocomplete="address-level2" placeholder="Укажите город" pattern=".*\\S.*"></div><label for="notes">Комментарий, если нужно</label><textarea id="notes" rows="3" maxlength="250" placeholder="Пожелания к цвету, подкладке, размеру или срокам"></textarea><p class="muted">Проверьте текст на следующем шаге и отправьте его Марине. Оплата после подтверждения заказа.</p><button type="submit" class="primary">Подготовить заказ ' + icon('arrow') + '</button></form>', 'cart'), 'checkout');
  const sel = $('#delivery-type');
  sel.value = delivery;
  $('#notes').value = note;
  $('#city').value = city;
  sel.onchange = () => {
    $('#place').hidden = sel.selectedIndex === 0;
    $('#city').required = sel.selectedIndex === 1;
  };
  sel.onchange();
  $('#order').onsubmit = e => {
    e.preventDefault();
    delivery = sel.value;
    city = $('#city').value.trim();
    note = $('#notes').value.trim();
    message = [
      'Здравствуйте, Марина! Хочу заказать в УЛЬСА:',
      ...cart.map(c => {
        const p = item(c.id);
        const detail = [c.variant, c.color].filter(Boolean).join(', ');
        return p.name + ' (' + detail + ') × ' + c.q + ' — ' + money(unitPrice(c) * c.q);
      }),
      'Товары на ' + money(total()),
      sel.selectedIndex ? 'Доставка — ' + city : delivery,
      note,
      'Подскажите, пожалуйста, наличие, варианты подкладки, сроки и итоговую сумму.'
    ].filter(Boolean).join('\n');
    send();
  };
}

const go = (link, label) => '<a href="' + link + '" target="_blank" rel="noopener noreferrer">' + label + icon('arrow', 'up') + '</a>';
const choice = (act, label) => '<button data-act="' + act + '">' + label + icon('arrow', 'up') + '</button>';

function send() {
  const txt = encodeURIComponent(message);
  show(body('Отправить заказ', '<p>Заказ ещё не отправлен. В Telegram или WhatsApp откроется черновик. Для ВК и MAX скопируйте текст и вставьте его в чат.</p><textarea rows="7" readonly aria-label="Текст заказа" id="draft"></textarea><button data-act="copy" class="under">Скопировать заказ</button><div class="choices">' + go(studio.telegram + '?text=' + txt, 'Telegram · Марина') + go(studio.whatsapp + '?text=' + txt, 'WhatsApp') + go(studio.vk, 'ВКонтакте') + choice('max', 'MAX') + '</div>' + (studio.qrImage || studio.sbpLink ? choice('qr', 'Уже согласовали сумму? Оплата по СБП') : '') + '<p class="notice" role="status"></p>', 'checkout'), 'send');
  $('#draft').value = message;
}

function contactMax() {
  if (studio.max) {
    window.open(studio.max, '_blank', 'noopener');
    return;
  }
  const back = panel.open && panel.className === 'send' ? 'send' : '';
  show(body('Написать в MAX', '<p>Скопируйте номер и найдите контакт в приложении MAX. Если профиль скрыт от поиска, позвоните или напишите в Telegram.</p><input id="draft" value="' + studio.phone + '" aria-label="Телефон мастерской" readonly><button data-act="copy" class="under">Скопировать номер</button><p class="notice" role="status"></p><div class="choices">' + go('https://web.max.ru/', 'Открыть MAX') + go('tel:' + studio.phone, 'Позвонить') + go(studio.telegram, 'Telegram') + '</div>', back), 'max');
}

async function copy() {
  const field = $('#draft'), feedback = $('.notice');
  try {
    await navigator.clipboard.writeText(field.value);
    feedback.textContent = 'Скопировано';
  } catch {
    field.select();
    feedback.textContent = document.execCommand('copy') ? 'Скопировано' : 'Скопируйте выделенный текст';
  }
}

function qr() {
  if (!studio.qrImage && !studio.sbpLink) return;
  show(body('Оплата по СБП', '<p>Оплачивайте только после подтверждения заказа. Укажите согласованную сумму с доставкой и проверьте получателя в банке.</p>' + (studio.qrImage ? '<img class="qr" src="' + studio.qrImage + '" alt="QR для оплаты через СБП">' : '') + (studio.sbpLink ? go(studio.sbpLink, 'Перейти в банк') : '') + '<p>Поступление оплаты подтвердит Марина в переписке.</p>', 'send'), 'qr');
}

document.addEventListener('click', e => {
  const b = e.target.closest('button,a');
  if (!b) return;
  if (b.matches('[data-filter]')) {
    filter = b.dataset.filter;
    list();
    return;
  }
  if (b.matches('dialog nav a')) panel.close();
  const { act, id } = b.dataset, i = Number(b.dataset.i);
  switch (act) {
    case 'menu': show(body('Меню', $('header nav').outerHTML), 'menu'); break;
    case 'close': panel.close(); break;
    case 'catalog': panel.close(); $('#catalog').scrollIntoView(); break;
    case 'feature': product(features[slide][0]); break;
    case 'prev': case 'next': hero(act === 'prev' ? -1 : 1); break;
    case 'liked': favorites(); break;
    case 'fav':
      liked = liked.includes(id) ? liked.filter(v => v !== id) : [...liked, id];
      sync();
      if (panel.open && panel.className === 'liked') favorites();
      break;
    case 'product': product(id); break;
    case 'previous': case 'following': gallery(act === 'previous' ? -1 : 1); break;
    case 'variant':
      variantIdx = i;
      document.querySelectorAll('[data-act=variant]').forEach((x, j) => x.setAttribute('aria-pressed', j === i));
      if (current.variants && current.variants[i]) $('#detail-price').textContent = money(current.variants[i].price);
      break;
    case 'color':
      color = i;
      document.querySelectorAll('[data-act=color]').forEach((x, j) => x.setAttribute('aria-pressed', j === i));
      break;
    case 'addCurrent': add(current, color, variantIdx); break;
    case 'add': add(item(id), 0, 0); break;
    case 'cart': basket(); break;
    case 'minus': case 'plus': case 'remove':
      if (act === 'remove' || (act === 'minus' && cart[i].q === 1)) cart.splice(i, 1);
      else cart[i].q = Math.min(99, cart[i].q + (act === 'minus' ? -1 : 1));
      sync();
      basket();
      break;
    case 'checkout': checkout(); break;
    case 'send': send(); break;
    case 'copy': copy(); break;
    case 'max': contactMax(); break;
    case 'qr': qr(); break;
  }
});

panel.addEventListener('click', e => {
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (e.clientX < r.left || e.clientY < r.top || e.clientY > r.bottom || e.clientX > r.right) panel.close();
});
panel.addEventListener('keydown', e => {
  if (panel.className === 'product' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) gallery(e.key === 'ArrowRight' ? 1 : -1);
});

if (studio.qrImage || studio.sbpLink) {
  $('#payment-info').textContent = 'После согласования итоговой суммы с Мариной откройте оплату по СБП в окне отправки заказа. Марина подтвердит поступление в переписке.';
}

list();
sync();
hero(0);
