/* core.js: shared helpers + Overview + M0 */
window.MM = { lang: 'ar' };
(function () {
  const { useState, useEffect, useRef } = React;
  const html = htm.bind(React.createElement);
  const t = (ar, en) => (MM.lang === 'ar' ? ar : en);
  const tp = (p) => (Array.isArray(p) ? t(p[0], p[1]) : p);

  const Icon = ({ n, size = 18, className = '', style }) => {
    const C = window.LucideReact && window.LucideReact[n];
    return C ? html`<${C} size=${size} className=${className} style=${style} strokeWidth=${1.9} aria-hidden="true" />`
      : html`<span style=${{ display: 'inline-block', width: size, height: size }}></span>`;
  };
  const EM = ({ children }) => html`<span className="editme"><${Icon} n="PencilLine" size=${12} />EDIT_ME${children ? html`<span style=${{ opacity: .85 }}>· ${children}</span>` : null}</span>`;

  function useLocal(key, init) {
    const [v, setV] = useState(() => {
      try { const s = localStorage.getItem('t26.' + key); return s ? JSON.parse(s) : init; } catch (e) { return init; }
    });
    useEffect(() => { try { localStorage.setItem('t26.' + key, JSON.stringify(v)); } catch (e) { } }, [key, v]);
    return [v, setV];
  }
  function useWidth(ref) {
    const [w, setW] = useState(600);
    useEffect(() => {
      if (!ref.current) return;
      const ro = new ResizeObserver((es) => { for (const e of es) setW(Math.max(200, e.contentRect.width)); });
      ro.observe(ref.current);
      return () => ro.disconnect();
    }, []);
    return w;
  }
  function useInterval(fn, ms) {
    const r = useRef(fn); r.current = fn;
    useEffect(() => { if (ms == null) return; const id = setInterval(() => r.current(), ms); return () => clearInterval(id); }, [ms]);
  }

  /* maze text -> wall bytes (N=8 E=4 S=2 W=1, the semester's MM_WALL order) */
  const N_ = 8, E_ = 4, S_ = 2, W_ = 1;
  const BIT = [N_, E_, S_, W_];
  const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0];
  function parseMaze(lines) {
    const n = (lines[0].length - 1) / 4, w = new Array(n * n).fill(0);
    const set = (x, y, b) => { if (x >= 0 && y >= 0 && x < n && y < n) w[y * n + x] |= b; };
    for (let r = 0; r <= n; r++) {
      const L = lines[2 * r];
      for (let x = 0; x < n; x++) if (L.substr(4 * x + 1, 3) === '---') { set(x, n - r, S_); set(x, n - 1 - r, N_); }
    }
    for (let r = 0; r < n; r++) {
      const L = lines[2 * r + 1], y = n - 1 - r;
      for (let x = 0; x <= n; x++) if (L[4 * x] === '|') { set(x, y, W_); set(x - 1, y, E_); }
    }
    return { n, w };
  }

  const Card = ({ children, className = '', style }) => html`<div className=${'glass p-4 sm:p-5 ' + className} style=${style}>${children}</div>`;
  const H2 = ({ icon, color = '#06B6D4', title, sub, right }) => html`
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="flex items-start gap-3">
        <span className="mt-1 grid place-items-center w-10 h-10 rounded-xl" style=${{ background: color + '22', color, boxShadow: '0 0 18px ' + color + '33' }}><${Icon} n=${icon} size=${20} /></span>
        <div><h2 className="text-2xl sm:text-[28px] font-extrabold leading-tight text-white" style=${{ textWrap: 'balance' }}>${title}</h2>${sub ? html`<p className="text-slate-400 text-[15px] mt-1 max-w-3xl">${sub}</p>` : null}</div>
      </div>${right || null}
    </div>`;
  const Callout = ({ tone = 'cy', icon = 'Info', title, children }) => {
    const c = { cy: '#06B6D4', em: '#10B981', am: '#F59E0B', ro: '#F43F5E', vi: '#A78BFA' }[tone];
    return html`<div className="rounded-xl p-3.5 text-[15px] leading-relaxed" style=${{ background: c + '14', border: '1px solid ' + c + '55' }}>
      <div className="flex items-center gap-2 font-bold mb-1" style=${{ color: c }}><${Icon} n=${icon} size=${17} />${title}</div>
      <div className="text-slate-200">${children}</div></div>`;
  };
  const Seg = ({ value, onChange, opts }) => html`<div className="inline-flex flex-wrap gap-1 p-1 rounded-xl glass2">
    ${opts.map((o) => html`<button key=${o[0]} className=${'btn !min-h-[36px] !px-3 ' + (value === o[0] ? 'on' : '')} style=${value === o[0] ? null : { background: 'transparent', borderColor: 'transparent' }} onClick=${() => onChange(o[0])}>${o[1]}</button>`)}
  </div>`;
  const Toggle = ({ on, onChange, label, color = '#06B6D4' }) => html`<button className="btn !min-h-[36px] !px-3" aria-pressed=${on} onClick=${() => onChange(!on)}
    style=${on ? { borderColor: color, background: color + '22', color: '#fff' } : null}>
    <span className="inline-block w-7 h-4 rounded-full relative transition" style=${{ background: on ? color : '#334155' }}><span className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all" style=${{ insetInlineStart: on ? '14px' : '2px' }}></span></span>${label}</button>`;
  const CopyBtn = ({ text }) => {
    const [ok, setOk] = useState(false);
    return html`<button className="btn !min-h-[32px] !px-2.5 text-xs" onClick=${() => { try { navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1400); }, () => { }); } catch (e) { } }}>
      <${Icon} n=${ok ? 'Check' : 'Copy'} size=${14} />${ok ? t('تم النسخ', 'Copied') : t('نسخ', 'Copy')}</button>`;
  };
  const Code = ({ code, title }) => html`<div className="glass2 overflow-hidden">
    <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-700/50 ltr"><span className="mono text-xs text-slate-400">${title}</span><${CopyBtn} text=${code} /></div>
    <pre className="p-3 text-[12.5px] leading-relaxed mono text-cyan-100 m-0">${code}</pre></div>`;

  Object.assign(MM, { html, t, tp, Icon, EM, useLocal, useWidth, useInterval, parseMaze, BIT, DX, DY, Card, H2, Callout, Seg, Toggle, CopyBtn, Code });

  /* ===================== OVERVIEW ===================== */
  const MS = [
    { id: 'M0', st: 'done', ic: 'Flag', ar: 'الانطلاق', en: 'Kickoff', go: 'm0', d: [['تسجيل الفريق T26، الأدوار، قراءة القواعد وأبعاد المتاهة', 'Team T26 sign-up, roles, rules and maze dimensions']] },
    { id: 'M1', st: 'done', ic: 'Network', ar: 'المحاكاة والـFlood-Fill', en: 'Simulation & flood-fill', go: 'm1', d: [['solver.c كامل: استكشاف، رجوع، speed run', 'Full solver.c: explore, return, speed run'], ['متاهة t26_custom (16×16) يفشل فيها wall-follower', 't26_custom maze (16×16) where the wall-follower fails'], ['أقصر مسار 80 خلية و45 ربع دورة', 'Shortest path: 80 cells, 45 quarter turns']] },
    { id: 'M2', st: 'done', ic: 'Box', ar: 'الهيكل ثلاثي الأبعاد', en: '3D chassis', go: 'm2', d: [['micromouse_chassis.stl بأبعاد 90×96×22 mm (ملف بتاريخ 2026-10-26)', 'micromouse_chassis.stl, 90 × 96 × 22 mm (file dated 2026-10-26)'], ['فاصل caster بسماكة 3.7 mm', '3.7 mm caster spacer'], ['توزيع المحركات والبطارية', 'Motor and battery placement']] },
    { id: 'M3', st: 'active', ic: 'Cpu', ar: 'الإلكترونيات والتشغيل', en: 'Electronics & bring-up', go: 'm3', d: [['مخطط rev 4 (2026-11-09) و PCB بطبقتين 90×96 mm', 'Schematic rev 4 (2026-11-09) and 2-layer 90 × 96 mm PCB'], ['خريطة الأرجل في robot_config.h', 'Pin map in robot_config.h'], ['اختبارات مستقلة: محركات، ToF بـ10 Hz، أزرار، LED، راديو مطفأ', 'Stand-alone tests: motors, ToF at 10 Hz, buttons, LED, radios off']] },
    { id: 'M4', st: 'locked', ic: 'Gauge', ar: 'الإنكودر', en: 'Encoders', d: [['TICKS_PER_MM من اختبار المتر', 'TICKS_PER_MM from the 1 m ruler test'], ['عدّ بالمقاطعات ثم PCNT', 'Interrupt counting, then PCNT']] },
    { id: 'M5', st: 'locked', ic: 'MoveUp', ar: 'الخط المستقيم', en: 'Straight line', d: [['تحكم بالخط المستقيم، توسيط بين الجدران، منحنى سرعة', 'Straight-line control, wall centring, speed profile']] },
    { id: 'M6', st: 'locked', ic: 'RotateCw', ar: 'الدوران', en: 'Turns', d: [['دوران 90° = π × TRACK_WIDTH_MM / 4', '90° turn = π × TRACK_WIDTH_MM / 4'], ['اختبار العشر دورات + الجايرو', 'Ten-spin test + gyro']] },
    { id: 'M7', st: 'locked', ic: 'ScanLine', ar: 'قراءة الجدران و Reset', en: 'Wall sensing & reset', d: [['عتبات WALL_*_MM من البيانات', 'WALL_*_MM thresholds from data'], ['زر البدء وزر إعادة البدء', 'Start and reset buttons']] },
    { id: 'M8', st: 'locked', ic: 'Trophy', ar: 'يوم السباق', en: 'Race day', d: [['تشغيلات كاملة على المتاهة الحقيقية', 'Full runs on the real maze']] }
  ];

  function Roadmap() {
    const [sel, setSel] = useState('M3');
    const m = MS.find((x) => x.id === sel);
    const col = (s) => (s === 'done' ? '#10B981' : s === 'active' ? '#06B6D4' : '#475569');
    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-lg font-bold text-white flex items-center gap-2"><${Icon} n="Route" className="text-cyan-400" />${t('خارطة الطريق', 'Roadmap')}</h3>
        <div className="flex flex-wrap gap-2 text-xs"><span className="chip" style=${{ color: '#6EE7B7', borderColor: '#10B98166' }}>● ${t('مكتمل', 'Completed')}</span><span className="chip" style=${{ color: '#67E8F9', borderColor: '#06B6D466' }}>● ${t('الحالي', 'Active')}</span><span className="chip text-slate-400">● ${t('قادم (معاينة)', 'Upcoming preview')}</span></div>
      </div>
      <div className="scroll pb-2"><div className="relative min-w-[680px] px-2 pt-3 pb-1 ltr">
        <svg className="absolute inset-x-0 top-[34px] w-full h-3" preserveAspectRatio="none" viewBox="0 0 100 4"><line x1="4" x2="96" y1="2" y2="2" stroke="#334155" strokeWidth="1.2" /><line x1="4" x2="40" y1="2" y2="2" stroke="#10B981" strokeWidth="1.2" /><line x1="40" x2="45" y1="2" y2="2" stroke="#06B6D4" strokeWidth="1.2" className="trace" /></svg>
        <div className="relative grid grid-cols-9 gap-1">${MS.map((x) => html`<button key=${x.id} onClick=${() => setSel(x.id)} className="flex flex-col items-center gap-1.5 group">
          <span className=${'grid place-items-center w-12 h-12 rounded-full border-2 transition ' + (x.st === 'active' ? 'pulse' : '')} style=${{ borderColor: col(x.st), background: sel === x.id ? col(x.st) + '33' : '#0B0F19', color: col(x.st), boxShadow: x.st !== 'locked' ? '0 0 16px ' + col(x.st) + '55' : 'none' }}>
            <${Icon} n=${x.st === 'locked' ? 'Lock' : x.ic} size=${19} /></span>
          <span className="mono text-sm font-bold" style=${{ color: col(x.st) }}>${x.id}</span>
          <span className="text-[12px] leading-tight text-center text-slate-300 px-0.5" dir=${MM.lang === 'ar' ? 'rtl' : 'ltr'}>${t(x.ar, x.en)}</span></button>`)}</div>
      </div></div>
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] items-start fadein" key=${sel}>
        <div className="glass2 p-3.5">
          <div className="flex flex-wrap items-center gap-2 mb-2"><span className="mono font-bold text-white">${m.id}</span><span className="font-bold text-white">${t(m.ar, m.en)}</span>
            <span className="chip" style=${{ color: col(m.st), borderColor: col(m.st) + '77' }}>${m.st === 'done' ? t('مكتمل', 'Completed') : m.st === 'active' ? t('قيد العمل الآن', 'In progress') : t('مقفل', 'Locked')}</span>
            <span className="text-sm text-slate-400">${t('الموعد:', 'Deadline:')}</span><${EM}>${t('التاريخ', 'date')}<//></div>
          <ul className="space-y-1 text-[15px] text-slate-200">${m.d.map((d, i) => html`<li key=${i} className="flex gap-2"><${Icon} n=${m.st === 'locked' ? 'Circle' : 'CheckCircle2'} size=${16} className="mt-1 shrink-0" style=${{ color: col(m.st) }} />${tp(d)}</li>`)}</ul>
        </div>
        ${m.go ? html`<a href=${'#' + m.go} className="btn on self-start">${t('افتح القسم', 'Open section')}<${Icon} n=${MM.lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'} size=${16} /></a>` : null}
      </div>
    <//>`;
  }

  function Grade() {
    const r = 15.9, c = 2 * Math.PI * r;
    return html`<${Card}>
      <h3 className="font-bold text-white mb-3 flex items-center gap-2"><${Icon} n="PieChart" className="text-emerald-400" />${t('توزيع العلامة', 'Grading split')}</h3>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 36 36" className="w-28 h-28 shrink-0 -rotate-90"><circle cx="18" cy="18" r=${r} fill="none" stroke="#1E293B" strokeWidth="4.2" />
          <circle cx="18" cy="18" r=${r} fill="none" stroke="#10B981" strokeWidth="4.2" strokeDasharray=${c * .7 + ' ' + c} />
          <circle cx="18" cy="18" r=${r} fill="none" stroke="#F59E0B" strokeWidth="4.2" strokeDasharray=${c * .3 + ' ' + c} strokeDashoffset=${-c * .7} /></svg>
        <div className="space-y-2"><div><span className="text-3xl font-extrabold text-emerald-400">70%</span> <span className="text-slate-300">${t('علامة الفريق', 'team')}</span></div>
          <div><span className="text-3xl font-extrabold text-amber-400">30%</span> <span className="text-slate-300">${t('فردي: مناقشة كل عضو', 'individual: each member is questioned')}</span></div></div>
      </div>
      <p className="text-sm text-slate-400 mt-3">${t('M3 فيها أسئلة فردية كاملة. كل عضو يشرح الروبوت كله، لا جزءه فقط.', 'M3 has full individual questioning. Every member explains the whole robot, not just their part.')}</p>
    <//>`;
  }

  function RobotStrip() {
    const items = [
      ['Cpu', '#06B6D4', 'LilyGO T7-S3', 'ESP32-S3 N16R8'], ['Zap', '#A78BFA', 'DRV8833', '2 × GA12-N20 6 V + encoder'],
      ['Radar', '#22D3EE', '3 × VL53L0X', 'L · F · R @ 0x30–0x32'], ['Compass', '#22D3EE', 'MPU6500', 'GY-6500 @ 0x68'],
      ['BatteryCharging', '#F59E0B', '2S LiPo 7.4 V', 'TSR 1-2450 → 5 V'], ['Ruler', '#10B981', '90 × 96 mm', t('PCB والهيكل، ارتفاع 22 mm', 'PCB and chassis, 22 mm tall')]
    ];
    return html`<div className="grid gap-2.5" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(10.5rem,1fr))' }}>
      ${items.map((x) => html`<div key=${x[2]} className="glass2 p-3 flex items-center gap-3"><span className="grid place-items-center w-9 h-9 rounded-lg shrink-0" style=${{ background: x[1] + '1f', color: x[1] }}><${Icon} n=${x[0]} size=${18} /></span>
        <div className="leading-tight"><div className="font-bold text-white text-[15px] ltr" style=${{ textAlign: 'start' }}>${x[2]}</div><div className="text-[12.5px] text-slate-400">${x[3]}</div></div></div>`)}
    </div>`;
  }

  const MEMBERS = ['@3mrRa', '@omarta5man', '@BraaHalaseh', '@Anas-MAD-h'];
  const ROLES = [
    { k: 'alg', ic: 'BrainCircuit', c: '#06B6D4', ar: 'قائد الخوارزمية', en: 'Algorithm Lead', own: [['solver.c: الخريطة، الـFlood-Fill، الاستكشاف والـspeed run', 'solver.c: map, flood-fill, explore and speed run'], ['تقرير الخريطة mm_map_* والمتاهات المخصصة', 'Map dump mm_map_* and custom mazes']] },
    { k: 'mech', ic: 'Box', c: '#10B981', ar: 'قائد الميكانيك', en: 'Mechanical Lead', own: [['الهيكل STL، فاصل الـcaster، حوامل الحساسات', 'Chassis STL, caster spacer, sensor brackets'], ['مركز الكتلة، الخلوص الأرضي، حجم الدوران', 'Centre of mass, ground clearance, turning envelope']] },
    { k: 'elec', ic: 'CircuitBoard', c: '#F59E0B', ar: 'قائد الإلكترونيات', en: 'Electronics Lead', own: [['المخطط والـPCB، الطاقة، خريطة الأرجل', 'Schematic and PCB, power, pin map'], ['ترتيب الـbring-up واختبارات M3', 'Bring-up order and M3 tests']] },
    { k: 'mot', ic: 'Gauge', c: '#A78BFA', ar: 'قائد الحركة', en: 'Motion Lead', own: [['hal_esp32.cpp: الإنكودر، الخط المستقيم، الدوران', 'hal_esp32.cpp: encoders, straight line, turns'], ['معايرة TICKS_PER_MM و TRACK_WIDTH_MM', 'Calibrating TICKS_PER_MM and TRACK_WIDTH_MM']] }
  ];
  function Team() {
    const [own, setOwn] = useLocal('roles', {});
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white flex items-center gap-2 text-lg"><${Icon} n="Users" className="text-cyan-400" />${t('مصفوفة أدوار الفريق', 'Team roles matrix')}</h3>
        <span className="text-sm text-slate-400">${t('اختر صاحب كل دور، يُحفظ على جهازك', 'Pick each role\'s owner; saved on this device')}</span>
      </div>
      <div className="grid gap-3" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(15rem,1fr))' }}>
        ${ROLES.map((r) => html`<div key=${r.k} className="glass2 p-3.5" style=${{ borderTop: '2px solid ' + r.c }}>
          <div className="flex items-center gap-2 mb-2"><${Icon} n=${r.ic} style=${{ color: r.c }} /><span className="font-bold text-white">${t(r.ar, r.en)}</span></div>
          <label className="text-xs text-slate-400 block mb-1" htmlFor=${'own-' + r.k}>${t('المسؤول', 'Owner')}</label>
          <div className="flex items-center gap-2 mb-2"><select id=${'own-' + r.k} className="w-full mono text-sm" value=${own[r.k] || ''} onChange=${(e) => setOwn({ ...own, [r.k]: e.target.value })}>
            <option value="">— ${t('لم يُحدد', 'unassigned')} —</option>${MEMBERS.map((m) => html`<option key=${m} value=${m}>${m}</option>`)}</select>${own[r.k] ? null : html`<${EM} />`}</div>
          <ul className="text-[14px] text-slate-300 space-y-1">${r.own.map((o, i) => html`<li key=${i} className="flex gap-1.5"><span style=${{ color: r.c }}>▸</span>${tp(o)}</li>`)}</ul>
        </div>`)}
      </div>
      <div className="mt-3"><${Callout} tone="am" icon="AlertTriangle" title=${t('قاعدة ذهبية', 'Golden rule')}>${t('الدور يحدد من يملك العمل، لكن الدكتور يسأل أي عضو عن أي جزء. الأعضاء حسب Project.md: ', 'A role says who owns the work, but the examiner asks any member about any part. Members per Project.md: ')}<span className="mono ltr">${MEMBERS.join('  ')}</span><//></div>
    <//>`;
  }

  function Overview() {
    return html`<div className="space-y-5 fadein">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] items-stretch">
        <div className="flex flex-col justify-center gap-3">
          <div className="flex flex-wrap gap-2"><span className="chip text-cyan-300" style=${{ borderColor: '#06B6D466' }}>ENCS4380 · Interfacing Techniques</span><span className="chip text-slate-300">2026/27 · S1</span><span className="chip text-emerald-300" style=${{ borderColor: '#10B98166' }}>Team T26</span></div>
          <h1 className="text-[34px] sm:text-[46px] font-extrabold leading-[1.08] text-white" style=${{ letterSpacing: '-.02em', textWrap: 'balance' }}>${t('منصة تحضير الفريق لروبوت T26 Micromouse', 'T26 Micromouse team study hub')}</h1>
          <p className="text-[17px] text-slate-300 max-w-2xl">${t('كل شيء حتى M3 من ملفاتنا الحقيقية: المخطط rev 4، الـPCB، الهيكل STL وكود solver.c. محاكيات تعمل فعلاً، ثم تدريب على أسئلة المناقشة.', 'Everything up to M3, from our real files: schematic rev 4, PCB, chassis STL and solver.c. Working simulators, then practice for the oral questions.')}</p>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">${t('اسم الروبوت:', 'Robot name:')} <${EM}>${t('في solver.c مكتوب "X"', 'solver.c says "X"')}<//></div>
          <div className="flex flex-wrap gap-2 pt-1"><a className="btn on" href="#m3"><${Icon} n="Cpu" size=${16} />${t('ابدأ بـ M3 (الحالي)', 'Start with M3 (active)')}</a><a className="btn" href="#viva"><${Icon} n="GraduationCap" size=${16} />${t('جهّز حالك للمناقشة', 'Viva trainer')}</a></div>
        </div>
        <${Grade} />
      </div>
      <${Roadmap} />
      <${RobotStrip} />
      <${Team} />
    </div>`;
  }

  /* ===================== M0 ===================== */
  function MazeBlueprint() {
    const [size, setSize] = useState(8);
    const [dims, setDims] = useState(true), [walls, setWalls] = useState(true), [robot, setRobot] = useState(true);
    const ref = useRef(null); const W = useWidth(ref);
    const m = MM.parseMaze(size === 8 ? MMD.MAZE8 : MMD.MAZE4), n = m.n;
    const P = 180, T = 12, S = n * P + T, k = W / S, fs = 13 / k;
    const gx = size === 8 ? [3, 4] : [2, 2];
    const X = (x) => T / 2 + x * P, Y = (y) => S - T / 2 - y * P;
    const els = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = m.w[y * n + x];
      if (walls || x === 0 || y === 0 || x === n - 1 || y === n - 1) {
        const draw = (cond, x1, y1, x2, y2) => { if (cond) els.push(html`<line key=${els.length} x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke="#E2E8F0" strokeWidth=${T} strokeLinecap="square" opacity=${walls ? 1 : .9} />`); };
        const onEdge = (b) => (b === 8 && y === n - 1) || (b === 4 && x === n - 1) || (b === 2 && y === 0) || (b === 1 && x === 0);
        [8, 4, 2, 1].forEach((b) => { if ((v & b) && (walls || onEdge(b))) { if (b === 8) draw(1, X(x), Y(y + 1), X(x + 1), Y(y + 1)); if (b === 4) draw(1, X(x + 1), Y(y), X(x + 1), Y(y + 1)); if (b === 2 && y === 0) draw(1, X(x), Y(0), X(x + 1), Y(0)); if (b === 1 && x === 0) draw(1, X(0), Y(y), X(0), Y(y + 1)); } });
      }
    }
    const posts = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) posts.push(html`<rect key=${i + '-' + j} x=${X(i) - T / 2} y=${Y(j) - T / 2} width=${T} height=${T} fill="#F59E0B" />`);
    const goalR = html`<rect x=${X(gx[0]) + T / 2} y=${Y(gx[1] + 1) + T / 2} width=${(gx[1] - gx[0] + 1) * P - T} height=${(gx[1] - gx[0] + 1) * P - T} fill="#10B98133" stroke="#10B981" strokeWidth=${3 / k} strokeDasharray=${6 / k + ' ' + 4 / k} />`;
    const rw = 90, rl = 96, cx = X(0) + P / 2, cy = Y(0) - P / 2;
    const arrow = (x1, y1, x2, y2, label, col, off = 0) => html`<g>
      <line x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke=${col} strokeWidth=${1.6 / k} markerStart="url(#ah)" markerEnd="url(#ah)" />
      <text x=${(x1 + x2) / 2 + (y1 === y2 ? 0 : off)} y=${(y1 + y2) / 2 + (y1 === y2 ? off : 0)} fill=${col} fontSize=${fs} textAnchor="middle" dominantBaseline="middle" className="m" style=${{ paintOrder: 'stroke', stroke: '#0B0F19', strokeWidth: 4 / k }}>${label}</text></g>`;
    const dc = n === 8 ? 1 : 1;
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <${MM.Seg} value=${size} onChange=${setSize} opts=${[[8, t('متاهة المختبر 8×8', 'Lab maze 8×8')], [4, t('عرض 4×4', 'Demo 4×4')]]} />
        <div className="flex flex-wrap gap-2"><${MM.Toggle} on=${dims} onChange=${setDims} label=${t('الأبعاد', 'Dimensions')} color="#F59E0B" /><${MM.Toggle} on=${walls} onChange=${setWalls} label=${t('جدران التدريب', 'Practice walls')} /><${MM.Toggle} on=${robot} onChange=${setRobot} label=${t('روبوتنا بالمقياس', 'Our robot to scale')} color="#10B981" /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div ref=${ref} className="ltr rounded-xl overflow-hidden" style=${{ background: '#0A1220' }}>
          <svg viewBox=${'0 0 ' + S + ' ' + S} width="100%" style=${{ display: 'block', aspectRatio: '1' }} role="img" aria-label="maze blueprint">
            <defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#FBBF24" /></marker>
              <pattern id="gp" width=${P} height=${P} patternUnits="userSpaceOnUse" x=${T / 2} y=${T / 2}><path d=${'M ' + P + ' 0 L 0 0 0 ' + P} fill="none" stroke="#1E3A5F" strokeWidth=${1 / k} /></pattern></defs>
            <rect width=${S} height=${S} fill="url(#gp)" />
            ${goalR}
            <text x=${X(gx[0]) + (gx[1] - gx[0] + 1) * P / 2} y=${Y(gx[1] + 1) + (gx[1] - gx[0] + 1) * P / 2} fill="#6EE7B7" fontSize=${fs * 1.1} textAnchor="middle" dominantBaseline="middle" fontWeight="700">${t('الهدف', 'GOAL')} (${gx[0]},${gx[0]})${gx[1] !== gx[0] ? '–(' + gx[1] + ',' + gx[1] + ')' : ''}</text>
            <rect x=${X(0) + T / 2} y=${Y(1) + T / 2} width=${P - T} height=${P - T} fill="#06B6D422" />
            ${els}${posts}
            ${robot ? html`<g><rect x=${cx - rw / 2} y=${cy - rl / 2} width=${rw} height=${rl} rx="6" fill="#06B6D433" stroke="#22D3EE" strokeWidth=${2 / k} />
              <rect x=${cx - 45 - 1} y=${cy - 17} width="9" height="34" fill="#94A3B8" /><rect x=${cx + 45 - 8} y=${cy - 17} width="9" height="34" fill="#94A3B8" />
              <path d=${'M' + cx + ' ' + (cy - 30) + ' l-12 18 h24z'} fill="#22D3EE" /></g>` : html`<path d=${'M' + cx + ' ' + (cy - 40) + ' l-20 30 h40z'} fill="#22D3EE" />`}
            <text x=${cx} y=${Y(0) - 14 / k} fill="#67E8F9" fontSize=${fs} textAnchor="middle">${t('البداية (0,0) ↑ N', 'START (0,0) ↑ N')}</text>
            ${dims ? html`<g>
              ${arrow(X(dc), Y(n) - 34 / k * 1.2, X(dc + 1), Y(n) - 34 / k * 1.2, '180 mm', '#FBBF24', -fs * .9)}
              ${arrow(X(dc + 1) + T / 2, Y(n - 1) - P * .5, X(dc + 2) - T / 2, Y(n - 1) - P * .5, '168', '#FBBF24', -fs * .8)}
              <text x=${X(n) - T} y=${Y(n - 1) + P / 2} fill="#FBBF24" fontSize=${fs} textAnchor="end" className="m" style=${{ paintOrder: 'stroke', stroke: '#0B0F19', strokeWidth: 4 / k }}>12 mm ▸</text>
            </g>` : null}
          </svg>
        </div>
        <div className="space-y-2.5 text-[15px]">
          ${[['Grid3x3', '#06B6D4', t('خلية', 'Cell pitch'), '18.0 cm', 'CELL_MM = 180'], ['MoveHorizontal', '#10B981', t('الممر الحر', 'Free path'), '16.8 cm', t('بين وجهي الجدارين', 'wall face to face')], ['Square', '#F59E0B', t('سماكة الجدار/العمود', 'Wall / post'), '1.2 cm', t('العمود البرتقالي', 'orange posts')], ['ArrowUpFromLine', '#F43F5E', t('ارتفاع الجدار', 'Wall height'), '5 cm', t('الحساسات تحته', 'sensors stay below')], ['Target', '#10B981', t('الهدف', 'Goal'), size === 8 ? '2×2' : '1×1', size === 8 ? t('مدخل واحد', 'one entrance') : 'practice4_1.goal']].map((r) => html`<div key=${r[2]} className="glass2 px-3 py-2 flex items-center gap-3">
            <${Icon} n=${r[0]} style=${{ color: r[1] }} /><div className="flex-1 leading-tight"><div className="text-slate-300 text-sm">${r[2]}</div><div className="text-[12px] text-slate-500">${r[4]}</div></div><span className="mono font-bold text-white whitespace-nowrap">${r[3]}</span></div>`)}
          <p className="text-[13px] text-slate-400 leading-snug">${t('16.8 + 1.2 = 18.0 cm، وهو CELL_MM في الكود. ورقة المختبر تذكر 18.2 cm بين الأعمدة: قيسوا المتاهة الحقيقية', '16.8 + 1.2 = 18.0 cm, the code\'s CELL_MM. The lab sheet quotes 18.2 cm post to post: measure the real maze')} <${EM} /></p>
        </div>
      </div>
    <//>`;
  }

  function Rules() {
    const rows = [
      ['Maximize2', '#06B6D4', t('الحجم الأقصى 20 cm', 'Max size 20 cm'), 96 / 200, t('روبوتنا 9.6 cm (الأطول)', 'Ours: 9.6 cm (longest side)')],
      ['Wallet', '#10B981', t('الميزانية 200$', 'Budget $200'), MMD.BOM.reduce((s, b) => s + b.qty * b.price, 0) / 200, t('تقدير BOM الحالي (عدّلوه في M2)', 'Current BOM estimate (edit in M2)')]
    ];
    const flags = [
      ['WifiOff', '#F43F5E', t('مستقل بالكامل، الراديو مطفأ', 'Fully autonomous, radios off'), html`<code>MM_RADIOS_ENABLED 0</code> → <code>WiFi.mode(WIFI_OFF); btStop();</code>`],
      ['Footprints', '#F59E0B', t('مخاطر الأرضية', 'Floor hazards'), t('خشب أملس + فواصل شريط لاصق: انزلاق وأخطاء إنكودر. خلوص أرضي كافٍ وعجلات نظيفة.', 'Slick plywood + tape seams: wheel slip and encoder errors. Enough ground clearance, clean tyres.')],
      ['Hand', '#A78BFA', t('اللمس وإعادة البدء', 'Touch and restart'), html`${t('بعد اللمس: زر RESET، والحل يحتفظ بالخريطة ويرجع لـ(0,0) شمالاً عبر ', 'After a touch: RESET button; the solver keeps its map and returns to (0,0) north via ')}<code>mm_reset_requested()</code>`]
    ];
    return html`<${Card}>
      <h3 className="font-bold text-white mb-3 flex items-center gap-2 text-lg"><${Icon} n="ShieldCheck" className="text-emerald-400" />${t('قيود المسابقة وموقعنا منها', 'Competition limits, and where we stand')}</h3>
      <div className="grid gap-3 md:grid-cols-2 mb-3">${rows.map((r) => html`<div key=${r[2]} className="glass2 p-3">
        <div className="flex items-center justify-between gap-2 mb-2"><span className="flex items-center gap-2 font-semibold text-white"><${Icon} n=${r[0]} style=${{ color: r[1] }} />${r[2]}</span><span className="mono text-sm" style=${{ color: r[1] }}>${Math.round(r[3] * 100)}%</span></div>
        <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden"><div className="h-full rounded-full" style=${{ width: Math.min(100, r[3] * 100) + '%', background: r[1] }}></div></div>
        <div className="text-[13px] text-slate-400 mt-1.5">${r[4]}</div></div>`)}</div>
      <div className="grid gap-3 md:grid-cols-3">${flags.map((f) => html`<div key=${f[2]} className="glass2 p-3"><div className="flex items-center gap-2 font-semibold text-white mb-1"><${Icon} n=${f[0]} style=${{ color: f[1] }} />${f[2]}</div><div className="text-[14px] text-slate-300 leading-relaxed">${f[3]}</div></div>`)}</div>
    <//>`;
  }

  function M0() {
    return html`<div className="space-y-5 fadein">
      <${MM.H2} icon="Flag" title=${t('M0: قواعد المشروع والمتاهة', 'M0: project rules and the maze')} sub=${t('المخطط الهندسي لمتاهة المختبر مرسوم بالمليمتر، مع روبوتنا بالمقياس الحقيقي في خلية البداية.', 'A millimetre-true blueprint of the lab maze, with our robot to scale in the start cell.')} />
      <${MazeBlueprint} />
      <${Rules} />
    </div>`;
  }

  Object.assign(MM, { Overview, M0, MEMBERS });
})();
