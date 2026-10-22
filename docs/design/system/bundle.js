/* @ds-bundle: {"format":4,"namespace":"TripleN","components":[{"name":"Icon"},{"name":"Logo"},{"name":"Button"},{"name":"Badge"},{"name":"PriceTag"},{"name":"PatternSwatch"},{"name":"CutPicker"},{"name":"SizePicker"},{"name":"QuantityStepper"},{"name":"TextField"},{"name":"InlineMessage"},{"name":"ProductCard"},{"name":"SizeChart"},{"name":"SplitHeadline"},{"name":"RicRacDivider"},{"name":"AnnouncementBar"},{"name":"DetailCallout"},{"name":"CareLabel"},{"name":"HangTag"},{"name":"SocialFrame"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState;

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }
  function rest(props, omit) {
    var o = {};
    for (var k in props) if (Object.prototype.hasOwnProperty.call(props, k) && omit.indexOf(k) < 0) o[k] = props[k];
    return o;
  }

  /* ---------- Icon ---------- */
  var ICONS = {
"bag": "<path d=\"M5.5 8h13l-1 12h-11z\"/><path d=\"M9 10V7a3 3 0 0 1 6 0v3\"/>",
"heart": "<path d=\"M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z\"/>",
"search": "<circle cx=\"11\" cy=\"11\" r=\"6\"/><path d=\"M20 20l-4.6-4.6\"/>",
"user": "<circle cx=\"12\" cy=\"8.5\" r=\"3.5\"/><path d=\"M5 20c1.3-3.6 4-5.3 7-5.3s5.7 1.7 7 5.3\"/>",
"menu": "<path d=\"M4 7h16M4 12h16M4 17h10\"/>",
"close": "<path d=\"M6 6l12 12M18 6L6 18\"/>",
"chevron-down": "<path d=\"M6 9.5l6 6 6-6\"/>",
"chevron-right": "<path d=\"M9.5 6l6 6-6 6\"/>",
"plus": "<path d=\"M12 5v14M5 12h14\"/>",
"minus": "<path d=\"M5 12h14\"/>",
"check": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>",
"info": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 11v5.5\"/><path d=\"M12 7.6v.2\"/>",
"truck": "<path d=\"M3 6.5h11v10H3z\"/><path d=\"M14 9.5h3.8l3.2 3.6v3.4h-7\"/><circle cx=\"7\" cy=\"17.5\" r=\"1.7\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"1.7\"/>",
"return": "<path d=\"M9 5.5L5 9.5l4 4\"/><path d=\"M5 9.5h9.5a4.75 4.75 0 0 1 0 9.5H10\"/>",
"ruler": "<path d=\"M3.5 15.5L15.5 3.5l5 5-12 12z\"/><path d=\"M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2\"/>",
"chat": "<path d=\"M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.4 18.6z\"/>",
"moon": "<path d=\"M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z\"/>",
"sparkle": "<path d=\"M12 3.5c.7 4.3 2.9 6.6 7.2 7.3-4.3.7-6.5 3-7.2 7.3-.7-4.3-2.9-6.6-7.2-7.3 4.3-.7 6.5-3 7.2-7.3z\"/>",
"care-wash-30": "<path d=\"M3 8.5l2 10.5h14l2-10.5\"/><path d=\"M3 8.5c1.5 1.4 3 1.4 4.5 0s3-1.4 4.5 0 3 1.4 4.5 0 3-1.4 4.5 0\"/><circle cx=\"12\" cy=\"14.5\" r=\".9\" fill=\"currentColor\"/>",
"care-no-bleach": "<path d=\"M12 4.5l8.5 14.5h-17z\"/><path d=\"M6 8.5l12 12M18 8.5L6 20.5\"/>",
"care-iron-low": "<path d=\"M3 17.5h18l-1.6-5a3 3 0 0 0-2.9-2.1H7.5\"/><path d=\"M7.5 10.4V8h-3\"/><circle cx=\"12\" cy=\"14.6\" r=\".9\" fill=\"currentColor\"/>",
"care-no-tumble": "<path d=\"M4.5 4.5h15v15h-15z\"/><circle cx=\"12\" cy=\"12\" r=\"4.6\"/><path d=\"M4.5 4.5l15 15M19.5 4.5l-15 15\"/>",
"care-line-dry": "<path d=\"M4.5 4.5h15v15h-15z\"/><path d=\"M12 8v8\"/>",
"care-no-dryclean": "<circle cx=\"12\" cy=\"12\" r=\"7.5\"/><path d=\"M5.5 5.5l13 13M18.5 5.5l-13 13\"/>"
};
  var CARE_LABELS = {
    'care-wash-30': 'Cuci maks. 30°C',
    'care-no-bleach': 'Jangan diputihkan',
    'care-iron-low': 'Setrika suhu rendah',
    'care-no-tumble': 'Jangan dikeringkan mesin',
    'care-line-dry': 'Jemur digantung',
    'care-no-dryclean': 'Jangan dry clean'
  };
  function Icon(props) {
    var size = props.size || 24;
    var paths = ICONS[props.name] || '';
    var a11y = props.label ? { role: 'img', 'aria-label': props.label } : { 'aria-hidden': 'true' };
    return h('svg', Object.assign({
      className: cx('tn-icon', props.className),
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: props.strokeWidth || 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      focusable: 'false',
      dangerouslySetInnerHTML: { __html: (props.label ? '<title>' + String(props.label).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '</title>' : '') + paths }
    }, a11y));
  }
  Icon.names = Object.keys(ICONS);

  /* ---------- Logo ---------- */
  var LOGO_SRC = {
    lockup: { gold: '/_blob/654bee232fd2189cec13d4dddf115947', night: '/_blob/fffd3d2b087a0870d5856c7b52c44694', cream: '/_blob/d0ea1e86171cfd6ebd0814ff6435d7ab' },
    mark: { gold: '/_blob/5cf873d483cd2416472d58e2393d502f', night: '/_blob/5328e142982abbeaadc89cd39a83de1d', cream: '/_blob/51b55be97a0d8845e46d92ffd96b7be1' }
  };
  var LOGO_RATIO = { lockup: 1379 / 808, mark: 726 / 752 };
  function Logo(props) {
    var variant = props.variant || 'lockup';
    var ink = props.ink || 'gold';
    var height = props.height || (variant === 'mark' ? 48 : 56);
    var src = props.src || LOGO_SRC[variant][ink];
    return h('img', {
      className: cx('tn-logo', props.className),
      src: src, alt: props.alt == null ? 'TripleN' : props.alt,
      height: height, width: Math.round(height * LOGO_RATIO[variant]),
      style: props.style
    });
  }

  /* ---------- Button ---------- */
  function Button(props) {
    var variant = props.variant || 'primary';
    var size = props.size || 'md';
    var Tag = props.href ? 'a' : 'button';
    var o = rest(props, ['variant', 'size', 'icon', 'iconAfter', 'full', 'className', 'children']);
    if (Tag === 'button' && !o.type) o.type = 'button';
    o.className = cx('tn-btn', 'tn-btn--' + variant, 'tn-btn--' + size, props.full && 'tn-btn--full', !props.children && 'tn-btn--icon-only', props.className);
    return h(Tag, o,
      props.icon ? h(Icon, { name: props.icon, size: size === 'sm' ? 18 : 20 }) : null,
      props.children ? h('span', { className: 'tn-btn__label' }, props.children) : null,
      props.iconAfter ? h(Icon, { name: props.iconAfter, size: size === 'sm' ? 18 : 20 }) : null
    );
  }

  /* ---------- Badge ---------- */
  function Badge(props) {
    var tone = props.tone || 'neutral';
    return h('span', { className: cx('tn-badge', 'tn-badge--' + tone, props.className) }, props.children);
  }

  /* ---------- PriceTag ---------- */
  function formatIDR(n) {
    var s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return 'Rp ' + s;
  }
  function PriceTag(props) {
    var sale = props.compareAt && props.compareAt > props.price;
    var pct = sale ? Math.round((1 - props.price / props.compareAt) * 100) : 0;
    return h('div', { className: cx('tn-price', props.size === 'lg' && 'tn-price--lg', props.className) },
      h('span', { className: cx('tn-price__now', sale && 'tn-price__now--sale') }, formatIDR(props.price)),
      sale ? h('s', { className: 'tn-price__was' }, h('span', { className: 'tn-sr' }, 'Harga sebelumnya '), formatIDR(props.compareAt)) : null,
      sale && props.showSaving !== false ? h('span', { className: 'tn-price__save' }, 'Hemat ' + pct + '%') : null
    );
  }
  PriceTag.format = formatIDR;

  /* ---------- PatternSwatch ---------- */
  function patternStyle(p) {
    var c = p.color || 'var(--fabric-sky)';
    var g = p.ground || 'var(--fabric-cream)';
    switch (p.pattern) {
      case 'dot':
        return { backgroundColor: c, backgroundImage: 'radial-gradient(' + g + ' 18%, transparent 20%)', backgroundSize: '9px 9px', backgroundPosition: '0 0' };
      case 'gingham':
        return { backgroundColor: g, backgroundImage: 'linear-gradient(90deg, ' + c + ' 50%, transparent 50%), linear-gradient(' + c + ' 50%, transparent 50%)', backgroundSize: '10px 10px', backgroundBlendMode: 'multiply' };
      case 'stripe':
        return { backgroundColor: g, backgroundImage: 'repeating-linear-gradient(90deg, ' + c + ' 0 4px, transparent 4px 8px)' };
      case 'ticking':
        return { backgroundColor: g, backgroundImage: 'repeating-linear-gradient(90deg, ' + c + ' 0 2px, transparent 2px 7px)' };
      case 'image':
        return { backgroundColor: g, backgroundImage: 'url(' + p.image + ')', backgroundSize: 'cover', backgroundPosition: p.imagePosition || 'center' };
      default:
        return { backgroundColor: c };
    }
  }
  function PatternSwatch(props) {
    var size = props.size || 32;
    var inner = h('span', { className: 'tn-swatch__fill', style: Object.assign({ width: size, height: size }, patternStyle(props)) });
    if (!props.onClick) {
      return h('span', { className: cx('tn-swatch', props.selected && 'is-selected', props.className), role: 'img', 'aria-label': props.label, title: props.label }, inner);
    }
    return h('button', {
      type: 'button', className: cx('tn-swatch', 'tn-swatch--btn', props.selected && 'is-selected', props.className),
      'aria-pressed': !!props.selected, 'aria-label': props.label, title: props.label, onClick: props.onClick
    }, inner);
  }

  /* ---------- CutPicker ---------- */
  function CutPicker(props) {
    var name = props.name || 'cut';
    var _s = useState(props.defaultValue || (props.options[0] && props.options[0].value));
    var value = props.value != null ? props.value : _s[0];
    function pick(v) { if (props.value == null) _s[1](v); if (props.onChange) props.onChange(v); }
    return h('fieldset', { className: cx('tn-cut', props.className) },
      h('legend', { className: 'tn-field__label' }, props.legend || 'Potongan'),
      h('div', { className: 'tn-cut__row', role: 'radiogroup' },
        props.options.map(function (o) {
          var on = o.value === value;
          return h('label', { key: o.value, className: cx('tn-cut__opt', on && 'is-selected', o.disabled && 'is-disabled') },
            h('input', { type: 'radio', name: name, value: o.value, checked: on, disabled: o.disabled, onChange: function () { pick(o.value); } }),
            o.drawing ? h(CutDrawing, { kind: o.drawing }) : null,
            h('span', { className: 'tn-cut__label' }, o.label),
            o.detail ? h('span', { className: 'tn-cut__detail' }, o.detail) : null
          );
        })
      )
    );
  }
  /* small flat sketches of the four cuts */
  var CUT_PATHS = {
    'short-sleeve': 'M9 4l-5 3 2 5 3-1v9h10v-9l3 1 2-5-5-3c-.8 1.6-2.5 2.5-5 2.5S9.8 5.6 9 4z',
    'long-sleeve': 'M9 4L5 6.5 2.5 19l3 .6L8 10.5V20h10v-9.5l2.5 9.1 3-.6L21 6.5 17 4c-.8 1.6-2.5 2.5-4 2.5S9.8 5.6 9 4z',
    'short-legs': 'M6.5 6h13l1 9-5.5 1L13 10.5 11 16l-5.5-1z',
    'long-legs': 'M7.5 4h11l1.5 17h-4.2L13 9.5 10.2 21H6z'
  };
  function CutDrawing(props) {
    return h('svg', { className: 'tn-cut__drawing', width: 40, height: 40, viewBox: '0 0 26 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round', 'aria-hidden': 'true' },
      h('path', { d: CUT_PATHS[props.kind] }));
  }

  /* ---------- SizePicker ---------- */
  function SizePicker(props) {
    var sizes = props.sizes || [{ size: 'S' }, { size: 'M' }, { size: 'L' }, { size: 'XL' }, { size: 'XXL' }];
    var _s = useState(props.defaultValue || null);
    var value = props.value !== undefined ? props.value : _s[0];
    function pick(v) { if (props.value === undefined) _s[1](v); if (props.onChange) props.onChange(v); }
    return h('fieldset', { className: cx('tn-sizes', props.className) },
      h('div', { className: 'tn-sizes__head' },
        h('legend', { className: 'tn-field__label' }, props.legend || 'Ukuran'),
        props.onGuide ? h('button', { type: 'button', className: 'tn-link tn-sizes__guide', onClick: props.onGuide }, h(Icon, { name: 'ruler', size: 18 }), 'Panduan ukuran') : null
      ),
      h('div', { className: 'tn-sizes__row', role: 'radiogroup' },
        sizes.map(function (s) {
          var off = s.available === false;
          var on = s.size === value;
          return h('label', { key: s.size, className: cx('tn-size', on && 'is-selected', off && 'is-soldout') },
            h('input', { type: 'radio', name: props.name || 'size', value: s.size, checked: on, disabled: off, onChange: function () { pick(s.size); } }),
            h('span', null, s.size),
            off ? h('span', { className: 'tn-sr' }, ' — habis') : null
          );
        })
      ),
      props.note ? h('p', { className: 'tn-field__hint' }, props.note) : null
    );
  }

  /* ---------- QuantityStepper ---------- */
  function QuantityStepper(props) {
    var min = props.min == null ? 1 : props.min, max = props.max == null ? 10 : props.max;
    var _s = useState(props.defaultValue || min);
    var value = props.value != null ? props.value : _s[0];
    function set(v) { v = Math.max(min, Math.min(max, v)); if (props.value == null) _s[1](v); if (props.onChange) props.onChange(v); }
    return h('div', { className: cx('tn-qty', props.className), role: 'group', 'aria-label': props.label || 'Jumlah' },
      h('button', { type: 'button', className: 'tn-qty__btn', onClick: function () { set(value - 1); }, disabled: value <= min, 'aria-label': 'Kurangi' }, h(Icon, { name: 'minus', size: 18 })),
      h('output', { className: 'tn-qty__val', 'aria-live': 'polite' }, value),
      h('button', { type: 'button', className: 'tn-qty__btn', onClick: function () { set(value + 1); }, disabled: value >= max, 'aria-label': 'Tambah' }, h(Icon, { name: 'plus', size: 18 }))
    );
  }

  /* ---------- TextField ---------- */
  var fieldId = 0;
  function TextField(props) {
    var _id = useState(function () { return props.id || 'tn-field-' + (++fieldId); })[0];
    var o = rest(props, ['label', 'hint', 'error', 'className', 'id', 'action']);
    o.id = _id;
    o.className = 'tn-input';
    o['aria-invalid'] = props.error ? 'true' : undefined;
    o['aria-describedby'] = (props.hint || props.error) ? _id + '-msg' : undefined;
    return h('div', { className: cx('tn-field', props.error && 'is-error', props.className) },
      h('label', { className: 'tn-field__label', htmlFor: _id }, props.label),
      h('div', { className: 'tn-field__control' }, h('input', o), props.action || null),
      props.error ? h('p', { id: _id + '-msg', className: 'tn-field__error' }, h(Icon, { name: 'info', size: 16 }), props.error)
        : props.hint ? h('p', { id: _id + '-msg', className: 'tn-field__hint' }, props.hint) : null
    );
  }

  /* ---------- InlineMessage ---------- */
  function InlineMessage(props) {
    var tone = props.tone || 'info';
    var icon = props.icon || (tone === 'success' ? 'check' : tone === 'danger' ? 'info' : tone === 'gift' ? 'sparkle' : 'info');
    return h('div', { className: cx('tn-msg', 'tn-msg--' + tone, props.className), role: tone === 'danger' ? 'alert' : 'status' },
      h(Icon, { name: icon, size: 20 }),
      h('div', { className: 'tn-msg__body' }, props.title ? h('strong', null, props.title) : null, props.children)
    );
  }

  /* ---------- ProductCard ---------- */
  function ProductCard(props) {
    var Tag = props.href ? 'a' : 'div';
    return h('article', { className: cx('tn-card', props.soldOut && 'is-soldout', props.className) },
      h(Tag, { className: 'tn-card__link', href: props.href },
        h('div', { className: 'tn-card__media' },
          props.image ? h('img', { src: props.image, alt: props.imageAlt || props.name, loading: 'lazy', style: props.imagePosition ? { objectPosition: props.imagePosition } : null }) : null,
          props.hoverImage ? h('img', { className: 'tn-card__alt', src: props.hoverImage, alt: '', loading: 'lazy' }) : null,
          props.badge ? h('div', { className: 'tn-card__badge' }, h(Badge, { tone: props.badgeTone || 'new' }, props.badge)) : null
        ),
        h('div', { className: 'tn-card__body' },
          props.cut ? h('p', { className: 'tn-eyebrow' }, props.cut) : null,
          h('h3', { className: 'tn-card__name' }, props.name),
          h(PriceTag, { price: props.price, compareAt: props.compareAt, showSaving: false })
        )
      ),
      props.swatches && props.swatches.length ? h('div', { className: 'tn-card__swatches', 'aria-label': 'Motif lain' },
        props.swatches.slice(0, 4).map(function (s, i) { return h(PatternSwatch, Object.assign({ key: i, size: 18 }, s)); }),
        props.swatches.length > 4 ? h('span', { className: 'tn-card__more' }, '+' + (props.swatches.length - 4)) : null
      ) : null,
      props.onWishlist ? h('button', { type: 'button', className: cx('tn-card__wish', props.wishlisted && 'is-on'), 'aria-pressed': !!props.wishlisted, 'aria-label': 'Simpan ke wishlist', onClick: props.onWishlist }, h(Icon, { name: 'heart', size: 20 })) : null
    );
  }

  /* ---------- SizeChart ---------- */
  var SIZE_DATA = {
    'short-sleeve': { title: 'short sleeve', columns: ['Length', 'Chest', 'Shoulder', 'Sleeve'], labels: ['Panjang', 'Dada', 'Bahu', 'Lengan'],
      rows: [['S', 64, 100, 39, 22.5], ['M', 66, 104, 39, 22.5], ['L', 68, 108, 40, 23], ['XL', 70, 112, 42, 24], ['XXL', 74, 130, 48, 26]] },
    'long-pants': { title: 'long pants', columns: ['Length', 'Waist', 'Hip', 'Thigh'], labels: ['Panjang', 'Pinggang', 'Pinggul', 'Paha'],
      rows: [['S', 94, 76, 100, 56], ['M', 96, 76, 106, 60], ['L', 98, 76, 110, 64], ['XL', 98, 80, 112, 72], ['XXL', 104, 80, 140, 72]] }
  };
  function GarmentDrawing(props) {
    if (props.kind === 'long-pants') {
      return h('svg', { className: 'tn-chart__drawing', viewBox: '0 0 120 200', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M22 14h76l8 168H72L60 52 48 182H14z' }),
        h('path', { d: 'M22 26h76M14 170h34M72 170h34' }),
        h('path', { d: 'M56 26c-2 10-6 14-10 16M64 26c2 10 6 14 10 16', strokeDasharray: '2 3' }),
        h('path', { d: 'M54 26l6 10 6-10' })
      );
    }
    return h('svg', { className: 'tn-chart__drawing', viewBox: '0 0 160 160', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round', 'aria-hidden': 'true' },
      h('path', { d: 'M58 16L26 30 10 66l22 10 12-20v92h72V56l12 20 22-10-16-36-32-14c-4 10-12 15-22 15S62 26 58 16z' }),
      h('path', { d: 'M58 16l22 30 22-30M80 46v102' }),
      h('path', { d: 'M90 70h18v18H90z' }),
      h('path', { d: 'M14 58l22 10M146 58l-22 10' })
    );
  }
  function SizeChart(props) {
    var garment = props.garment || 'short-sleeve';
    var data = props.data || SIZE_DATA[garment];
    var hl = props.highlight;
    return h('figure', { className: cx('tn-chart', props.className) },
      h('div', { className: 'tn-chart__head' },
        h(SplitHeadline, { bold: 'Size', italic: 'chart.', size: 'md' }),
        h(Logo, { variant: 'mark', height: 40, alt: '' })
      ),
      h('div', { className: 'tn-chart__grid' },
        h('div', { className: 'tn-chart__scroll' },
          h('table', { className: 'tn-chart__table' },
            h('caption', { className: 'tn-sr' }, 'Ukuran ' + data.title + ' dalam sentimeter'),
            h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Size'),
              data.columns.map(function (c, i) { return h('th', { key: c, scope: 'col' }, c, h('span', { className: 'tn-chart__id' }, data.labels[i])); }))),
            h('tbody', null, data.rows.map(function (r) {
              return h('tr', { key: r[0], className: r[0] === hl ? 'is-hl' : null },
                h('th', { scope: 'row' }, r[0]),
                r.slice(1).map(function (v, i) { return h('td', { key: i }, String(v).replace('.', ',')); }));
            }))
          )
        ),
        h('div', { className: 'tn-chart__art' }, h(GarmentDrawing, { kind: garment }), h('p', { className: 'tn-chart__title' }, data.title))
      ),
      h('figcaption', { className: 'tn-chart__foot' }, h('span', null, 'Ukuran dalam sentimeter · toleransi ±1 cm'), h('span', null, 'triplen.collections'))
    );
  }
  SizeChart.data = SIZE_DATA;

  /* ---------- SplitHeadline ---------- */
  function SplitHeadline(props) {
    var Tag = props.as || 'h2';
    return h(Tag, { className: cx('tn-split', 'tn-split--' + (props.size || 'md'), props.tone === 'inverse' && 'tn-split--inverse', props.className) },
      h('span', { className: 'tn-split__bold' }, props.bold), ' ',
      h('em', { className: 'tn-split__italic' }, props.italic));
  }

  /* ---------- RicRacDivider ---------- */
  function RicRacDivider(props) {
    var tone = props.tone || 'plum';
    return h('div', { className: cx('tn-ricrac', 'tn-ricrac--' + tone, props.className), role: 'separator', 'aria-hidden': 'true' },
      h('svg', { width: '100%', height: 12, preserveAspectRatio: 'none' },
        h('defs', null, h('pattern', { id: 'tn-rr-' + tone, width: 16, height: 12, patternUnits: 'userSpaceOnUse' },
          h('path', { d: 'M0 6 C4 0, 4 0, 8 6 S12 12, 16 6', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }))),
        h('rect', { width: '100%', height: 12, fill: 'url(#tn-rr-' + tone + ')' })
      ));
  }

  /* ---------- AnnouncementBar ---------- */
  function AnnouncementBar(props) {
    return h('div', { className: cx('tn-announce', props.className), role: 'region', 'aria-label': 'Pengumuman' },
      props.icon !== false ? h(Icon, { name: props.icon || 'truck', size: 18 }) : null,
      h('p', null, props.children),
      props.href ? h('a', { className: 'tn-announce__link', href: props.href }, props.linkLabel || 'Lihat') : null
    );
  }

  /* ---------- DetailCallout ---------- */
  function DetailCallout(props) {
    var zoom = props.zoom || 1;
    var media = zoom > 1
      ? h('div', { className: 'tn-callout__media', role: 'img', 'aria-label': props.alt || props.label, style: { backgroundImage: 'url(' + props.image + ')', backgroundSize: (zoom * 100) + '% auto', backgroundPosition: props.position || 'center' } })
      : h('div', { className: 'tn-callout__media' }, h('img', { src: props.image, alt: props.alt || '', style: { objectPosition: props.position || 'center' } }));
    return h('figure', { className: cx('tn-callout', 'tn-callout--' + (props.shape || 'rect'), props.className) },
      media,
      h('figcaption', { className: 'tn-callout__label' }, props.label)
    );
  }

  /* ---------- CareLabel ---------- */
  function CareLabel(props) {
    var items = props.items || ['care-wash-30', 'care-no-bleach', 'care-iron-low', 'care-no-tumble', 'care-line-dry'];
    return h('ul', { className: cx('tn-care', props.compact && 'tn-care--compact', props.className), 'aria-label': 'Petunjuk perawatan' },
      items.map(function (k) {
        return h('li', { key: k }, h(Icon, { name: k, size: props.compact ? 20 : 28 }), props.compact ? h('span', { className: 'tn-sr' }, CARE_LABELS[k]) : h('span', null, CARE_LABELS[k]));
      }));
  }
  CareLabel.labels = CARE_LABELS;

  /* ---------- HangTag ---------- */
  function HangTag(props) {
    var side = props.side || 'front';
    if (side === 'front') {
      return h('div', { className: 'tn-tag tn-tag--front', role: 'img', 'aria-label': 'Hang tag TripleN, depan' },
        h('span', { className: 'tn-tag__hole' }),
        h('div', { className: 'tn-tag__piping' }),
        h(Logo, { variant: 'mark', ink: 'gold', height: 112, alt: '' }),
        h('p', { className: 'tn-tag__line' }, props.tagline || 'Refined comfort.')
      );
    }
    return h('div', { className: 'tn-tag tn-tag--back', role: 'img', 'aria-label': 'Hang tag TripleN, belakang' },
      h('span', { className: 'tn-tag__hole' }),
      h('p', { className: 'tn-eyebrow' }, props.cut || 'SHORT SLEEVE · LONG LEGS'),
      h('p', { className: 'tn-tag__name' }, props.product || 'Sky Gingham Set'),
      h('div', { className: 'tn-tag__size' }, h('span', null, 'Size'), h('strong', null, props.size || 'M')),
      h(CareLabel, { compact: true, items: props.care }),
      h('p', { className: 'tn-tag__meta' }, h('span', null, props.composition || '100% katun'), props.price != null ? h('strong', { className: 'tn-tag__price' }, formatIDR(props.price)) : null),
      h('div', { className: 'tn-tag__sku' }, h('span', { className: 'tn-tag__bars', 'aria-hidden': 'true' }), h('span', null, props.sku || 'TN-SKYG-SSLL-M'))
    );
  }

  /* ---------- SocialFrame ---------- */
  var SOCIAL = { post: [1080, 1350], story: [1080, 1920], square: [1080, 1080] };
  function SocialFrame(props) {
    var fmt = props.format || 'post';
    var tone = props.tone || 'linen';
    var dims = SOCIAL[fmt];
    var w = props.width || 270;
    var scale = w / dims[0];
    return h('div', { className: 'tn-social-wrap', style: { width: w, height: dims[1] * scale } },
      h('div', { className: cx('tn-social', 'tn-social--' + tone, 'tn-social--' + fmt), style: { width: dims[0], height: dims[1], transform: 'scale(' + scale + ')' } },
        props.image ? h('div', { className: 'tn-social__media' }, h('img', { src: props.image, alt: '', style: props.imagePosition ? { objectPosition: props.imagePosition } : null })) : null,
        h('div', { className: 'tn-social__copy' },
          props.eyebrow ? h('p', { className: 'tn-social__eyebrow' }, props.eyebrow) : null,
          h(SplitHeadline, { bold: props.bold || 'New', italic: props.italic || 'in.', size: 'social', as: 'p', tone: tone === 'plum' ? 'inverse' : null }),
          props.line ? h('p', { className: 'tn-social__line' }, props.line) : null
        ),
        h('div', { className: 'tn-social__mark' }, h(Logo, { variant: 'mark', ink: tone === 'plum' ? 'gold' : 'gold', height: 120, alt: '' })),
        props.handle !== false ? h('p', { className: 'tn-social__handle' }, '@triplen.collections') : null
      )
    );
  }

  var api = { Icon: Icon, Logo: Logo, Button: Button, Badge: Badge, PriceTag: PriceTag, PatternSwatch: PatternSwatch, CutPicker: CutPicker, SizePicker: SizePicker, QuantityStepper: QuantityStepper, TextField: TextField, InlineMessage: InlineMessage, ProductCard: ProductCard, SizeChart: SizeChart, SplitHeadline: SplitHeadline, RicRacDivider: RicRacDivider, AnnouncementBar: AnnouncementBar, DetailCallout: DetailCallout, CareLabel: CareLabel, HangTag: HangTag, SocialFrame: SocialFrame, formatIDR: formatIDR };
  window.TripleN = Object.assign(window.TripleN || {}, api);
})();
