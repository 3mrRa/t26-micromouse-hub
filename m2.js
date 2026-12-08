/* m2.js: chassis inspector + BOM dashboard */
(function () {
  const { useState, useMemo } = React;
  const { html, t, tp, Icon, EM, Card, H2, Callout, Seg, Toggle, useLocal } = MM;

  const PRE = {
    t26: { ar: 'T26 الحقيقي', en: 'T26 (real)', W: 90, L: 96, a: 0, tr: 81 },
    big: { ar: '10×11 cm', en: '10×11 cm', W: 100, L: 110, a: 0, tr: 90 },
    off: { ar: 'محور غير متمركز', en: 'Off-centre axle', W: 90, L: 96, a: 22, tr: 81 },
    huge: { ar: 'كبير جداً', en: 'Too big', W: 120, L: 125, a: 0, tr: 110 }
  };
  const rot = (x, y, th) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];

  function TopDown() {
    const [pk, setPk] = useState('t26');
    const [g, setG] = useState(PRE.t26);
    const [deg, setDeg] = useState(30);
    const [cell, setCell] = useState('dead');
    const [beams, setBeams] = useState(true);
    const th = (-deg * Math.PI) / 180; // clockwise on screen (y up maths)
    const F = 84, WT = 12;
    const body = [[-g.W / 2, g.L / 2 - g.a], [g.W / 2, g.L / 2 - g.a], [g.W / 2, -g.L / 2 - g.a], [-g.W / 2, -g.L / 2 - g.a]].map(([x, y]) => rot(x, y, th));
    const xs = body.map((p) => p[0]), ys = body.map((p) => p[1]);
    const cl = { E: F - Math.max(...xs), W: F + Math.min(...xs), N: F - Math.max(...ys), S: cell === 'dead' ? Infinity : Infinity };
    if (cell === 'corr') cl.N = Infinity;
    const minCl = Math.min(cl.E, cl.W, cl.N);
    const R = Math.max(...[[-g.W / 2, g.L / 2 - g.a], [g.W / 2, -g.L / 2 - g.a], [g.W / 2, g.L / 2 - g.a], [-g.W / 2, -g.L / 2 - g.a]].map(([x, y]) => Math.hypot(x, y)));
    const col = minCl < 0 ? '#F43F5E' : minCl < 8 ? '#F59E0B' : '#10B981';
    const sensors = [
      { k: 'L', p: [-g.W / 2 + 3.5, g.L / 2 - g.a - 19], d: [-1, 0] },
      { k: 'F', p: [-26.3 * g.W / 90, g.L / 2 - g.a - 2.2], d: [0, 1] },
      { k: 'R', p: [g.W / 2 - 3.9, g.L / 2 - g.a - 19], d: [1, 0] }
    ].map((s) => {
      const p = rot(s.p[0], s.p[1], th), d = rot(s.d[0], s.d[1], th);
      let best = Infinity;
      const planes = [[1, 0, F], [-1, 0, F]]; if (cell === 'dead') planes.push([0, 1, F]);
      for (const [nx, ny, c] of planes) { const den = d[0] * nx + d[1] * ny; if (den > 1e-6) { const tt = (c - (p[0] * nx + p[1] * ny)) / den; const hx = p[0] + d[0] * tt, hy = p[1] + d[1] * tt; if (tt >= 0 && Math.abs(hx) <= F + 1 && (cell === 'corr' || hy <= F + 1)) best = Math.min(best, tt); } }
      return { ...s, P: p, D: d, dist: best };
    });
    const sx = (x) => x, sy = (y) => -y; // svg y flip
    const pts = body.map(([x, y]) => sx(x) + ',' + sy(y)).join(' ');
    const wheel = (side) => { const c = [side * g.tr / 2, 0]; const q = [[-4, 17], [4, 17], [4, -17], [-4, -17]].map(([x, y]) => rot(c[0] + x, c[1] + y, th)); return q.map(([x, y]) => sx(x) + ',' + sy(y)).join(' '); };
    const sCol = (d) => (d < 30 ? '#F43F5E' : d < 40 ? '#F59E0B' : '#22D3EE');
    const pick = (k) => { setPk(k); setG(PRE[k]); };
    const V = 118;
    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="RotateCw" className="text-cyan-400" />${t('الدوران في المكان داخل خلية 16.8 cm', 'Spinning in place inside a 16.8 cm cell')}</h3>
        <div className="flex flex-wrap gap-2"><${Seg} value=${pk} onChange=${pick} opts=${Object.keys(PRE).map((k) => [k, t(PRE[k].ar, PRE[k].en)])} /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] items-start">
        <div className="glass2 p-2 ltr">
          <svg viewBox=${`${-V} ${-V} ${2 * V} ${2 * V}`} width="100%" style=${{ display: 'block', maxHeight: '64vh', aspectRatio: '1' }} role="img" aria-label="top view">
            <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#64748B" strokeWidth="1.4" /></pattern></defs>
            <rect x=${-F} y=${-F} width=${2 * F} height=${2 * F} fill="#0A1220" />
            <rect x=${-F - WT} y=${-F - WT} width=${WT} height=${2 * F + 2 * WT} fill="url(#hatch)" stroke="#94A3B8" strokeWidth=".6" />
            <rect x=${F} y=${-F - WT} width=${WT} height=${2 * F + 2 * WT} fill="url(#hatch)" stroke="#94A3B8" strokeWidth=".6" />
            ${cell === 'dead' ? html`<rect x=${-F - WT} y=${-F - WT} width=${2 * F + 2 * WT} height=${WT} fill="url(#hatch)" stroke="#94A3B8" strokeWidth=".6" />` : null}
            <circle r=${R} fill="none" stroke=${col} strokeWidth="1" strokeDasharray="4 3" opacity=".8" />
            ${beams ? sensors.map((s) => { const L = Math.min(s.dist, 200); const ex = s.P[0] + s.D[0] * L, ey = s.P[1] + s.D[1] * L; const sp = Math.tan(12.5 * Math.PI / 180) * L; const n2 = [-s.D[1], s.D[0]];
      return html`<g key=${s.k}><path d=${`M${sx(s.P[0])} ${sy(s.P[1])} L${sx(ex + n2[0] * sp)} ${sy(ey + n2[1] * sp)} L${sx(ex - n2[0] * sp)} ${sy(ey - n2[1] * sp)}Z`} fill=${sCol(s.dist) + '18'} />
                <line x1=${sx(s.P[0])} y1=${sy(s.P[1])} x2=${sx(ex)} y2=${sy(ey)} stroke=${sCol(s.dist)} strokeWidth="1.3" />
                <text x=${sx(s.P[0] + s.D[0] * Math.min(L, 60) * .55)} y=${sy(s.P[1] + s.D[1] * Math.min(L, 60) * .55) - 3} fontSize="8" textAnchor="middle" className="m" fill=${sCol(s.dist)} style=${{ paintOrder: 'stroke', stroke: '#0A1220', strokeWidth: 3 }}>${s.k} ${s.dist > 200 ? '>200' : Math.round(s.dist)}</text></g>`; }) : null}
            <polygon points=${pts} fill="#06B6D426" stroke="#22D3EE" strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points=${wheel(-1)} fill="#CBD5E1" /><polygon points=${wheel(1)} fill="#CBD5E1" />
            ${sensors.map((s) => html`<circle key=${'s' + s.k} cx=${sx(s.P[0])} cy=${sy(s.P[1])} r="2.6" fill="#A78BFA" />`)}
            ${(() => { const a1 = rot(0, g.L / 2 - g.a - 14, th), a2 = rot(0, g.L / 2 - g.a - 34, th); return html`<line x1=${sx(a2[0])} y1=${sy(a2[1])} x2=${sx(a1[0])} y2=${sy(a1[1])} stroke="#22D3EE" strokeWidth="2" markerEnd="url(#fa)" />`; })()}
            <defs><marker id="fa" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#22D3EE" /></marker></defs>
            <circle r="2.2" fill="#F59E0B" />
            <text x=${-F + 3} y=${F - 4} fontSize="8" fill="#64748B">${cell === 'dead' ? t('خلية مغلقة من 3 جهات', 'dead-end cell, 3 walls') : t('ممر مستقيم', 'straight corridor')} · 168 mm</text>
          </svg>
        </div>
        <div className="space-y-3">
          <label className="block" htmlFor="deg"><div className="flex justify-between text-sm text-slate-300"><span>${t('زاوية الدوران', 'Rotation')}</span><span className="mono text-white">${deg}°</span></div><input id="deg" type="range" min="0" max="360" value=${deg} onChange=${(e) => setDeg(+e.target.value)} /></label>
          <label className="block" htmlFor="axo"><div className="flex justify-between text-sm text-slate-300"><span>${t('إزاحة المحور عن المنتصف', 'Axle offset from middle')}</span><span className="mono text-white">${g.a} mm</span></div><input id="axo" type="range" min="-30" max="30" value=${g.a} onChange=${(e) => { setG({ ...g, a: +e.target.value }); setPk(''); }} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm text-slate-300" htmlFor="bw">${t('العرض', 'Width')} (mm)<input id="bw" type="number" min="60" max="160" value=${g.W} onChange=${(e) => { setG({ ...g, W: +e.target.value || 90, tr: Math.max(40, (+e.target.value || 90) - 9) }); setPk(''); }} className="w-full mono" /></label>
            <label className="text-sm text-slate-300" htmlFor="bl">${t('الطول', 'Length')} (mm)<input id="bl" type="number" min="60" max="180" value=${g.L} onChange=${(e) => { setG({ ...g, L: +e.target.value || 96 }); setPk(''); }} className="w-full mono" /></label>
          </div>
          <div className="flex flex-wrap gap-2"><${Seg} value=${cell} onChange=${setCell} opts=${[['dead', t('طريق مسدود', 'Dead end')], ['corr', t('ممر', 'Corridor')]]} /><${Toggle} on=${beams} onChange=${setBeams} label="ToF" color="#A78BFA" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="glass2 p-2.5"><div className="text-xs text-slate-400">${t('أقل خلوص للجدار', 'Min wall clearance')}</div><div className="text-2xl font-extrabold mono" style=${{ color: col }}>${minCl < 0 ? t('اصطدام', 'HIT') : minCl.toFixed(1) + ' mm'}</div></div>
            <div className="glass2 p-2.5"><div className="text-xs text-slate-400">${t('قطر الدوران', 'Turning circle')}</div><div className="text-2xl font-extrabold mono" style=${{ color: 2 * R > 168 ? '#F43F5E' : '#E2E8F0' }}>${(2 * R).toFixed(1)}</div></div>
          </div>
          <div className="text-[14px] text-slate-300 leading-relaxed">${t('روبوتنا يدور حول منتصف المحور، والمحور في منتصف الطول بالضبط (48 من 96 mm)، فيرسم دائرة √(90²+96²) = 131.6 mm ويبقى ~18 mm من كل جهة. حرّك "إزاحة المحور" لترى كيف يكبر أحد الطرفين ويضرب الجدار.', 'Our robot spins about the axle midpoint, and the axle is exactly at mid-length (48 of 96 mm), so it sweeps √(90²+96²) = 131.6 mm and keeps ~18 mm per side. Move "axle offset" to see one end swing wide and hit the wall.')}</div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3 mt-4">
        ${sensors.map((s) => html`<div key=${s.k} className="glass2 p-3"><div className="flex items-center justify-between"><span className="font-bold text-white">VL53L0X ${s.k === 'L' ? t('يسار', 'left') : s.k === 'F' ? t('أمام', 'front') : t('يمين', 'right')}</span><span className="mono text-lg" style=${{ color: sCol(s.dist) }}>${s.dist > 200 ? '> 200' : Math.round(s.dist)} mm</span></div>
          <div className="text-[13px] text-slate-400 mt-1">${s.k === 'F' ? t('رأس U5 بعيد 2.2 mm عن حافة الـPCB الأمامية', 'U5 header 2.2 mm inside the PCB front edge') : t('داخل الحافة بـ~4 mm (رأس U4/U6 على الـPCB)', '~4 mm inside the edge (U4/U6 header on the PCB)')}</div></div>`)}
      </div>
      <div className="mt-3"><${Callout} tone="am" icon="ScanEye" title=${t('لماذا الحساسات للداخل؟', 'Why sensors sit inboard')}>${t('VL53L0X لا يُعتمد عليه أقرب من ~30 mm (اللون الأحمر). في المنتصف: (168 − 90)/2 = 39 mm + ~4 mm داخل الجسم ≈ 43 mm. لروبوتنا 3 حساسات فقط (L, F, R). الـrobot_config.h فيه 5 خانات XSHUT: ضعوا ‎-1 للحساسين القطريين.', 'The VL53L0X is unreliable closer than ~30 mm (red). Centred: (168 − 90)/2 = 39 mm + ~4 mm inside the body ≈ 43 mm. Our robot has 3 sensors (L, F, R); robot_config.h has 5 XSHUT slots, so put -1 for the two diagonals.')}<//></div>
    <//>`;
  }

  function SideView() {
    const [bx, setBx] = useState(77);
    const [bm, setBm] = useState(26);
    // [name, mass g, x from front mm, z height mm]
    const parts = [['chassis', 25, 48, 20], ['PCB', 16, 48, 41], ['T7-S3', 8, 30, 45], ['DRV8833', 2, 38, 44], ['MPU6500', 2, 32, 44], ['3×ToF', 3, 10, 30], ['motors', 24, 48, 17], ['wheels', 8, 48, 17], ['TSR', 3, 72, 45], ['misc', 6, 60, 43], ['battery', bm, bx, 28], ['caster', 4, 88, 9], ['screws', 5, 48, 30]];
    const M = parts.reduce((s, p) => s + p[1], 0), xc = parts.reduce((s, p) => s + p[1] * p[2], 0) / M, zc = parts.reduce((s, p) => s + p[1] * p[3], 0) / M;
    const ax = 48, cx = 88, casterPct = ((xc - ax) / (cx - ax)) * 100;
    const ok = casterPct > 3 && casterPct < 45;
    const X = (x) => 20 + x * 3.2, Z = (z) => 205 - z * 3.2;
    return html`<${Card}>
      <h3 className="font-bold text-white text-lg mb-3 flex items-center gap-2"><${Icon} n="Scale" className="text-emerald-400" />${t('المقطع الجانبي ومركز الكتلة', 'Side profile and centre of mass')}</h3>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] items-start">
        <div className="glass2 p-2 ltr">
          <svg viewBox="0 0 360 225" width="100%" style=${{ display: 'block' }} role="img" aria-label="side view">
            <line x1="0" x2="360" y1=${Z(0)} y2=${Z(0)} stroke="#64748B" strokeWidth="1.5" />
            <line x1=${X(-4)} x2=${X(104)} y1=${Z(50)} y2=${Z(50)} stroke="#F43F5E" strokeDasharray="4 4" strokeWidth="1" />
            <text x=${X(104)} y=${Z(50) - 4} fontSize="9" textAnchor="end" fill="#FDA4AF">${t('قمة الجدار 50 mm', 'wall top 50 mm')}</text>
            <rect x=${X(0)} y=${Z(21.2)} width=${96 * 3.2} height=${2.5 * 3.2} rx="2" fill="#3B82F6" opacity=".85" />
            ${[4, 92].map((x) => html`<rect key=${x} x=${X(x) - 6} y=${Z(40.7)} width="12" height=${(40.7 - 21.2) * 3.2} fill="#3B82F6" opacity=".7" />`)}
            <rect x=${X(0)} y=${Z(41.7)} width=${96 * 3.2} height="3.2" fill="#065F46" stroke="#10B981" />
            <rect x=${X(18)} y=${Z(46)} width=${32 * 3.2} height=${4.3 * 3.2} rx="1.5" fill="#0E7490" /><text x=${X(34)} y=${Z(46) + 10} fontSize="8.5" textAnchor="middle" fill="#CFFAFE">T7-S3</text>
            <rect x=${X(bx - 15)} y=${Z(21.2 + 13)} width=${30 * 3.2} height=${13 * 3.2} rx="2" fill="#D97706" style=${{ transition: 'x .2s' }} /><text x=${X(bx)} y=${Z(28) + 3} fontSize="9" textAnchor="middle" fill="#1C1917" fontWeight="700">2S LiPo</text>
            <rect x=${X(1)} y=${Z(36)} width="6" height=${15 * 3.2} fill="#7C3AED" /><text x=${X(1) + 10} y=${Z(36) + 8} fontSize="8" fill="#C4B5FD">ToF</text>
            <rect x=${X(40)} y=${Z(22)} width=${20 * 3.2} height=${10 * 3.2} rx="2" fill="#475569" />
            <circle cx=${X(48)} cy=${Z(17)} r=${17 * 3.2} fill="#111827" stroke="#CBD5E1" strokeWidth="2" opacity=".92" /><circle cx=${X(48)} cy=${Z(17)} r="3" fill="#CBD5E1" />
            <rect x=${X(84)} y=${Z(21.2)} width=${8 * 3.2} height=${3.7 * 3.2} fill="#F59E0B" /><circle cx=${X(88)} cy=${Z(6)} r=${6 * 3.2} fill="#94A3B8" /><rect x=${X(83)} y=${Z(17.5)} width=${10 * 3.2} height=${5.5 * 3.2} fill="#64748B" />
            <text x=${X(88)} y=${Z(21.2) - 15} fontSize="8" textAnchor="middle" fill="#FCD34D">+3.7</text>
            <line x1=${X(44)} x2=${X(44)} y1=${Z(0)} y2=${Z(12)} stroke="#10B981" strokeWidth="1.2" markerStart="url(#ar2)" markerEnd="url(#ar2)" />
            <text x=${X(40)} y=${Z(5)} fontSize="8.5" textAnchor="end" fill="#6EE7B7">≈12</text>
            <defs><marker id="ar2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#10B981" /></marker></defs>
            <g style=${{ transition: 'transform .2s' }} transform=${`translate(${X(xc)} ${Z(zc)})`}><circle r="7" fill="#0B0F19" stroke="#F43F5E" strokeWidth="2" /><path d="M-7 0A7 7 0 0 1 0 -7V0Z M7 0A7 7 0 0 1 0 7V0Z" fill="#F43F5E" /></g>
            <line x1=${X(xc)} x2=${X(xc)} y1=${Z(zc) + 8} y2=${Z(0)} stroke="#F43F5E" strokeDasharray="2 3" />
            <line x1=${X(48)} x2=${X(48)} y1=${Z(0) + 3} y2=${Z(0) + 12} stroke="#CBD5E1" /><text x=${X(48)} y=${Z(0) + 20} fontSize="8.5" textAnchor="middle" fill="#CBD5E1">${t('المحور', 'axle')} 48</text>
            <text x=${X(0)} y=${Z(0) + 20} fontSize="8.5" fill="#94A3B8">${t('الأمام', 'front')} ◂</text>
          </svg>
        </div>
        <div className="space-y-3">
          <label className="block" htmlFor="bx"><div className="flex justify-between text-sm text-slate-300"><span>${t('موضع البطارية من الأمام', 'Battery position from front')}</span><span className="mono text-white">${bx} mm</span></div><input id="bx" type="range" min="18" max="82" value=${bx} onChange=${(e) => setBx(+e.target.value)} /></label>
          <label className="block" htmlFor="bm"><div className="flex justify-between text-sm text-slate-300"><span>${t('كتلة البطارية', 'Battery mass')}</span><span className="mono text-white">${bm} g</span></div><input id="bm" type="range" min="15" max="45" value=${bm} onChange=${(e) => setBm(+e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-2">
            <div className="glass2 p-2.5"><div className="text-xs text-slate-400">${t('مركز الكتلة خلف المحور', 'CoM behind axle')}</div><div className="text-xl font-extrabold mono" style=${{ color: ok ? '#10B981' : '#F43F5E' }}>${(xc - ax).toFixed(1)} mm</div></div>
            <div className="glass2 p-2.5"><div className="text-xs text-slate-400">${t('الوزن على العجلات', 'Weight on wheels')}</div><div className="text-xl font-extrabold mono" style=${{ color: ok ? '#10B981' : '#F43F5E' }}>${Math.round(100 - casterPct)}%</div></div>
          </div>
          <div className="h-3 rounded-full overflow-hidden flex bg-slate-800 ltr"><div style=${{ width: Math.max(0, Math.min(100, 100 - casterPct)) + '%', background: '#10B981' }}></div><div style=${{ flex: 1, background: '#F59E0B' }}></div></div>
          <div className="flex justify-between text-[12px] text-slate-400"><span>${t('عجلات الدفع', 'drive wheels')}</span><span>caster</span></div>
          ${casterPct <= 0 ? html`<${Callout} tone="ro" icon="TriangleAlert" title=${t('سينقلب للأمام', 'It will tip forward')}>${t('المركز أمام المحور ولا يوجد سند أمامي: الأنف يلمس الأرض عند الفرملة.', 'CoM ahead of the axle with no front support: the nose hits the floor when braking.')}<//>` : casterPct >= 45 ? html`<${Callout} tone="am" icon="TriangleAlert" title=${t('العجلات خفيفة', 'Wheels too light')}>${t('وزن كبير على الـcaster: العجلات تنزلق على الخشب الأملس.', 'Too much weight on the caster: wheels slip on slick plywood.')}<//>` : null}
          <p className="text-[13px] text-slate-400">${t(`الكتلة التقديرية ${M} g وارتفاع المركز ~${zc.toFixed(0)} mm. القيم تقديرية من جدول الكتل؛ تحقق بالموازنة على قلم أو بميزانين`, `Estimated ${M} g, CoM ~${zc.toFixed(0)} mm high. Values come from the estimated mass table; check by balancing on a pencil or with two scales`)} <${EM}>${t('قياسكم', 'your measurement')}<//></p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3 mt-4">
        <div className="glass2 p-3"><div className="font-bold text-white mb-1 flex items-center gap-2"><${Icon} n="ArrowDownToLine" size=${16} className="text-emerald-400" />${t('الخلوص الأرضي', 'Ground clearance')}</div><div className="text-[14px] text-slate-300">${t('المحور على 17 mm (عجلة 34 mm) ونصف علبة التروس ~5 mm، فأخفض نقطة ≈ 12 mm. أكبر بكثير من فواصل الشريط ووصلات الخشب.', 'Axle at 17 mm (34 mm wheel) minus half the ~10 mm gearbox, so the lowest point is ≈ 12 mm. Far above tape seams and plywood joints.')} <${EM}>${t('قيسوها', 'measure')}<//></div></div>
        <div className="glass2 p-3"><div className="font-bold text-white mb-1 flex items-center gap-2"><${Icon} n="Layers2" size=${16} className="text-amber-400" />${t('فاصل 3.7 mm', '3.7 mm spacer')}</div><div className="text-[14px] text-slate-300">${t('الـcaster ارتفاعه 15 mm؛ مع الفاصل يصبح 18.7 mm تحت القاعدة فتبقى أفقية: أشعة ToF أفقية ووزن صحيح على العجلات.', 'The caster is 15 mm tall; with the spacer it is 18.7 mm under the plate, keeping it level: level ToF beams and the right load on the wheels.')}</div></div>
        <div className="glass2 p-3"><div className="font-bold text-white mb-1 flex items-center gap-2"><${Icon} n="BatteryCharging" size=${16} className="text-amber-400" />${t('صندوق البطارية', 'Battery bay')}</div><div className="text-[14px] text-slate-300">${t('البطارية خلف المحور في صندوق مطبوع، تُفك بسهولة لأنها تُشحن خارج الروبوت على شاحن balance.', 'The pack sits behind the axle in a printed tray and comes out easily, because it is charged outside the robot on a balance charger.')}</div></div>
      </div>
    <//>`;
  }

  /* ---------- BOM ---------- */
  const SUBC = { brain: '#06B6D4', motion: '#A78BFA', sensors: '#22D3EE', power: '#F59E0B', controls: '#10B981', mech: '#94A3B8' };
  function Bom() {
    const [ov, setOv] = useLocal('bom', {});
    const [f, setF] = useState('all');
    const rows = MMD.BOM.map((b) => ({ ...b, price: ov[b.id]?.price ?? b.price, mass: ov[b.id]?.mass ?? b.mass, act: !!ov[b.id]?.act }));
    const tot = rows.reduce((s, r) => s + r.qty * r.price, 0), mass = rows.reduce((s, r) => s + r.qty * r.mass, 0);
    const nAct = rows.filter((r) => r.act).length;
    const upd = (id, k, v) => setOv({ ...ov, [id]: { ...(ov[id] || {}), [k]: v } });
    const shown = rows.filter((r) => f === 'all' || r.sub === f);
    const pct = tot / 200;
    const subs = [['all', t('الكل', 'All')], ['brain', 'Brain'], ['motion', 'Motion'], ['sensors', 'Sensors'], ['power', 'Power'], ['controls', 'Controls'], ['mech', 'Mech']];
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="ClipboardList" className="text-amber-400" />${t('قائمة القطع والميزانية', 'BOM and budget')}</h3>
        <button className="btn !min-h-[34px] text-xs" onClick=${() => setOv({})}><${Icon} n="RotateCcw" size=${14} />${t('رجوع للتقديرات', 'Reset to estimates')}</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3 mb-4">
        <div className="glass2 p-3 md:col-span-2">
          <div className="flex items-end justify-between mb-2"><div><div className="text-sm text-slate-400">${t('التكلفة من 200$', 'Cost of $200')}</div><div className="text-3xl font-extrabold text-white mono">$${tot.toFixed(2)}</div></div><div className="mono text-lg" style=${{ color: pct > 1 ? '#F43F5E' : pct > .8 ? '#F59E0B' : '#10B981' }}>${Math.round(pct * 100)}%</div></div>
          <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden flex ltr">${rows.map((r) => html`<div key=${r.id} title=${r.name} style=${{ width: (r.qty * r.price / 200 * 100) + '%', background: SUBC[r.sub], borderInlineEnd: '1px solid #0B0F19' }}></div>`)}</div>
          <div className="text-[12.5px] text-slate-400 mt-1.5">${t(`${nAct} من ${rows.length} أسعار مؤكدة. الباقي تقديرات: اكتبوا السعر الحقيقي في الجدول وعلّموا "فعلي"`, `${nAct} of ${rows.length} prices confirmed. The rest are estimates: type the real price and tick "actual"`)} ${nAct < rows.length ? html`<${EM} />` : null}</div>
        </div>
        <div className="glass2 p-3"><div className="text-sm text-slate-400">${t('الكتلة التقديرية', 'Estimated mass')}</div><div className="text-3xl font-extrabold text-white mono">${Math.round(mass)} g</div><div className="text-[12.5px] text-slate-400 mt-1">${t('أثقل قطعة: البطارية ثم الهيكل', 'Heaviest: battery, then chassis')}</div></div>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-2">${subs.map((s) => html`<button key=${s[0]} className="chip cursor-pointer" onClick=${() => setF(s[0])} style=${{ borderColor: f === s[0] ? (SUBC[s[0]] || '#06B6D4') : undefined, color: f === s[0] ? '#fff' : '#94A3B8', background: f === s[0] ? (SUBC[s[0]] || '#06B6D4') + '26' : 'transparent', minHeight: 32 }}>${s[1]}</button>`)}</div>
      <div className="scroll"><table className="w-full min-w-[720px] text-[14px]">
        <thead><tr><th>${t('القطعة', 'Part')}</th><th>Ref</th><th className="text-end">${t('العدد', 'Qty')}</th><th>${t('سعر الوحدة $', 'Unit $')}</th><th className="text-end">${t('المجموع', 'Total')}</th><th>${t('الكتلة g', 'Mass g')}</th><th>${t('فعلي', 'Actual')}</th></tr></thead>
        <tbody>${shown.map((r) => html`<tr key=${r.id}>
          <td><div className="flex items-start gap-2"><span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style=${{ background: SUBC[r.sub] }}></span><div><div className="text-white font-semibold ltr" style=${{ textAlign: 'start' }}>${r.name}</div><div className="text-[12.5px] text-slate-400">${tp(r.role)}</div></div></div></td>
          <td className="mono text-[12.5px] text-slate-300 whitespace-nowrap">${r.ref}</td><td className="mono text-end">${r.qty}</td>
          <td><input type="number" step="0.1" min="0" aria-label=${'price ' + r.name} value=${r.price} onChange=${(e) => upd(r.id, 'price', +e.target.value)} className="w-20 mono" /></td>
          <td className="mono text-end whitespace-nowrap">$${(r.qty * r.price).toFixed(2)}</td>
          <td><input type="number" step="0.5" min="0" aria-label=${'mass ' + r.name} value=${r.mass} onChange=${(e) => upd(r.id, 'mass', +e.target.value)} className="w-16 mono" /></td>
          <td><input type="checkbox" aria-label="actual" checked=${r.act} onChange=${(e) => upd(r.id, 'act', e.target.checked)} className="w-5 h-5 accent-emerald-500" /></td></tr>`)}</tbody>
      </table></div>
      <p className="text-[12.5px] text-slate-500 mt-2">${t('الأسعار والكتل الابتدائية تقديرات نموذجية للسوق، وليست من فواتيركم. القطع والمراجع (Refs) من المخطط rev 4. ملاحظة: parts-list.md القديم يذكر DevKitC-1 ومقسّم 100k+33k؛ المخطط الأحدث يستخدم T7-S3 و100k+20k.', 'Starting prices and masses are typical market estimates, not your receipts. Parts and refs come from schematic rev 4. Note: the older parts-list.md says DevKitC-1 and a 100k+33k divider; the newer schematic uses the T7-S3 and 100k+20k.')}</p>
    <//>`;
  }

  function M2() {
    return html`<div className="space-y-5 fadein">
      <${H2} icon="Box" color="#10B981" title=${t('M2: الهيكل والتصميم الميكانيكي', 'M2: chassis and mechanical design')} sub=${t('أبعاد حقيقية من micromouse_chassis.stl (‏90 × 96 × 22 mm) ومن مواقع الحساسات على الـPCB.', 'True dimensions from micromouse_chassis.stl (90 × 96 × 22 mm) and the sensor positions on the PCB.')} />
      <${TopDown} />
      <${SideView} />
      <${Bom} />
    </div>`;
  }
  Object.assign(MM, { M2 });
})();
