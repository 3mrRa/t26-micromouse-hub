/* viva.js: viva trainer + app shell */
(function () {
  const { useState, useEffect, useMemo } = React;
  const { html, t, tp, Icon, Card, H2, Seg, useLocal, useInterval } = MM;
  const MC = { M0: '#94A3B8', M1: '#06B6D4', M2: '#10B981', M3: '#F59E0B' };

  function Viva() {
    const [mast, setMast] = useLocal('mastered', {});
    const [f, setF] = useState('all');
    const [order, setOrder] = useState(() => MMD.Q.map((_, i) => i));
    const [pos, setPos] = useState(0);
    const [show, setShow] = useState(false), [deep, setDeep] = useState(false);
    const [timer, setTimer] = useState(null);
    const [hideM, setHideM] = useState(false);
    useInterval(() => setTimer((x) => (x > 0 ? x - 1 : null)), timer ? 1000 : null);
    const list = order.filter((i) => (f === 'all' || MMD.Q[i][0] === f) && (!hideM || !mast[i]));
    const cur = list.length ? list[Math.min(pos, list.length - 1)] : null, q = cur !== null ? MMD.Q[cur] : null;
    const go = (d) => { setPos((p) => (list.length ? (Math.min(p, list.length - 1) + d + list.length) % list.length : 0)); setShow(false); setDeep(false); setTimer(null); };
    useEffect(() => { setPos(0); setShow(false); setDeep(false); }, [f, hideM]);
    useEffect(() => {
      const k = (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.key === ' ') { e.preventDefault(); setShow((s) => !s); } if (e.key === 'ArrowRight') go(MM.lang === 'ar' ? -1 : 1); if (e.key === 'ArrowLeft') go(MM.lang === 'ar' ? 1 : -1); };
      window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
    });
    const stats = ['M0', 'M1', 'M2', 'M3'].map((m) => { const idx = MMD.Q.map((x, i) => [x, i]).filter(([x]) => x[0] === m); return [m, idx.filter(([, i]) => mast[i]).length, idx.length]; });
    const tot = Object.keys(mast).filter((k) => mast[k]).length;
    return html`<div className="space-y-5 fadein">
      <${H2} icon="GraduationCap" color="#F43F5E" title=${t('جهّز حالك لمناقشة الدكتور', 'Get ready for the viva')} sub=${t('أسئلة "كونوا جاهزين" الرسمية وأسئلة متابعة متوقعة، بإجابات مبنية على روبوتنا نحن. جواب 30 ثانية، ثم الشرح العميق.', 'The official "be ready to answer" questions plus likely follow-ups, answered from our own robot. A 30-second answer first, then the deep explanation.')} />
      <div className="grid gap-3" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(9.5rem,1fr))' }}>
        ${stats.map(([m, a, b]) => html`<button key=${m} onClick=${() => setF(f === m ? 'all' : m)} className="glass2 p-3 text-start transition" style=${{ borderColor: f === m ? MC[m] : undefined, background: f === m ? MC[m] + '1c' : undefined }}>
          <div className="flex items-center justify-between"><span className="mono font-bold" style=${{ color: MC[m] }}>${m}</span><span className="mono text-sm text-slate-300">${a}/${b}</span></div>
          <div className="h-1.5 rounded-full bg-slate-800 mt-2 overflow-hidden ltr"><div className="h-full transition-all" style=${{ width: (a / b * 100) + '%', background: MC[m] }}></div></div></button>`)}
        <div className="glass2 p-3"><div className="text-xs text-slate-400">${t('المُتقن', 'Mastered')}</div><div className="mono text-2xl font-extrabold text-emerald-400">${tot}<span className="text-base text-slate-500">/${MMD.Q.length}</span></div></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] items-start">
        <div>
          ${q ? html`<${Card} className="glow-cy !p-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-slate-700/50">
              <div className="flex items-center gap-2"><span className="chip mono" style=${{ color: MC[q[0]], borderColor: MC[q[0]] + '88' }}>${q[0]}</span><span className="text-sm text-slate-400 mono">${Math.min(pos, list.length - 1) + 1} / ${list.length}</span></div>
              <button className="btn !min-h-[36px] !px-3 text-sm" onClick=${() => setTimer(timer ? null : 30)}><${Icon} n="Timer" size=${15} />${timer ? timer + ' s' : t('جاوب بصوت عالٍ 30s', 'Answer aloud 30 s')}</button>
            </div>
            <div className="px-4 sm:px-6 py-6 min-h-[150px] grid place-items-center text-center relative">
              ${timer ? html`<div className="absolute inset-x-0 top-0 h-1 bg-slate-800 ltr"><div className="h-full bg-rose-500 transition-all duration-1000" style=${{ width: (timer / 30 * 100) + '%' }}></div></div>` : null}
              <h3 className="text-[22px] sm:text-[27px] font-extrabold text-white leading-snug" style=${{ textWrap: 'balance' }}>${tp(q[1])}</h3>
            </div>
            ${show ? html`<div className="px-4 sm:px-6 pb-5 space-y-3 fadein">
              <div className="rounded-xl p-4" style=${{ background: '#10B98114', border: '1px solid #10B98155' }}><div className="text-sm font-bold text-emerald-300 mb-1 flex items-center gap-1.5"><${Icon} n="Clock3" size=${15} />${t('جواب الامتحان (30 ثانية)', '30-second exam answer')}</div><p className="text-[16px] text-slate-100 leading-relaxed">${tp(q[2])}</p></div>
              ${deep ? html`<div className="rounded-xl p-4 fadein" style=${{ background: '#06B6D412', border: '1px solid #06B6D44d' }}><div className="text-sm font-bold text-cyan-300 mb-1 flex items-center gap-1.5"><${Icon} n="Microscope" size=${15} />${t('الشرح الهندسي العميق', 'Deep engineering explanation')}</div><p className="text-[15.5px] text-slate-200 leading-relaxed">${tp(q[3])}</p></div>`
          : html`<button className="btn w-full" onClick=${() => setDeep(true)}><${Icon} n="Microscope" size=${16} />${t('اعرض الشرح العميق', 'Show the deep explanation')}</button>`}
            </div>` : html`<div className="px-4 sm:px-6 pb-5"><button className="btn on w-full !min-h-[48px] text-base" onClick=${() => setShow(true)}><${Icon} n="Eye" size=${18} />${t('اعرض الجواب (مسطرة المسافة)', 'Reveal answer (space bar)')}</button></div>`}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-700/50 bg-slate-950/30">
              <div className="flex gap-2"><button className="btn" onClick=${() => go(-1)} aria-label="previous"><${Icon} n=${MM.lang === 'ar' ? 'ChevronRight' : 'ChevronLeft'} size=${18} /></button><button className="btn" onClick=${() => go(1)} aria-label="next"><${Icon} n=${MM.lang === 'ar' ? 'ChevronLeft' : 'ChevronRight'} size=${18} /></button>
                <button className="btn" onClick=${() => { const o = order.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[o[i], o[j]] = [o[j], o[i]]; } setOrder(o); setPos(0); setShow(false); setDeep(false); }}><${Icon} n="Shuffle" size=${16} />${t('خلط', 'Shuffle')}</button></div>
              <button className=${'btn ' + (mast[cur] ? 'em' : '')} onClick=${() => { setMast({ ...mast, [cur]: !mast[cur] }); }}><${Icon} n=${mast[cur] ? 'BadgeCheck' : 'Circle'} size=${17} />${mast[cur] ? t('مُتقن', 'Mastered') : t('علّم كمُتقن', 'Mark as mastered')}</button>
            </div>
          <//>` : html`<${Card}><div className="text-center py-10"><${Icon} n="PartyPopper" size=${36} className="mx-auto text-emerald-400" /><div className="text-xl font-bold text-white mt-2">${t('أتقنت كل أسئلة هذا الفلتر', 'Every card in this filter is mastered')}</div><button className="btn mt-3" onClick=${() => setHideM(false)}>${t('اعرض المُتقن أيضاً', 'Show mastered cards too')}</button></div><//>`}
        </div>
        <${Card} className="!p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
            <${Seg} value=${f} onChange=${setF} opts=${[['all', t('الكل', 'All')], ['M0', 'M0'], ['M1', 'M1'], ['M2', 'M2'], ['M3', 'M3']]} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300 px-1 mb-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-emerald-500" checked=${hideM} onChange=${(e) => setHideM(e.target.checked)} />${t('أخفِ المُتقن', 'Hide mastered')}</label>
          <div className="max-h-[560px] overflow-y-auto space-y-1 pe-1">${list.map((i, k) => html`<button key=${i} onClick=${() => { setPos(k); setShow(false); setDeep(false); }} className="w-full text-start flex items-start gap-2 p-2 rounded-lg transition hover:bg-slate-800/60" style=${{ background: i === cur ? '#06B6D41f' : undefined }}>
            <${Icon} n=${mast[i] ? 'BadgeCheck' : 'Circle'} size=${16} className="mt-0.5 shrink-0" style=${{ color: mast[i] ? '#10B981' : '#475569' }} />
            <span className="text-[13.5px] leading-snug text-slate-200"><b className="mono text-[11px] me-1" style=${{ color: MC[MMD.Q[i][0]] }}>${MMD.Q[i][0]}</b>${tp(MMD.Q[i][1])}</span></button>`)}</div>
          <button className="btn w-full mt-2 !min-h-[34px] text-xs" onClick=${() => setMast({})}><${Icon} n="RotateCcw" size=${14} />${t('صفّر التقدم', 'Reset progress')}</button>
        <//>
      </div>
    </div>`;
  }

  const NAV = [['overview', 'LayoutDashboard', ['نظرة عامة', 'Overview']], ['m0', 'Flag', ['M0 القواعد', 'M0 Rules']], ['m1', 'Network', ['M1 الخوارزمية', 'M1 Algorithm']], ['m2', 'Box', ['M2 الهيكل', 'M2 Chassis']], ['m3', 'Cpu', ['M3 الإلكترونيات', 'M3 Electronics']], ['viva', 'GraduationCap', ['المناقشة', 'Viva prep']]];
  const route = () => { const h = (location.hash || '').slice(1); return NAV.some((n) => n[0] === h) ? h : 'overview'; };

  function App() {
    const [lang, setLang] = useLocal('lang', 'ar');
    const [page, setPage] = useState(route);
    MM.lang = lang;
    useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }, [lang]);
    useEffect(() => { const f = () => { setPage(route()); window.scrollTo({ top: 0 }); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
    const idx = NAV.findIndex((n) => n[0] === page);
    const P = { overview: MM.Overview, m0: MM.M0, m1: MM.M1, m2: MM.M2, m3: MM.M3, viva: Viva }[page];
    return html`<div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800/80" style=${{ background: 'rgba(11,15,25,.86)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
        <div className="max-w-[1240px] mx-auto px-4 h-16 flex items-center gap-3">
          <a href="#overview" className="flex items-center gap-2 shrink-0" aria-label="T26 home">
            <span className="grid place-items-center w-9 h-9 rounded-lg" style=${{ background: 'linear-gradient(135deg,#06B6D4,#10B981)', boxShadow: '0 0 18px #06B6D466' }}><${Icon} n="Bot" size=${20} className="text-slate-950" /></span>
            <span className="hidden sm:block leading-tight"><span className="block font-extrabold text-white text-[15px]">T26 Micromouse</span><span className="block text-[11px] text-slate-400">ENCS4380 · ${t('منصة التحضير', 'study hub')}</span></span>
          </a>
          <nav className="flex-1 navscroll flex gap-1" aria-label="sections">${NAV.map((n, i) => html`<a key=${n[0]} href=${'#' + n[0]} className=${'btn !min-h-[38px] !px-2.5 shrink-0 text-[13.5px] ' + (page === n[0] ? 'on' : '')} style=${page === n[0] ? null : { background: 'transparent', borderColor: 'transparent', color: i < 5 && i > 0 && i <= 4 ? '#CBD5E1' : '#CBD5E1' }} aria-current=${page === n[0] ? 'page' : null}>
            <${Icon} n=${n[1]} size=${16} /><span className="hidden md:inline">${tp(n[2])}</span><span className="md:hidden">${n[0] === 'overview' ? '' : n[0] === 'viva' ? tp(['المناقشة', 'Viva']) : n[0].toUpperCase()}</span></a>`)}</nav>
          <button className="btn !min-h-[38px] !px-2.5 shrink-0 mono" onClick=${() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="language"><${Icon} n="Languages" size=${16} /><span className=${lang === 'ar' ? 'text-cyan-300' : 'text-slate-500'}>AR</span>/<span className=${lang === 'en' ? 'text-cyan-300' : 'text-slate-500'}>EN</span></button>
        </div>
      </header>
      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 py-6" key=${page + lang}><${P} /></main>
      <footer className="border-t border-slate-800/80 mt-6">
        <div className="max-w-[1240px] mx-auto px-4 py-5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-500">
          <span>${t('المصادر: micromouse.kicad_sch (rev 4، ‏2026-11-09)، micromouse.kicad_pcb، micromouse_chassis.stl، caster_spacer_3.7mm، ‏student kit (solver.c، mouse_hal.h، M1.md). شارات EDIT_ME = معلومة غير موجودة في الملفات.', 'Sources: micromouse.kicad_sch (rev 4, 2026-11-09), micromouse.kicad_pcb, micromouse_chassis.stl, caster_spacer_3.7mm, the student kit (solver.c, mouse_hal.h, M1.md). EDIT_ME badges = facts missing from the files.')}</span>
          <div className="flex gap-2">${idx > 0 ? html`<a className="btn !min-h-[36px]" href=${'#' + NAV[idx - 1][0]}><${Icon} n=${lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'} size=${15} />${tp(NAV[idx - 1][2])}</a>` : null}${idx < NAV.length - 1 ? html`<a className="btn on !min-h-[36px]" href=${'#' + NAV[idx + 1][0]}>${tp(NAV[idx + 1][2])}<${Icon} n=${lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'} size=${15} /></a>` : null}</div>
        </div>
      </footer>
    </div>`;
  }

  class Boundary extends React.Component {
    constructor(p) { super(p); this.state = { e: null }; }
    static getDerivedStateFromError(e) { return { e }; }
    render() { return this.state.e ? html`<div style=${{ padding: 32, color: '#FDA4AF', fontFamily: 'monospace' }}>Error: ${String(this.state.e && this.state.e.message)}</div>` : this.props.children; }
  }
  ReactDOM.createRoot(document.getElementById('root')).render(html`<${Boundary}><${App} /><//>`);
})();
