/* m1.js: HAL architecture, wall-follower failure, flood-fill lab */
(function () {
  const { useState, useMemo, useRef, useEffect } = React;
  const { html, t, tp, Icon, EM, Card, H2, Callout, Seg, Toggle, Code, useInterval, BIT, DX, DY } = MM;
  const INF = 9999;
  const DN = ['N', 'E', 'S', 'W'];

  /* ---------- maze helpers ---------- */
  const inside = (n, x, y) => x >= 0 && y >= 0 && x < n && y < n;
  function setSide(n, w, k, x, y, d, wall) {
    const c = y * n + x, nx = x + DX[d], ny = y + DY[d], b = BIT[d], ob = BIT[(d + 2) % 4];
    if (wall) w[c] |= b; else w[c] &= ~b;
    if (k) k[c] |= b;
    if (inside(n, nx, ny)) { const nc = ny * n + nx; if (wall) w[nc] |= ob; else w[nc] &= ~ob; if (k) k[nc] |= ob; }
  }
  function frame(n) { const w = new Array(n * n).fill(0); for (let i = 0; i < n; i++) { w[(n - 1) * n + i] |= 8; w[i] |= 2; w[i * n] |= 1; w[i * n + n - 1] |= 4; } return w; }
  function flood(n, w, k, targets, unkWall) {
    const D = new Array(n * n).fill(INF), q = [], pushedAt = [];
    for (const [x, y] of targets) { D[y * n + x] = 0; q.push(y * n + x); }
    let h = 0;
    while (h < q.length) {
      const c = q[h++], x = c % n, y = (c / n) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (!inside(n, nx, ny) || (w[c] & BIT[d]) || (unkWall && !(k[c] & BIT[d]))) continue;
        const nc = ny * n + nx; if (D[nc] !== INF) continue;
        D[nc] = D[c] + 1; q.push(nc);
      }
      pushedAt.push(q.length);
    }
    return { D, q, pushedAt };
  }
  const goalCells = (g) => { const r = []; for (let x = g[0]; x <= g[2]; x++) for (let y = g[1]; y <= g[3]; y++) r.push([x, y]); return r; };
  function pathFrom(n, w, k, D, sx, sy, sh, unkWall) {
    const p = [[sx, sy]]; let x = sx, y = sy, h = sh, turns = 0, guard = 0;
    while (D[y * n + x] > 0 && D[y * n + x] < INF && guard++ < 400) {
      let best = -1;
      for (const off of [0, 1, 3, 2]) {
        const d = (h + off) % 4, nx = x + DX[d], ny = y + DY[d], c = y * n + x;
        if (!inside(n, nx, ny) || (w[c] & BIT[d]) || (unkWall && !(k[c] & BIT[d]))) continue;
        if (D[ny * n + nx] === D[c] - 1) { best = d; break; }
      }
      if (best < 0) break;
      if (best !== h) turns += best === (h + 2) % 4 ? 2 : 1;
      h = best; x += DX[h]; y += DY[h]; p.push([x, y]);
    }
    return { p, turns };
  }

  /* ---------- grid renderer shared by the demos ---------- */
  function Grid({ n, walls, ghost, known, D, visited, path, mouse, goal, sel, onCell, onEdge, phantom, frontier, heat, showBits }) {
    const C = 44, M = 6, S = n * C + 2 * M;
    const X = (x) => M + x * C, Y = (y) => M + (n - 1 - y) * C;
    const num = (v) => typeof v === 'number';
    const maxD = D ? Math.max(1, ...D.filter((v) => num(v) && v < INF)) : 1;
    const cells = [], lines = [], hits = [], labels = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = y * n + x, g = goal && x >= goal[0] && x <= goal[2] && y >= goal[1] && y <= goal[3];
      let fill = '#0E1626';
      if (heat && D && num(D[c]) && D[c] < INF) fill = `rgba(6,182,212,${0.08 + 0.42 * (1 - D[c] / maxD)})`;
      if (visited && visited.has(c)) fill = heat ? fill : 'rgba(20,184,166,.22)';
      if (g) fill = 'rgba(16,185,129,.28)';
      if (frontier && frontier.has(c)) fill = 'rgba(245,158,11,.42)';
      cells.push(html`<rect key=${'c' + c} x=${X(x) + 1} y=${Y(y) + 1} width=${C - 2} height=${C - 2} rx="3" fill=${fill} stroke=${sel === c ? '#22D3EE' : 'none'} strokeWidth="2" className=${onCell ? 'cell-hit' : ''} onClick=${onCell ? () => onCell(c) : null} />`);
      if (visited && visited.has(c) && !g) cells.push(html`<circle key=${'v' + c} cx=${X(x) + C - 7} cy=${Y(y) + 7} r="2.2" fill="#2DD4BF" />`);
      const val = showBits ? walls[c].toString(16).toUpperCase() : D && num(D[c]) ? (D[c] >= INF ? '∞' : D[c]) : '';
      if (val !== '' && !(mouse && mouse[0] === x && mouse[1] === y)) labels.push(html`<text key=${'t' + c} x=${X(x) + C / 2} y=${Y(y) + C / 2 + 5} textAnchor="middle" fontSize=${showBits ? 13 : 14} className="m" fill=${showBits ? '#FDE68A' : D && D[c] === 0 ? '#6EE7B7' : '#E2E8F0'} style=${{ pointerEvents: 'none' }}>${showBits ? '0x' + val : val}</text>`);
      // walls: draw N and E of every cell + S of row 0 + W of col 0
      const segs = [[8, X(x), Y(y), X(x + 1), Y(y)], [4, X(x + 1), Y(y), X(x + 1), Y(y) + C]];
      if (y === 0) segs.push([2, X(x), Y(y) + C, X(x + 1), Y(y) + C]);
      if (x === 0) segs.push([1, X(x), Y(y), X(x), Y(y) + C]);
      segs.forEach(([b, x1, y1, x2, y2]) => {
        const d = BIT.indexOf(b), isPh = phantom && phantom.some((p) => (p[0] === x && p[1] === y && p[2] === d) || (p[0] + DX[p[2]] === x && p[1] + DY[p[2]] === y && (p[2] + 2) % 4 === d));
        if (walls[c] & b) lines.push(html`<line key=${'w' + c + b} x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke=${isPh ? '#F43F5E' : '#F8FAFC'} strokeWidth="4" strokeLinecap="round" strokeDasharray=${isPh ? '5 4' : null} />`);
        else if (ghost && (ghost[c] & b)) lines.push(html`<line key=${'g' + c + b} x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke="#475569" strokeWidth="2" strokeDasharray="3 4" />`);
        const border = (b === 8 && y === n - 1) || (b === 4 && x === n - 1) || b === 2 || b === 1;
        if (onEdge && !border) hits.push(html`<line key=${'h' + c + b} x1=${x1} y1=${y1} x2=${x2} y2=${y2} strokeWidth="11" className="edge-hit" onClick=${() => onEdge(x, y, d)} />`);
      });
    }
    let pth = null;
    if (path && path.length > 1) pth = html`<polyline points=${path.map(([x, y]) => (X(x) + C / 2) + ',' + (Y(y) + C / 2)).join(' ')} fill="none" stroke="#10B981" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" opacity=".9" />`;
    let ms = null;
    if (mouse) { const [mx, my, mh] = mouse; ms = html`<g transform=${`translate(${X(mx) + C / 2} ${Y(my) + C / 2}) rotate(${mh * 90})`} style=${{ transition: 'transform .18s' }}><circle r="13" fill="#0B0F19" stroke="#22D3EE" strokeWidth="2.5" /><path d="M0 -10 L7 6 L0 2 L-7 6Z" fill="#22D3EE" /></g>`; }
    return html`<svg viewBox=${'0 0 ' + S + ' ' + S} width="100%" className="ltr block select-none" style=${{ maxHeight: '72vh', aspectRatio: '1' }} role="img" aria-label="maze grid">${cells}${pth}${labels}${lines}${hits}${ms}</svg>`;
  }

  /* ---------- architecture ---------- */
  const LAYERS = {
    solver: { c: '#06B6D4', file: 'solver.c', ar: 'الخوارزمية: الخريطة، الـFlood-Fill، تتبع x,y,heading. تستدعي mouse_hal.h فقط ومكتبات C القياسية.', en: 'Algorithm: map, flood-fill, tracking x, y, heading. Includes only mouse_hal.h and standard C headers.' },
    hal: { c: '#F59E0B', file: 'mouse_hal.h', ar: 'الواجهة الثابتة: ممنوع تعديلها، النسخة الرسمية تُستخدم عند التقييم. MM_HAL_VERSION "ENCS4380-2026/27-S1".', en: 'The fixed interface: never edit it; the official copy is used at grading. MM_HAL_VERSION "ENCS4380-2026/27-S1".' },
    sim: { c: '#10B981', file: 'hal_sim.c + main_sim.c', ar: 'المرحلة 1: يحوّل mm_forward/mm_turn إلى أوامر mms على stdout، والسجلات على stderr.', en: 'Phase 1: turns mm_forward/mm_turn into mms commands on stdout; logs go to stderr.' },
    esp: { c: '#A78BFA', file: 'hal_esp32.cpp + robot_config.h', ar: 'الروبوت: نكتبه نحن milestone بعد milestone (M3 أرجل وحساسات، M4 إنكودر، M5 خط مستقيم، M6 دوران، M7 جدران وreset).', en: 'The robot: we write it milestone by milestone (M3 pins and sensors, M4 encoders, M5 straight line, M6 turns, M7 walls and reset).' },
    common: { c: '#94A3B8', file: 'mm_common.c + mm_internal.h', ar: 'مشترك بين المحاكي والروبوت: mm_log والـmap dump.', en: 'Shared by simulator and robot: mm_log and the map dump.' }
  };
  function Arch() {
    const [tgt, setTgt] = useState('sim');
    const [hov, setHov] = useState('solver');
    const Box = ({ id, sub, dim }) => { const L = LAYERS[id]; return html`<button onMouseEnter=${() => setHov(id)} onFocus=${() => setHov(id)} onClick=${() => setHov(id)}
      className="w-full text-start rounded-xl p-3 transition" style=${{ border: '1.5px solid ' + (hov === id ? L.c : L.c + '55'), background: L.c + (hov === id ? '26' : '12'), opacity: dim ? .35 : 1, boxShadow: hov === id ? '0 0 22px ' + L.c + '44' : 'none' }}>
      <div className="mono font-bold text-white text-[14px] ltr" style=${{ textAlign: 'start' }}>${L.file}</div><div className="text-[13px] text-slate-400">${sub}</div></button>`; };
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="Layers" className="text-cyan-400" />${t('طبقات البرنامج', 'Software layers')}</h3>
        <${Seg} value=${tgt} onChange=${setTgt} opts=${[['sim', t('الهدف: المحاكي', 'Target: simulator')], ['esp', t('الهدف: الروبوت', 'Target: robot')]]} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <${Box} id="solver" sub=${t('نفس الملف في الحالتين، بدون أي تغيير', 'Same file for both, unchanged')} />
          <div className="flex justify-center text-amber-400"><${Icon} n="ArrowDown" /></div>
          <${Box} id="hal" sub=${t('العقد بين الحل والفأر', 'The contract between solver and mouse')} />
          <div className="flex justify-center text-slate-500"><${Icon} n="ArrowDown" /></div>
          <div className="grid grid-cols-2 gap-2"><${Box} id="sim" sub="mms (Phase 1)" dim=${tgt !== 'sim'} /><${Box} id="esp" sub="ESP32-S3 (Phase 3+)" dim=${tgt !== 'esp'} /></div>
          <${Box} id="common" sub=${t('مشترك', 'Shared')} />
        </div>
        <div className="space-y-3">
          <div className="glass2 p-3.5 fadein" key=${hov}><div className="mono font-bold mb-1 ltr" style=${{ color: LAYERS[hov].c, textAlign: 'start' }}>${LAYERS[hov].file}</div><p className="text-[15px] text-slate-200">${t(LAYERS[hov].ar, LAYERS[hov].en)}</p></div>
          ${tgt === 'sim' ? html`<${Code} title="mms → Build command" code=${'gcc -O2 -std=c99 -o solver main_sim.c hal_sim.c mm_common.c solver.c\n# Windows (MinGW): -o solver.exe   Run: solver.exe\n# old mms builds: add -DMM_SIM_SINGLE_STEPS'} />`
        : html`<${Code} title="Arduino IDE (ESP32 board package)" code=${'make sync   # copies mouse_hal.h, mm_internal.h,\n            # mm_common.c, solver.c into esp32/micromouse/\n# open esp32/micromouse/micromouse.ino\n# fill robot_config.h + TODOs in hal_esp32.cpp'} />`}
          <${Callout} tone="ro" icon="TriangleAlert" title=${t('لماذا printf() يكسر المحاكي', 'Why printf() breaks the simulator')}>
            ${t('المحاكي mms يقرأ ', 'mms reads ')}<code>stdout</code>${t(' كقناة أوامر (moveForward, turnLeft…). أي ', ' as its command channel (moveForward, turnLeft…). Any ')}<code>printf("x=%d")</code>${t(' يصل كأمر غير مفهوم فيتوقف التشغيل. استخدم ', ' arrives as a bad command and the run stops. Use ')}<code>mm_log()</code>${t(': تذهب إلى ', ': it goes to ')}<code>stderr</code>${t(' في المحاكي وإلى Serial على الروبوت.', ' in the simulator and to Serial on the robot.')}
          <//>
        </div>
      </div>
    <//>`;
  }

  const API = [
    ['mm_begin(team_id)', ['أول استدعاء داخل solver_run()، يطفئ الراديو على الروبوت', 'First call in solver_run(); switches radios off on the robot']],
    ['mm_maze()', ['حجم المتاهة والهدف. لا تكتب 8×8 أو المنتصف بنفسك', 'Maze size and goal. Never hard-code 8×8 or the centre']],
    ['mm_sense()', ['جدران الخلية الحالية نسبياً: MM_SEE_LEFT/FRONT/RIGHT', 'Walls of the current cell, relative: MM_SEE_LEFT/FRONT/RIGHT']],
    ['mm_forward(cells)', ['خلية أو أكثر ثم توقف في المركز؛ MM_BLOCKED إذا جدار', 'One or more cells, stop at centre; MM_BLOCKED on a wall']],
    ['mm_turn(q)', ['+1 يمين 90°، ‏-1 يسار، 2 للخلف', '+1 = 90° right, -1 = left, 2 = turn around']],
    ['mm_reset_requested()', ['لمس الروبوت: ارجع (0,0) شمالاً، احتفظ بالخريطة، ثم mm_reset_done()', 'After a touch: back to (0,0) north, keep the map, then mm_reset_done()']],
    ['mm_mark / mm_label', ['تلوين وكتابة على الخلايا في mms (مثل أرقام المسافة)', 'Colour and text on cells in mms (e.g. distances)']],
    ['mm_log(fmt, …)', ['سطر تصحيح: stderr في المحاكي، Serial على الروبوت', 'Debug line: stderr in the sim, Serial on the robot']],
    ['mm_map_begin / cell / end', ['تقرير الخريطة بعد كل تشغيل: walls + known لكل خلية', 'Map dump after every run: walls + known for every cell']],
    ['MM_WALL(dir)', ['0x8 >> dir: هذا الفصل N=8 E=4 S=2 W=1', '0x8 >> dir: this semester N=8 E=4 S=2 W=1']]
  ];
  function ApiSheet() {
    return html`<${Card}>
      <h3 className="font-bold text-white text-lg mb-3 flex items-center gap-2"><${Icon} n="BookMarked" className="text-amber-400" />${t('ورقة الـHAL السريعة', 'HAL cheat sheet')}</h3>
      <div className="grid gap-x-4 gap-y-1.5" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(19rem,1fr))' }}>
        ${API.map((a) => html`<div key=${a[0]} className="flex flex-col py-1.5 border-b border-slate-700/40"><code className="self-start !text-[13px]">${a[0]}</code><span className="text-[14px] text-slate-300 mt-0.5">${tp(a[1])}</span></div>`)}
      </div>
    <//>`;
  }

  /* ---------- wall follower failure ---------- */
  const WF = (() => {
    const n = 6, w = frame(6), add = (x, y, d) => setSide(n, w, null, x, y, d, true);
    for (let x = 1; x <= 4; x++) { if (x !== 4) add(x, 1, 2); add(x, 4, 0); }
    for (let y = 1; y <= 4; y++) { add(1, y, 3); add(4, y, 1); }
    add(2, 2, 2); add(3, 2, 2); add(3, 3, 0); add(2, 2, 3); add(2, 3, 3); add(3, 2, 1); add(3, 3, 1);
    return { n, w, goal: [2, 2, 3, 3] };
  })();
  function WallFollower() {
    const [hand, setHand] = useState('L');
    const [st, setSt] = useState({ x: 0, y: 0, h: 0, moves: 0, trail: [[0, 0]], seen: { '0,0,0': 0 }, loop: null });
    const [run, setRun] = useState(true);
    const [ff, setFf] = useState(false);
    const reset = (hd) => { setHand(hd); setSt({ x: 0, y: 0, h: 0, moves: 0, trail: [[0, 0]], seen: { '0,0,0': 0 }, loop: null }); setRun(true); };
    const step = () => setSt((s) => {
      const { n, w } = WF, c = s.y * n + s.x, open = (d) => !(w[c] & BIT[d]);
      const order = hand === 'L' ? [3, 0, 1, 2] : [1, 0, 3, 2];
      let d = s.h; for (const o of order) { const dd = (s.h + o) % 4; if (open(dd)) { d = dd; break; } }
      const x = s.x + DX[d], y = s.y + DY[d], moves = s.moves + 1, key = x + ',' + y + ',' + d;
      const seen = { ...s.seen }; let loop = s.loop;
      if (seen[key] !== undefined && !loop) loop = { at: moves, period: moves - seen[key] }; else if (seen[key] === undefined) seen[key] = moves;
      return { x, y, h: d, moves, trail: [...s.trail.slice(-60), [x, y]], seen, loop };
    });
    useInterval(step, run ? 170 : null);
    const ffPath = useMemo(() => { const f = flood(WF.n, WF.w, null, goalCells(WF.goal), false); return pathFrom(WF.n, WF.w, null, f.D, 0, 0, 0, false).p; }, []);
    const inGoal = st.x >= 2 && st.x <= 3 && st.y >= 2 && st.y <= 3;
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="RefreshCcw" className="text-rose-400" />${t('لماذا يفشل تابع الجدار', 'Why the wall-follower fails')}</h3>
        <div className="flex flex-wrap gap-2"><${Seg} value=${hand} onChange=${reset} opts=${[['L', t('اليد اليسرى', 'Left hand')], ['R', t('اليد اليمنى', 'Right hand')]]} />
          <button className="btn" onClick=${() => setRun(!run)}><${Icon} n=${run ? 'Pause' : 'Play'} size=${16} />${run ? t('إيقاف', 'Pause') : t('تشغيل', 'Play')}</button>
          <${Toggle} on=${ff} onChange=${setFf} label=${t('مسار Flood-Fill', 'Flood-fill route')} color="#10B981" /></div>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] items-start">
        <div className="glass2 p-2"><${Grid} n=${WF.n} walls=${WF.w} goal=${WF.goal} mouse=${[st.x, st.y, st.h]} path=${ff ? ffPath : st.trail} visited=${new Set(st.trail.map(([x, y]) => y * 6 + x))} /></div>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="glass2 p-2"><div className="text-2xl font-extrabold text-white mono">${st.moves}</div><div className="text-xs text-slate-400">${t('حركات', 'moves')}</div></div>
            <div className="glass2 p-2"><div className=${'text-2xl font-extrabold mono ' + (st.loop ? 'text-rose-400' : 'text-slate-500')}>${st.loop ? st.loop.period : '…'}</div><div className="text-xs text-slate-400">${t('طول الحلقة', 'loop length')}</div></div>
            <div className="glass2 p-2"><div className=${'text-2xl font-extrabold ' + (inGoal ? 'text-emerald-400' : 'text-rose-400')}>${inGoal ? t('نعم', 'yes') : t('أبداً', 'never')}</div><div className="text-xs text-slate-400">${t('دخل الهدف؟', 'entered goal?')}</div></div>
          </div>
          ${st.loop ? html`<${Callout} tone="ro" icon="Infinity" title=${t('حلقة لا نهائية', 'Infinite loop')}>${t(`الحالة (x, y, heading) تكررت بعد ${st.loop.at} حركة. سيدور على ${st.loop.period} حركة للأبد.`, `State (x, y, heading) repeated after ${st.loop.at} moves. It will circle ${st.loop.period} moves forever.`)}<//>` : null}
          <p className="text-[15px] text-slate-300 leading-relaxed">${t('جدران الهدف وجدران الحلقة الوسطى جزيرتان لا تلمسان الإطار. اليد على الإطار = الدوران حول الإطار فقط، لأن الفتحات نحو الداخل تكون دائماً على الجهة الأخرى. الـFlood-Fill (فعّل الزر) يحسب المسافة لكل خلية فيدخل من الفتحة السفلى ثم مدخل الهدف.', 'The goal walls and the middle ring are islands that never touch the frame. A hand on the frame only circles the frame, because the openings inward are always on the other side. Flood-fill (toggle it) gives every cell a distance, so it enters through the bottom gap, then the goal entrance.')}</p>
          <p className="text-[13px] text-slate-400">${t('في متاهتنا الحقيقية t26_custom.txt (16×16) يدور التابعان على نفس الحلقة بطول 359 حركة.', 'In our real t26_custom.txt (16×16) both followers circle the same 359-move loop.')}</p>
        </div>
      </div>
    <//>`;
  }

  /* ---------- flood-fill lab ---------- */
  const PRESETS = {
    p8: { ar: 'تدريب 8×8', en: 'Practice 8×8', lines: () => MMD.MAZE8, goal: [3, 3, 4, 4] },
    off: { ar: 'هدف خارج المنتصف', en: 'Off-centre goal', lines: () => MMD.MAZE8OFF, goal: [6, 1, 6, 1] },
    p4: { ar: 'تدريب 4×4', en: 'Practice 4×4', lines: () => MMD.MAZE4, goal: [2, 2, 2, 2] },
    e6: { ar: 'فارغة 6×6 (ارسم)', en: 'Empty 6×6 (draw)', lines: null, n: 6, goal: [2, 2, 3, 3] }
  };
  const loadPreset = (k) => { const P = PRESETS[k]; if (P.lines) { const m = MM.parseMaze(P.lines()); return { n: m.n, w: m.w, goal: P.goal }; } return { n: P.n, w: frame(P.n), goal: P.goal }; };
  const newMouse = (n) => ({ x: 0, y: 0, h: 0, w: new Array(n * n).fill(0), k: new Array(n * n).fill(0), vis: [0], phase: 'goal', moves: 0, turns: 0, ph: [], log: [['i', 'mm_begin("T26") · (0,0) N']], sp: null, spi: 0, stuck: false });

  function FloodLab() {
    const [pk, setPk] = useState('p8');
    const [mz, setMz] = useState(() => loadPreset('p8'));
    const [mode, setMode] = useState('edit');
    const [sel, setSel] = useState(null);
    const [bits, setBits] = useState(false);
    const [bfs, setBfs] = useState(null); // number of pops shown, null = all
    const [play, setPlay] = useState(false);
    const [ms, setMs] = useState(() => newMouse(8));
    const [ghost, setGhost] = useState(true);
    const [spd, setSpd] = useState(260);
    const { n, w, goal } = mz;

    const choose = (s) => {
      const tgt = s.phase === 'goal' ? goalCells(goal) : [[0, 0]];
      const f = flood(n, s.w, s.k, tgt, false), c = s.y * n + s.x;
      let best = -1, bd = INF;
      for (const off of [0, 1, 3, 2]) { const d = (s.h + off) % 4, nx = s.x + DX[d], ny = s.y + DY[d]; if (!inside(n, nx, ny) || (s.w[c] & BIT[d])) continue; const v = f.D[ny * n + nx]; if (v < bd) { bd = v; best = d; } }
      return { best, f };
    };
    const mstep = () => setMs((s0) => {
      const s = { ...s0, w: s0.w.slice(), k: s0.k.slice(), ph: s0.ph.slice(), log: s0.log.slice(-40), vis: s0.vis.slice() };
      const L = (tp_, m) => s.log.push([tp_, m]);
      if (s.phase === 'done') return s0;
      if (s.phase === 'speed') {
        if (s.spi >= s.sp.p.length - 1) { s.phase = 'done'; L('g', `speed run done · ${s.sp.p.length - 1} cells · ${s.sp.turns} quarter turns`); return s; }
        const [a, b] = s.sp.p[s.spi], [c2, d2] = s.sp.p[s.spi + 1]; const d = DX.findIndex((dx, i) => dx === c2 - a && DY[i] === d2 - b);
        s.x = c2; s.y = d2; s.h = d; s.spi++; s.moves++; return s;
      }
      // sense: left, front, right relative -> absolute
      let seen = [];
      for (const off of [3, 0, 1]) {
        const d = (s.h + off) % 4, nx = s.x + DX[d], ny = s.y + DY[d];
        const wall = !inside(n, nx, ny) || !!(w[s.y * n + s.x] & BIT[d]);
        const pi = s.ph.findIndex((p) => (p[0] === s.x && p[1] === s.y && p[2] === d) || (p[0] === nx && p[1] === ny && p[2] === (d + 2) % 4));
        if (pi >= 0 && !wall) { s.ph.splice(pi, 1); L('g', `re-sensed (${s.x},${s.y}) ${DN[d]}: no wall → corrected`); }
        setSide(n, s.w, s.k, s.x, s.y, d, wall); if (wall) seen.push(DN[d]);
      }
      const inG = s.x >= goal[0] && s.x <= goal[2] && s.y >= goal[1] && s.y <= goal[3];
      if (s.phase === 'goal' && inG) { s.phase = 'start'; L('g', `GOAL reached at (${s.x},${s.y}) after ${s.moves} moves → return to start`); return s; }
      if (s.phase === 'start' && s.x === 0 && s.y === 0) {
        const f = flood(n, s.w, s.k, goalCells(goal), true); const sp = pathFrom(n, s.w, s.k, f.D, 0, 0, s.h, true);
        if (sp.p.length < 2) { L('r', 'no proven path yet'); s.phase = 'done'; return s; }
        s.sp = sp; s.spi = 0; s.phase = 'speed'; L('g', `back at (0,0) · speed run on proven cells only: ${sp.p.length - 1} cells`); return s;
      }
      if (s.fakeNext) {
        const c0 = choose(s);
        if (c0.best >= 0) { setSide(n, s.w, s.k, s.x, s.y, c0.best, true); s.ph.push([s.x, s.y, c0.best]); seen.push(DN[c0.best] + '!'); L('r', `FAKE reading at (${s.x},${s.y}): sensor says wall ${DN[c0.best]} → MM_WALL(${DN[c0.best]}) written on both cells, re-flood`); }
        s.fakeNext = false;
      }
      const { best, f } = choose(s);
      if (best < 0 || f.D[s.y * n + s.x] >= INF) { s.stuck = true; L('r', `(${s.x},${s.y}): target unreachable on my map (dist = INF)`); return s0.stuck ? s0 : s; }
      const turn = (best - s.h + 4) % 4; if (turn) s.turns += turn === 2 ? 2 : 1;
      L('i', `(${s.x},${s.y}) ${DN[s.h]} sense=[${seen.join(',') || '-'}] d=${f.D[s.y * n + s.x]} → ${DN[best]}`);
      s.stuck = false; s.h = best; s.x += DX[best]; s.y += DY[best]; s.moves++; const c = s.y * n + s.x; if (!s.vis.includes(c)) s.vis.push(c);
      return s;
    });
    useInterval(() => { if (mode === 'mouse') mstep(); else setBfs((b) => { const tot = full.q.length; if (b === null || b >= tot) { setPlay(false); return null; } return b + 1; }); }, play ? (mode === 'mouse' ? spd : 140) : null);

    const pick = (k) => { setPk(k); const m = loadPreset(k); setMz(m); setMs(newMouse(m.n)); setSel(null); setBfs(null); setPlay(false); };
    const toggleEdge = (x, y, d) => { const w2 = w.slice(); setSide(n, w2, null, x, y, d, !(w2[y * n + x] & BIT[d])); setMz({ ...mz, w: w2 }); setBfs(null); };
    const inject = () => setMs((s0) => (s0.fakeNext ? s0 : { ...s0, fakeNext: true, log: [...s0.log, ['r', 'armed: the next reading will report a wall on the side the mouse wants to take']] }));

    // what to show
    let D, path = null, vis = null, mouse = null, wallsShown = w, frontier = null, kn = null, ph = null;
    const full = flood(n, w, null, goalCells(goal), false);
    if (mode === 'edit') {
      if (bfs !== null) { const pc = bfs === 0 ? goalCells(goal).length : (full.pushedAt[bfs - 1] || full.q.length); const shown = new Set(full.q.slice(0, pc)); D = full.D.map((v, i) => (shown.has(i) ? v : null)); frontier = new Set(full.q.slice(bfs, pc)); } else D = full.D.slice();
      path = pathFrom(n, w, null, full.D, 0, 0, 0, false).p;
    } else {
      wallsShown = ms.w; kn = ms.k; ph = ms.ph;
      const tgt = ms.phase === 'goal' ? goalCells(goal) : [[0, 0]];
      D = ms.phase === 'speed' || ms.phase === 'done' ? flood(n, ms.w, ms.k, goalCells(goal), true).D : flood(n, ms.w, ms.k, tgt, false).D;
      vis = new Set(ms.vis); mouse = [ms.x, ms.y, ms.h];
      if (ms.sp) path = ms.sp.p;
    }
    const qNow = frontier ? [...frontier] : [];
    const selV = sel !== null ? wallsShown[sel] : null;
    const phaseTxt = { goal: t('استكشاف → الهدف', 'Explore → goal'), start: t('رجوع → البداية', 'Return → start'), speed: t('Speed run', 'Speed run'), done: t('انتهى', 'Done') }[ms.phase];

    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="Waves" className="text-cyan-400" />${t('مختبر الـFlood-Fill التفاعلي', 'Interactive flood-fill lab')}</h3>
        <div className="flex flex-wrap gap-2">
          <select aria-label="maze" value=${pk} onChange=${(e) => pick(e.target.value)}>${Object.keys(PRESETS).map((k) => html`<option key=${k} value=${k}>${t(PRESETS[k].ar, PRESETS[k].en)}</option>`)}</select>
          <${Seg} value=${mode} onChange=${(m) => { setMode(m); setPlay(false); setBfs(null); }} opts=${[['edit', t('عدّل وأغرق', 'Edit & flood')], ['mouse', t('تشغيل الفأر', 'Run the mouse')]]} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] items-start">
        <div className="glass2 p-2">
          <${Grid} n=${n} walls=${wallsShown} ghost=${mode === 'mouse' && ghost ? w : null} known=${kn} D=${D} visited=${vis} path=${path} mouse=${mouse} goal=${goal} sel=${sel} onCell=${setSel} onEdge=${mode === 'edit' ? toggleEdge : null} phantom=${ph} frontier=${frontier} heat=${true} showBits=${bits && mode === 'edit'} />
        </div>
        <div className="space-y-3">
          ${mode === 'edit' ? html`
            <div className="flex flex-wrap gap-2">
              <button className="btn on" onClick=${() => { setBfs(0); setPlay(true); }}><${Icon} n="Play" size=${16} />${t('حرّك الـBFS', 'Animate BFS')}</button>
              <button className="btn" onClick=${() => { setPlay(false); setBfs((b) => (b === null ? 1 : Math.min(n * n, b + 1))); }}><${Icon} n="StepForward" size=${16} />${t('خطوة', 'Step')}</button>
              <button className="btn" onClick=${() => { setPlay(false); setBfs(null); }}><${Icon} n="FastForward" size=${16} />${t('فوراً', 'Instant')}</button>
              <${Toggle} on=${bits} onChange=${setBits} label=${t('بايت الجدران', 'Wall bytes')} color="#F59E0B" />
            </div>
            <p className="text-[14px] text-slate-400">${t('اضغط على أي حد بين خليتين لإضافة/حذف جدار (يُكتب في الخليتين). الأرقام = المسافة للهدف. الخط الأخضر = أقصر مسار من (0,0).', 'Click any edge between two cells to add/remove a wall (written into both cells). Numbers = distance to goal. Green line = shortest path from (0,0).')}</p>
            <div className="glass2 p-3">
              <div className="text-sm text-slate-400 mb-1.5 flex items-center gap-2"><${Icon} n="ListOrdered" size=${15} />${t('الطابور (FIFO)', 'Queue (FIFO)')} ${bfs !== null ? html`<span className="mono text-amber-300">pop #${bfs}</span>` : null}</div>
              <div className="mono text-[12.5px] ltr flex flex-wrap gap-1 min-h-[28px]">${bfs === null ? html`<span className="text-slate-500">${t('اضغط "حرّك الـBFS" لترى الموجة', 'Press "Animate BFS" to watch the wave')}</span>` : qNow.length ? qNow.slice(0, 18).map((c) => html`<span key=${c} className="px-1.5 rounded bg-amber-500/20 text-amber-200">(${c % n},${(c / n) | 0})</span>`) : html`<span className="text-emerald-400">${t('فارغ: انتهى', 'empty: done')}</span>`}</div>
            </div>`
        : html`
            <div className="flex flex-wrap gap-2">
              <button className="btn on" onClick=${() => setPlay(!play)}><${Icon} n=${play ? 'Pause' : 'Play'} size=${16} />${play ? t('إيقاف', 'Pause') : t('تشغيل', 'Run')}</button>
              <button className="btn" onClick=${() => { setPlay(false); mstep(); }}><${Icon} n="StepForward" size=${16} />${t('خطوة', 'Step')}</button>
              <button className="btn" onClick=${() => { setPlay(false); setMs(newMouse(n)); }}><${Icon} n="RotateCcw" size=${16} />${t('من جديد', 'Reset')}</button>
              <button className="btn ro" onClick=${inject} disabled=${ms.phase === 'speed' || ms.phase === 'done'}><${Icon} n="Zap" size=${16} />${t('قراءة خاطئة', 'Wrong reading')}</button>
              <${Toggle} on=${ghost} onChange=${setGhost} label=${t('المتاهة الحقيقية', 'True maze')} />
            </div>
            <label className="block text-sm text-slate-400" htmlFor="spd">${t('السرعة', 'Speed')}<input id="spd" type="range" min="60" max="600" step="20" value=${660 - spd} onChange=${(e) => setSpd(660 - +e.target.value)} /></label>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="glass2 p-2"><div className="text-[13px] font-bold text-cyan-300 leading-tight">${phaseTxt}</div><div className="text-xs text-slate-400">${t('المرحلة', 'phase')}</div></div>
              <div className="glass2 p-2"><div className="text-xl font-extrabold text-white mono">${ms.moves}</div><div className="text-xs text-slate-400">${t('خلايا', 'cells')}</div></div>
              <div className="glass2 p-2"><div className="text-xl font-extrabold text-white mono">${ms.turns}</div><div className="text-xs text-slate-400">${t('أرباع دورة', 'quarter turns')}</div></div>
            </div>
            <div className="term p-2.5 h-40 overflow-y-auto" ref=${(el) => { if (el) el.scrollTop = el.scrollHeight; }}>${ms.log.map((l, i) => html`<div key=${i} style=${{ color: l[0] === 'r' ? '#FDA4AF' : l[0] === 'g' ? '#6EE7B7' : '#94A3B8' }}>[mm_log] ${l[1]}</div>`)}</div>`}
          ${sel !== null ? html`<div className="glass2 p-3 fadein">
            <div className="flex items-center justify-between mb-2"><span className="font-bold text-white">${t('الخلية', 'Cell')} <span className="mono">(${sel % n},${(sel / n) | 0})</span></span><span className="mono text-amber-300">walls = 0x${selV.toString(16).toUpperCase()}</span></div>
            <div className="grid grid-cols-4 gap-1.5 ltr">${['N', 'E', 'S', 'W'].map((d, i) => html`<div key=${d} className="rounded-lg p-1.5 text-center" style=${{ background: selV & BIT[i] ? '#F59E0B26' : '#1E293B', border: '1px solid ' + (selV & BIT[i] ? '#F59E0B' : '#334155') }}>
              <div className="mono font-bold text-white">${d}</div><div className="mono text-[11px] text-slate-400">0x${BIT[i]}</div><div className="mono text-[13px]" style=${{ color: selV & BIT[i] ? '#FCD34D' : '#64748B' }}>${selV & BIT[i] ? 1 : 0}</div></div>`)}</div>
            <div className="mono text-[12px] text-slate-400 mt-2 ltr">MM_WALL(dir) = 0x8 >> dir${kn ? html` · known = 0x${kn[sel].toString(16).toUpperCase()}` : null}</div></div>` : null}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 mt-4">
        <${Callout} tone="cy" icon="Layers3" title=${t('لماذا طابور BFS وليس Recursion؟', 'Why a BFS queue, not recursion?')}>${t('الـstack في loopTask على ESP32 حوالي 8 KB. DFS متكرر على 16×16 قد ينزل 256 مستوى × عشرات البايتات = stack overflow وإعادة تشغيل وسط السباق. طابورنا مصفوفة ثابتة بحجم 256 خلية، كل خلية تدخل مرة واحدة: ذاكرة معروفة ووقت O(N²).', 'The ESP32 loopTask stack is about 8 KB. A recursive DFS on 16×16 can go 256 levels × tens of bytes = stack overflow and a reset mid-run. Our queue is a fixed 256-cell array and each cell enters once: known memory, O(N²) time.')}<//>
        <${Callout} tone="ro" icon="Bug" title=${t('ماذا لو قراءة جدار خاطئة؟', 'What if one wall reading is wrong?')}>${t('في "تشغيل الفأر" اضغط "قراءة خاطئة": جدار وهمي (أحمر متقطع) يُكتب في الخريطة، فتقفز الأرقام ويأخذ الفأر طريقاً آخر. عندما يرى نفس الجهة مرة ثانية تُصحَّح الخريطة لأن حلّنا يكتب wall=true أو false في كل قراءة. في الـspeed run الجهات غير المرئية = جدران، فلا ندخل ممراً غير مثبت.', 'In "Run the mouse" press "Wrong reading": a phantom wall (dashed red) enters the map, the numbers jump and the mouse detours. When it sees that side again the map is corrected, because our solver writes wall = true or false on every reading. In the speed run unseen sides count as walls, so no unproven corridor is used.')}<//>
      </div>
    <//>`;
  }

  function M1() {
    return html`<div className="space-y-5 fadein">
      <${H2} icon="Network" title=${t('M1: الـHAL والـFlood-Fill', 'M1: the HAL and flood-fill')} sub=${t('نفس solver.c يعمل في المحاكي وعلى الروبوت. جرّب الخوارزمية بيدك: ارسم جدراناً، شغّل الفأر، وأدخل قراءة خاطئة.', 'The same solver.c runs in the simulator and on the robot. Try the algorithm yourself: draw walls, run the mouse, inject a wrong reading.')} />
      <${FloodLab} />
      <${Arch} />
      <div className="grid gap-5 xl:grid-cols-2"><${WallFollower} /><${ApiSheet} /></div>
    </div>`;
  }
  Object.assign(MM, { M1 });
})();
