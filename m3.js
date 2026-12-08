/* m3.js: electronics flagship */
(function () {
  const { useState, useRef, useEffect, useMemo } = React;
  const { html, t, tp, Icon, EM, Card, H2, Callout, Seg, Toggle, Code, CopyBtn, useLocal, useWidth, useInterval } = MM;
  const SUBS = MMD.SUBS;
  const hex = (v) => '0x' + v.toString(16).toUpperCase().padStart(2, '0');

  /* ================= A. schematic + PCB ================= */
  const WHY = {
    power: [['البطارية 2S (6.6–8.4V) ← SW1 ← VBAT تتفرع لثلاثة: الدرايفر مباشرة (C1 100µF + C2 100nF)، منظّم TSR 1-2450 ← +5V_BUCK (C3) ← D1 1N5817 ← +5V للوحة، ومقسّم R1/R2 + C6 ← IO1. أرضي واحد للجميع.', '2S pack (6.6–8.4 V) → SW1 → VBAT splits three ways: the driver directly (C1 100 µF + C2 100 nF), the TSR 1-2450 buck → +5V_BUCK (C3) → D1 1N5817 → +5V into the board, and the R1/R2 + C6 divider → IO1. One ground for all.'], ['2S فقط: الـDRV8833 يموت فوق 10.8V. لا حماية عكس قطبية: افحص + و − قبل التوصيل.', '2S only: the DRV8833 dies above 10.8 V. No reverse-polarity protection: check + and − first.']],
    brain: [['LilyGO T7-S3 V1.1: ‏ESP32-S3 ثنائي النواة 240 MHz، ‏16MB flash و8MB PSRAM، ‏USB-C أصلي، ومنظّم 3.3V داخلي يغذي كل الحساسات. مركّب على socket فيمكن فكه.', 'LilyGO T7-S3 V1.1: dual-core 240 MHz ESP32-S3, 16 MB flash and 8 MB PSRAM, native USB-C, and an on-board 3.3 V regulator that feeds every sensor. Mounted in a socket, so it unplugs.'], ['حوالي 25 GPIO حرة والروبوت يحتاج 20. الـPSRAM تأخذ IO35–37 فلا تظهر على الرأس.', 'About 25 free GPIO and the robot needs 20. The PSRAM takes IO35–37, so they are not on the headers.']],
    motion: [['DRV8833 بدون pin PWM: نعمل PWM على IN1–IN4 (IO4, IO5, IO6, IO7). EEP/nSLEEP على IO15، nFAULT على IO16. في setup(): كل IN على LOW أولاً ثم EEP HIGH.', 'DRV8833 has no PWM pin: we PWM IN1–IN4 (IO4, IO5, IO6, IO7). EEP/nSLEEP on IO15, nFAULT on IO16. In setup(): all IN LOW first, then EEP HIGH.'], ['كل محرك على JST-PH بـ6 أرجل: MOT1, GND, A, B, 3V3, MOT2. ‏C4/C5 على أطراف المحرك. الإنكودر على 3V3 دائماً.', 'Each motor on a 6-pin JST-PH: MOT1, GND, A, B, 3V3, MOT2. C4/C5 across the motor tabs. Encoders always on 3V3.']],
    sensors: [['ناقل I²C واحد: SDA = IO8، SCL = IO9. ‏MPU6500 على 0x68 (INT على IO38). ‏3 × VL53L0X تبدأ كلها 0x29 وتأخذ 0x30/0x31/0x32 عبر XSHUT على IO10/IO12/IO14.', 'One I²C bus: SDA = IO8, SCL = IO9. MPU6500 at 0x68 (INT on IO38). 3 × VL53L0X all start at 0x29 and get 0x30/0x31/0x32 through XSHUT on IO10/IO12/IO14.'], ['الموديولات عليها pull-ups أصلاً. سلسلة I²C أقصر من ~30 cm.', 'The modules already carry pull-ups. Keep the I²C chain under ~30 cm.']],
    controls: [['START على IO40 و RESET على IO39، كل زر إلى GND مع INPUT_PULLUP: مضغوط = 0، بدون مقاومات. الـLED الأخضر IO17 على اللوحة نفسها.', 'START on IO40 and RESET on IO39, each button to GND with INPUT_PULLUP: pressed = 0, no resistors. The green LED IO17 is on the board itself.'], ['لا يوجد buzzer في المخطط. اختبار M3 يذكر buzzer: أضيفوه أو برّروا استخدام الـLED.', 'There is no buzzer in the schematic. The M3 test list mentions one: add it, or justify using the LED.']]
  };

  function SchViewer({ sub }) {
    const box = useRef(null); const W = useWidth(box);
    const [v, setV] = useState({ s: 1, x: 0, y: 0 });
    const drag = useRef(null);
    const H = W * 297 / 420;
    useEffect(() => {
      if (!sub) { setV({ s: 1, x: 0, y: 0 }); return; }
      const [rx, ry, rw, rh] = SUBS[sub].sch, k = W / 420, s = Math.min(420 / rw, 297 / rh) * .95;
      setV({ s, x: -(rx + rw / 2) * k * s + W / 2, y: -(ry + rh / 2) * k * s + H / 2 });
    }, [sub, W]);
    const zoom = (f) => setV((o) => { const s = Math.max(1, Math.min(8, o.s * f)), cx = W / 2, cy = H / 2; return { s, x: cx - (cx - o.x) * s / o.s, y: cy - (cy - o.y) * s / o.s }; });
    return html`<div>
      <div ref=${box} className="relative rounded-xl overflow-hidden bg-white touch-none" style=${{ height: H, cursor: 'grab' }}
        onPointerDown=${(e) => { drag.current = [e.clientX, e.clientY, v.x, v.y]; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove=${(e) => { if (drag.current) { const [a, b, x, y] = drag.current; setV({ ...v, x: x + e.clientX - a, y: y + e.clientY - b }); } }}
        onPointerUp=${() => (drag.current = null)} onWheel=${(e) => { zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }}>
        <img src="assets/micromouse.svg" alt="KiCad schematic micromouse rev 4" draggable="false" style=${{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${v.x}px,${v.y}px) scale(${v.s})`, transition: drag.current ? 'none' : 'transform .45s ease', maxWidth: 'none' }} />
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-2"><button className="btn !min-h-[34px]" onClick=${() => zoom(1.4)} aria-label="zoom in"><${Icon} n="ZoomIn" size=${16} /></button><button className="btn !min-h-[34px]" onClick=${() => zoom(1 / 1.4)} aria-label="zoom out"><${Icon} n="ZoomOut" size=${16} /></button><button className="btn !min-h-[34px]" onClick=${() => setV({ s: 1, x: 0, y: 0 })}><${Icon} n="Maximize" size=${16} />${t('الكل', 'Fit')}</button><span className="text-[13px] text-slate-400">${t('اسحب للتحريك، العجلة للتكبير. مُصدَّر من KiCad 10.', 'Drag to pan, wheel to zoom. Exported from KiCad 10.')}</span></div>
    </div>`;
  }

  function PcbViewer({ sub, setSub }) {
    const [part, setPart] = useState('U1');
    const [hov, setHov] = useState('');
    const [lay, setLay] = useState('both');
    const P = window.PCB, nets = sub ? new Set(SUBS[sub].nets) : null, parts = sub ? new Set(SUBS[sub].parts) : null;
    const netOf = (nm) => { for (const k in SUBS) if (SUBS[k].nets.includes(nm)) return k; return null; };
    const segCol = (s) => { if (hov && s[6] === hov) return '#FFFFFF'; if (nets) return nets.has(s[6]) ? SUBS[sub].color : '#1F2937'; return s[5] === 0 ? '#E0565B' : '#4C7FD9'; };
    const fp = P.fps.find((f) => f.ref === part);
    const segs = P.segs.filter((s) => lay === 'both' || (lay === 'F' ? s[5] === 0 : s[5] === 1));
    return html`<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] items-start">
      <div>
        <div className="rounded-xl overflow-hidden ltr" style=${{ background: '#04140E' }}>
          <svg viewBox="-3 -3 96 102" width="100%" style=${{ display: 'block', maxHeight: '70vh' }} role="img" aria-label="PCB layout">
            <rect x="0" y="0" width="90" height="96" rx="1.5" fill="#0B3B2A" stroke="#D4D4AA" strokeWidth=".35" />
            ${segs.filter((s) => s[5] === 1).concat(segs.filter((s) => s[5] === 0)).map((s, i) => html`<line key=${i} x1=${s[0]} y1=${s[1]} x2=${s[2]} y2=${s[3]} stroke=${segCol(s)} strokeWidth=${s[4]} strokeLinecap="round" opacity=${nets && !nets.has(s[6]) && s[6] !== hov ? .55 : s[5] === 1 ? .8 : .95} onMouseEnter=${() => setHov(s[6])} onMouseLeave=${() => setHov('')}><title>${s[6] || '—'}</title></line>`)}
            ${P.vias.map((v, i) => html`<circle key=${'v' + i} cx=${v[0]} cy=${v[1]} r=".35" fill="#C9A227" stroke="#0B3B2A" strokeWidth=".1"><title>${v[2]}</title></circle>`)}
            ${P.fps.map((f) => { const on = !parts || parts.has(f.ref), sel = f.ref === part; return html`<g key=${f.ref} onClick=${() => { setPart(f.ref); const k = Object.keys(SUBS).find((k) => SUBS[k].parts.includes(f.ref)); if (k && sub && k !== sub) setSub(k); }} style=${{ cursor: 'pointer' }} opacity=${on ? 1 : .35}>
              ${f.bb && f.bb[2] - f.bb[0] > .5 ? html`<rect x=${f.bb[0]} y=${f.bb[1]} width=${f.bb[2] - f.bb[0]} height=${f.bb[3] - f.bb[1]} fill=${sel ? '#22D3EE22' : 'transparent'} stroke=${sel ? '#22D3EE' : '#E5E7EB'} strokeWidth=${sel ? .45 : .18} rx=".4" />` : null}
              ${f.pads.map((p, i) => p[5] === 'c' || p[5] === 'o' ? html`<ellipse key=${i} cx=${p[1]} cy=${p[2]} rx=${p[3] / 2} ry=${p[4] / 2} fill=${p[6] ? '#D4A93A' : '#8C7A45'} />` : html`<rect key=${i} x=${p[1] - p[3] / 2} y=${p[2] - p[4] / 2} width=${p[3]} height=${p[4]} rx=".2" fill=${p[6] ? '#D4A93A' : '#8C7A45'} />`)}
              ${f.bb && f.ref[0] !== 'H' ? html`<text x=${(f.bb[0] + f.bb[2]) / 2} y=${Math.max(2.2, f.bb[1] - .7)} fontSize="2.3" textAnchor="middle" fill=${sel ? '#67E8F9' : '#F1F5F9'} className="m" style=${{ paintOrder: 'stroke', stroke: '#04140E', strokeWidth: .5 }}>${f.ref}</text>` : null}</g>`; })}
            <text x="45" y="99.5" fontSize="2.6" textAnchor="middle" fill="#94A3B8">▲ FRONT · 90 × 96 mm</text>
          </svg>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2"><${Seg} value=${lay} onChange=${setLay} opts=${[['both', 'F.Cu + B.Cu'], ['F', 'F.Cu'], ['B', 'B.Cu']]} /><span className="mono text-[13px] text-slate-300 ltr">${hov ? 'net: ' + hov : t('مرّر فوق مسار لترى اسمه', 'hover a trace for its net')}</span></div>
      </div>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">${[['496', t('مسار', 'tracks')], ['39', 'vias'], ['2', t('طبقة، 1.0 mm', 'layers, 1.0 mm')]].map((x) => html`<div key=${x[1]} className="glass2 p-2"><div className="mono text-xl font-extrabold text-white">${x[0]}</div><div className="text-[11.5px] text-slate-400">${x[1]}</div></div>`)}</div>
        <div className="text-[13px] text-slate-400">${t('عرض المسارات: 0.3 mm للإشارات، 0.5–0.8 mm للطاقة. 4 ثقوب M3.', 'Track widths: 0.3 mm signals, 0.5–0.8 mm power. Four M3 holes.')}</div>
        ${fp ? html`<div className="glass2 p-3 fadein" key=${part}>
          <div className="flex items-baseline justify-between gap-2"><span className="mono text-lg font-bold text-cyan-300">${part}</span><span className="text-[13px] text-slate-400 ltr">${(MMD.PARTS[part] || [])[1] || ''}</span></div>
          <div className="text-white font-semibold mb-2 ltr" style=${{ textAlign: 'start' }}>${(MMD.PARTS[part] || [part])[0]}</div>
          <div className="max-h-56 overflow-y-auto"><table className="w-full text-[12.5px] mono ltr"><tbody>${fp.pads.filter((p, i, a) => a.findIndex((q) => q[0] === p[0]) === i).map((p) => html`<tr key=${p[0]}><td className="text-slate-400 !py-1">${p[0]}</td><td className="!py-1" style=${{ color: p[6] ? (SUBS[netOf(p[6])]?.color || '#E2E8F0') : '#475569' }}>${p[6] || 'nc'}</td></tr>`)}</tbody></table></div>
        </div>` : null}
      </div>
    </div>`;
  }

  function Explorer() {
    const [tab, setTab] = useState('pcb');
    const [sub, setSub] = useState('power');
    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <${Seg} value=${tab} onChange=${setTab} opts=${[['pcb', t('الـPCB تفاعلي', 'PCB, interactive')], ['sch', t('المخطط (KiCad)', 'Schematic (KiCad)')], ['render', t('صورة KiCad للـPCB', 'KiCad PCB render')]]} />
        <div className="flex flex-wrap gap-1.5">${Object.keys(SUBS).map((k) => html`<button key=${k} className="chip cursor-pointer" style=${{ minHeight: 34, borderColor: sub === k ? SUBS[k].color : SUBS[k].color + '55', color: sub === k ? '#fff' : SUBS[k].color, background: sub === k ? SUBS[k].color + '30' : 'transparent' }} onClick=${() => setSub(sub === k ? null : k)}>${t(SUBS[k].ar, SUBS[k].en)}</button>`)}</div>
      </div>
      ${tab === 'pcb' ? html`<${PcbViewer} sub=${sub} setSub=${setSub} />` : tab === 'sch' ? html`<${SchViewer} sub=${sub} />` : html`<div className="rounded-xl p-3 ltr" style=${{ background: '#F8FAFC' }}><img src="assets/pcb.svg" alt="KiCad PCB render" className="mx-auto" style=${{ maxHeight: '70vh', width: 'auto', maxWidth: '100%' }} /></div>`}
      ${sub ? html`<div className="grid gap-3 md:grid-cols-2 mt-4 fadein" key=${sub}>
        <div className="glass2 p-3.5" style=${{ borderInlineStart: '3px solid ' + SUBS[sub].color }}><div className="font-bold text-white mb-1">${t(SUBS[sub].ar, SUBS[sub].en)}</div><p className="text-[15px] text-slate-200 leading-relaxed">${tp(WHY[sub][0])}</p><p className="text-[14px] text-slate-400 mt-2">${tp(WHY[sub][1])} ${sub === 'controls' ? html`<${EM}>buzzer<//>` : null}</p></div>
        <div className="glass2 p-3.5"><div className="text-sm text-slate-400 mb-2">${t('القطع', 'Parts')}</div><div className="flex flex-wrap gap-1.5">${SUBS[sub].parts.map((r) => html`<span key=${r} className="chip mono" style=${{ borderColor: SUBS[sub].color + '77' }}><b className="text-white">${r}</b><span className="text-slate-400 font-normal">${(MMD.PARTS[r] || [''])[0]}</span></span>`)}</div>
          ${SUBS[sub].nets.length ? html`<div className="text-sm text-slate-400 mt-3 mb-1.5">Nets</div><div className="flex flex-wrap gap-1 mono text-[12px] ltr">${SUBS[sub].nets.map((nn) => html`<span key=${nn} className="px-1.5 py-0.5 rounded" style=${{ background: SUBS[sub].color + '22', color: SUBS[sub].color }}>${nn}</span>`)}</div>` : null}</div>
      </div>` : null}
    <//>`;
  }

  /* ================= B. pinout ================= */
  const S3STRAP = [0, 3, 45, 46], CLSTRAP = [0, 2, 5, 12, 15];
  function pinInfo(p, classic) {
    const [, , g, net, note] = p, used = !!net && note !== 'pwr';
    const tags = [];
    if (g !== null) {
      if (!classic) {
        if (S3STRAP.includes(g)) tags.push(['STRAP', '#F43F5E']);
        if (g >= 1 && g <= 10) tags.push(['ADC1_CH' + (g - 1), '#10B981']);
        if (g >= 11 && g <= 20) tags.push(['ADC2_CH' + (g - 11), '#64748B']);
        if (g >= 39 && g <= 42) tags.push(['JTAG', '#64748B']);
        if (g === 43 || g === 44) tags.push(['UART0', '#64748B']);
      } else {
        if (g > 39) tags.push([t('غير موجود', 'does not exist'), '#F43F5E']);
        else if (g >= 6 && g <= 11) tags.push(['FLASH', '#F43F5E']);
        if (CLSTRAP.includes(g)) tags.push(['STRAP', '#F43F5E']);
        if (g >= 34 && g <= 39) tags.push(['INPUT-ONLY', '#F59E0B']);
        if (g >= 32 && g <= 39) tags.push(['ADC1', '#10B981']);
      }
    }
    let bad = false;
    if (classic && used && g !== null) bad = g > 39 || (g >= 6 && g <= 11) || g === 12 || (g === 39 && net === 'BTN_RESET');
    if (!classic && used && g !== null && S3STRAP.includes(g)) bad = true;
    return { tags, used, bad };
  }
  const PIN_NOTES = {
    strap: ['pin strapping في S3: مستواه عند الإقلاع يحدد الوضع. تركناه فارغاً.', 'S3 strapping pin: its boot level picks a mode. Left empty.'], boot: ['زر BOOT على اللوحة (IO0، strapping). فارغ.', 'BOOT button on the board (IO0, strapping). Empty.'],
    tbat: ['قراءة بطارية T7 الداخلية (خلية واحدة). لا نستخدمه.', 'The T7\'s own 1-cell battery sense. Not used.'], dup: ['نفس GPIO رجل أخرى على الرأس (JP1-5/JP1-6). لا توصل مرتين.', 'Same GPIO as another header pin (JP1-5/JP1-6). Never wire twice.'],
    uart: ['Serial (TX/RX) للبرمجة والسجلات. فارغ.', 'Serial (TX/RX) for flashing and logs. Empty.'], spare: ['احتياطي.', 'Spare.'], jtag: ['رجل JTAG، حرة لأن S3 يستخدم USB-JTAG الداخلي.', 'JTAG pin, free because the S3 uses its built-in USB-JTAG.'],
    led: ['LED الأخضر على اللوحة: غير موصول بالـPCB، نستخدمه في الكود.', 'Green LED on the board: not wired on our PCB, used from code.'], rst: ['Reset اللوحة (EN).', 'Board reset (EN).'], nc: ['غير موصول داخلياً.', 'Not connected inside.'], pwr: ['طاقة.', 'Power.']
  };
  function Pinout() {
    const [classic, setClassic] = useState(false);
    const [sel, setSel] = useState('JP1-12');
    const all = [...MMD.JP2, ...MMD.JP1], p = all.find((x) => x[0] === sel);
    const info = pinInfo(p, classic), N = MMD.NETS[p[3]];
    const usedG = all.filter((x) => x[2] !== null && x[3] && x[4] !== 'pwr' && x[4] !== 'led'), badN = all.filter((x) => pinInfo(x, classic).bad).length;
    const Row = ({ pin, side }) => { const i = pinInfo(pin, classic), n = MMD.NETS[pin[3]], c = n ? SUBS[n.sub].color : pin[4] === 'pwr' ? '#F59E0B' : '#334155';
      return html`<button onClick=${() => setSel(pin[0])} className=${'w-full flex items-center gap-1.5 py-[3px] px-1.5 rounded-md transition text-[12.5px] mono ' + (side === 'L' ? 'flex-row-reverse text-right' : 'text-left')}
        style=${{ background: sel === pin[0] ? '#06B6D426' : i.bad ? '#F43F5E1f' : 'transparent', outline: i.bad ? '1px solid #F43F5E88' : 'none' }}>
        <span className="w-3.5 h-3.5 rounded-full shrink-0 border-2" style=${{ borderColor: c, background: i.used || pin[4] === 'pwr' ? c : 'transparent' }}></span>
        <span className="text-slate-200 w-[4.6rem] shrink-0">${pin[1]}</span>
        <span className="truncate" style=${{ color: n ? c : pin[4] === 'pwr' ? '#FCD34D' : '#64748B' }}>${pin[3] || (i.tags[0] ? i.tags[0][0] : '—')}</span></button>`; };
    const cfg = `/* ---- Pins: from micromouse.kicad_pcb (T26, rev 4) ---- */
#define PIN_BUTTON_START  40   /* SW2, INPUT_PULLUP, pressed = 0 */
#define PIN_BUTTON_RESET  39   /* SW3 */
#define PIN_LED           17   /* T7-S3 on-board green LED */
#define PIN_BATTERY_ADC    1   /* ADC1_CH0, V = mV * 120 / 20 */

#define PIN_I2C_SDA        8
#define PIN_I2C_SCL        9
/* left, front-left, front, front-right, right */
#define PIN_TOF_XSHUT     { 10, -1, 12, -1, 14 }

#define PIN_MOTOR_L_IN1    4   /* DRV8833: PWM goes on the IN pins */
#define PIN_MOTOR_L_IN2    5
#define PIN_MOTOR_L_PWM   -1
#define PIN_MOTOR_R_IN1    6
#define PIN_MOTOR_R_IN2    7
#define PIN_MOTOR_R_PWM   -1
#define PIN_MOTOR_STBY    15   /* DRV8833 EEP / nSLEEP */
#define PIN_MOTOR_FAULT   16   /* nFAULT, extra */
#define PIN_IMU_INT       38   /* MPU6500 INT, extra */

#define PIN_ENC_L_A       47
#define PIN_ENC_L_B       18
#define PIN_ENC_R_A       42
#define PIN_ENC_R_B       41`;
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="Cpu" className="text-cyan-400" />${t('خريطة أرجل LilyGO T7-S3', 'LilyGO T7-S3 pin map')}</h3>
        <${Seg} value=${classic} onChange=${setClassic} opts=${[[false, t('قواعد ESP32-S3 (لوحتنا)', 'ESP32-S3 rules (ours)')], [true, t('لو كانت ESP32 كلاسيكي', 'If it were a classic ESP32')]]} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] items-start">
        <div className="scroll"><div className="min-w-[440px] grid grid-cols-[minmax(0,1fr)_3.2rem_minmax(0,1fr)] gap-1 items-stretch ltr">
          <div className="space-y-0.5">${MMD.JP2.map((pin) => html`<${Row} key=${pin[0]} pin=${pin} side="L" />`)}</div>
          <div className="rounded-lg relative flex flex-col items-center justify-between py-2" style=${{ background: 'linear-gradient(#0E7490,#164E63)', border: '1px solid #22D3EE66' }}>
            <span className="mono text-[10px] text-cyan-100">JP2</span><span className="mono text-[10px] text-cyan-100 [writing-mode:vertical-rl] rotate-180 tracking-wide">ESP32-S3 · T7-S3 V1.1</span><span className="w-6 h-3 rounded-sm bg-slate-300/80 mono text-[7px] text-slate-800 grid place-items-center">USB</span>
          </div>
          <div className="space-y-0.5">${MMD.JP1.map((pin) => html`<${Row} key=${pin[0]} pin=${pin} side="R" />`)}</div>
        </div></div>
        <div className="space-y-3">
          <div className="glass2 p-3.5 fadein" key=${sel + classic}>
            <div className="flex items-baseline justify-between"><span className="mono text-lg font-bold text-white">${p[1]}</span><span className="mono text-sm text-slate-400">${p[0]}</span></div>
            ${p[3] ? html`<div className="mono text-[15px] mt-1" style=${{ color: N ? SUBS[N.sub].color : '#FCD34D' }}>${p[3]}</div>` : null}
            ${N ? html`<div className="text-[14px] text-slate-200 mt-1">${tp(N.role)}</div><div className="text-[13px] text-slate-400 mt-1 ltr mono" style=${{ textAlign: 'start' }}>→ ${N.to}</div>` : html`<div className="text-[14px] text-slate-300 mt-1">${tp(PIN_NOTES[p[4]] || ['—', '—'])}</div>`}
            <div className="flex flex-wrap gap-1 mt-2">${info.tags.map((tg) => html`<span key=${tg[0]} className="chip mono !text-[11px]" style=${{ color: tg[1], borderColor: tg[1] + '88' }}>${tg[0]}</span>`)}</div>
            ${info.bad ? html`<div className="mt-2"><${Callout} tone="ro" icon="OctagonX" title=${t('مشكلة على ESP32 كلاسيكي', 'Breaks on a classic ESP32')}>${p[2] === 12 ? t('IO12 = MTDI strapping. موديول VL53L0X عليه pull-up على XSHUT، فيبقى HIGH عند الإقلاع ⇒ flash بجهد 1.8V ⇒ لا يقلع.', 'IO12 = MTDI strapping. The VL53L0X module pulls XSHUT up, so it is HIGH at boot ⇒ 1.8 V flash ⇒ no boot.') : p[2] > 39 ? t('هذه الرجل غير موجودة على ESP32 الكلاسيكي.', 'This pin does not exist on the classic ESP32.') : p[2] === 39 ? t('IO39 هناك input-only بدون pull-up داخلي ⇒ INPUT_PULLUP لن يعمل للزر.', 'There IO39 is input-only with no internal pull-up ⇒ INPUT_PULLUP fails for the button.') : t('IO6–IO11 هناك موصولة بالـflash الداخلي: استخدامها يوقف الشريحة.', 'There IO6–IO11 drive the internal flash: using them crashes the chip.')}<//></div>` : null}
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="glass2 p-2"><div className="mono text-2xl font-extrabold text-white">${usedG.length}</div><div className="text-[12px] text-slate-400">${t('GPIO مستخدمة', 'GPIO used')}</div></div>
            <div className="glass2 p-2"><div className="mono text-2xl font-extrabold" style=${{ color: badN ? '#F43F5E' : '#10B981' }}>${badN}</div><div className="text-[12px] text-slate-400">${classic ? t('ستتعطل على كلاسيكي', 'break on classic') : t('strapping مستخدمة', 'strapping pins used')}</div></div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3 mt-4">
        <${Callout} tone="ro" icon="ShieldAlert" title=${t('Strapping', 'Strapping pins')}>${t('S3: ‏IO0, IO3, IO45, IO46، كلها فارغة عندنا. القاعدة المشهورة 0, 2, 12, 15 للكلاسيكي؛ على S3 استخدمنا IO12 (XSHUT_F) وIO15 (DRV_SLEEP) بأمان.', 'S3: IO0, IO3, IO45, IO46, all empty on our board. The famous 0, 2, 12, 15 rule is for the classic chip; on the S3 we safely use IO12 (XSHUT_F) and IO15 (DRV_SLEEP).')}<//>
        <${Callout} tone="am" icon="ArrowDownToDot" title=${t('Input-only 34–39', 'Input-only 34–39')}>${t('هذه قاعدة الكلاسيكي (بدون pull-ups داخلية). على S3 كل الأرجل ثنائية الاتجاه، لذلك زر RESET على IO39 يعمل بـINPUT_PULLUP. IO35–37 محجوزة للـPSRAM في N16R8.', 'That is the classic rule (no internal pull-ups). On the S3 every pin is bidirectional, so RESET on IO39 works with INPUT_PULLUP. IO35–37 belong to the PSRAM on the N16R8.')}<//>
        <${Callout} tone="em" icon="BatteryMedium" title=${t('البطارية على ADC1', 'Battery on ADC1')}>${t('IO1 = ADC1_CH0. ‏ADC2 (‏IO11–20 على S3) يستخدمه Wi-Fi داخلياً فتفشل قراءته والراديو يعمل. المقسّم 100k/20k: ‏8.4V ← 1.40V.', 'IO1 = ADC1_CH0. ADC2 (IO11–20 on the S3) is used by the Wi-Fi driver, so it fails while the radio runs. Divider 100k/20k: 8.4 V → 1.40 V.')}<//>
      </div>
      <div className="mt-4"><${Code} title=${t('robot_config.h: خانات M3 معبأة من الـPCB', 'robot_config.h: the M3 pin TODOs, filled from the PCB')} code=${cfg} /></div>
    <//>`;
  }

  /* ================= C. XSHUT boot stepper ================= */
  const CODE = ['const int     XSHUT[3] = {10, 12, 14};        // L, F, R', 'const uint8_t ADDR[3]  = {0x30, 0x31, 0x32};', 'VL53L0X tof[3];', 'void tofBegin() {', '  Wire.begin(8, 9);                        // SDA=IO8, SCL=IO9', '  for (int i = 0; i < 3; i++) { pinMode(XSHUT[i], OUTPUT); digitalWrite(XSHUT[i], LOW); }', '  delay(10);                               // every ToF in hardware standby', '  for (int i = 0; i < 3; i++) {', '    digitalWrite(XSHUT[i], HIGH); delay(10); // only this one wakes, at 0x29', '    tof[i].init();', '    tof[i].setAddress(ADDR[i]);            // lives in RAM: redo every boot', '    tof[i].setTimeout(50);', '  }', '  for (int i = 0; i < 3; i++) tof[i].startContinuous(100); // 100 ms = 10 Hz', '}'];
  const NAMES = [['يسار', 'Left', 'XSHUT_L', 'IO10'], ['أمام', 'Front', 'XSHUT_F', 'IO12'], ['يمين', 'Right', 'XSHUT_R', 'IO14']];
  function mkSteps(bad) {
    if (bad) return [
      { xs: [0, 0, 0], ad: [null, null, null], ln: [4, 5, 6], ar: 'كل XSHUT على LOW: الحساسات مطفأة، والـMPU6500 وحده على 0x68.', en: 'All XSHUT LOW: sensors off, only the MPU6500 at 0x68.' },
      { xs: [1, 1, 1], ad: [0x29, 0x29, 0x29], ln: [8], col: true, ar: 'خطأ: رفعنا الثلاثة معاً. كلهم يردون على 0x29 في نفس اللحظة: تصادم على SDA وبيانات تالفة.', en: 'Mistake: all three raised together. All answer 0x29 at once: collision on SDA and garbage data.' },
      { xs: [1, 1, 1], ad: [0x30, 0x30, 0x30], ln: [10], col: true, ar: 'setAddress(0x30) وصل للثلاثة، فانتقلوا معاً إلى 0x30. التصادم باقٍ. لهذا كل حساس يحتاج XSHUT خاصاً.', en: 'setAddress(0x30) reached all three, so they all moved to 0x30. Still colliding. That is why each sensor needs its own XSHUT.' }
    ];
    const s = [{ xs: [0, 0, 0], ad: [null, null, null], ln: [4, 5, 6], ar: 'Wire.begin(8, 9) ثم كل XSHUT على LOW: الثلاثة في standby. مسح I²C يجد الـMPU6500 فقط على 0x68.', en: 'Wire.begin(8, 9), then every XSHUT LOW: all three in standby. An I²C scan finds only the MPU6500 at 0x68.' }];
    const xs = [0, 0, 0], ad = [null, null, null];
    for (let i = 0; i < 3; i++) {
      xs[i] = 1; ad[i] = 0x29;
      s.push({ xs: xs.slice(), ad: ad.slice(), ln: [8, 9], boot: i, ar: `XSHUT_${'LFR'[i]} (${NAMES[i][3]}) ← HIGH و delay(10): حساس ${NAMES[i][0]} وحده يستيقظ على العنوان الافتراضي 0x29.`, en: `XSHUT_${'LFR'[i]} (${NAMES[i][3]}) → HIGH and delay(10): the ${NAMES[i][1].toLowerCase()} sensor alone wakes at the default 0x29.` });
      ad[i] = 0x30 + i;
      s.push({ xs: xs.slice(), ad: ad.slice(), ln: [10, 11], ar: `tof[${i}].setAddress(${hex(0x30 + i)}): انتقل حساس ${NAMES[i][0]}، فأصبح 0x29 فارغاً للحساس التالي.`, en: `tof[${i}].setAddress(${hex(0x30 + i)}): the ${NAMES[i][1].toLowerCase()} sensor moved, so 0x29 is free for the next one.` });
    }
    s.push({ xs: [1, 1, 1], ad: [0x30, 0x31, 0x32], ln: [13], run: true, ar: 'startContinuous(100): الثلاثة يقيسون كل 100 ms (10 Hz) بدون أي تصادم. هذا اختبار M3.', en: 'startContinuous(100): all three range every 100 ms (10 Hz) with no collision. This is the M3 test.' });
    return s;
  }
  function Xshut() {
    const [bad, setBad] = useState(false);
    const [i, setI] = useState(0);
    const [auto, setAuto] = useState(false);
    const [tick, setTick] = useState(0);
    const steps = useMemo(() => mkSteps(bad), [bad]), st = steps[Math.min(i, steps.length - 1)];
    useInterval(() => setI((x) => { if (x >= steps.length - 1) { setAuto(false); return x; } return x + 1; }), auto ? 1500 : null);
    useInterval(() => setTick((x) => x + 1), st.run ? 100 : null);
    const scan = [0x68, ...st.ad.filter((a) => a !== null)];
    const counts = {}; scan.forEach((a) => (counts[a] = (counts[a] || 0) + 1));
    const dist = (k) => Math.round([43, 127, 41][k] + Math.sin(tick / 3 + k * 2) * 3 + (Math.random() - .5) * 2);
    const sx = [250, 390, 530];
    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="Binary" className="text-cyan-400" />${t('محاكي إقلاع حساسات ToF عبر XSHUT', 'ToF XSHUT boot-sequence simulator')}</h3>
        <div className="flex flex-wrap gap-2">
          <${Seg} value=${bad} onChange=${(b) => { setBad(b); setI(0); setAuto(false); }} opts=${[[false, t('التسلسل الصحيح', 'Correct sequence')], [true, t('بدون XSHUT منفصل', 'Without separate XSHUT')]]} />
        </div>
      </div>
      <div className="glass2 p-2 ltr scroll">
        <svg viewBox="0 0 680 250" width="100%" style=${{ display: 'block', minWidth: 520 }} role="img" aria-label="I2C bus">
          <rect x="16" y="40" width="130" height="170" rx="10" fill="#0E7490" stroke="#22D3EE" /><text x="81" y="70" textAnchor="middle" fill="#ECFEFF" fontWeight="700" fontSize="15">ESP32-S3</text><text x="81" y="88" textAnchor="middle" fill="#A5F3FC" fontSize="11" className="m">T7-S3</text>
          ${[['SDA', 'IO8', 130], ['SCL', 'IO9', 152]].map(([nm, io, y]) => html`<g key=${nm}><line x1="146" x2="660" y1=${y} y2=${y} stroke=${st.col ? '#F43F5E' : '#22D3EE'} strokeWidth="2.5" className=${st.run || st.col ? 'trace' + (st.run ? ' fast' : '') : ''} /><text x="140" y=${y - 4} textAnchor="end" fontSize="10.5" fill="#CFFAFE" className="m">${nm} ${io}</text></g>`)}
          <rect x="600" y="60" width="62" height="48" rx="7" fill="#1E293B" stroke="#10B981" /><text x="631" y="80" textAnchor="middle" fontSize="11" fill="#E2E8F0">MPU6500</text><text x="631" y="97" textAnchor="middle" fontSize="11" fill="#6EE7B7" className="m">0x68</text>
          <line x1="618" x2="618" y1="108" y2="130" stroke="#475569" /><line x1="644" x2="644" y1="108" y2="152" stroke="#475569" />
          ${[0, 1, 2].map((k) => { const on = st.xs[k], a = st.ad[k], clash = a !== null && counts[a] > 1, boot = st.boot === k;
      return html`<g key=${k}>
              <path d=${`M146 ${178 + k * 10} H${sx[k] - 40 + k * 0} V60 H${sx[k] - 48}`} fill="none" stroke=${on ? '#10B981' : '#475569'} strokeWidth="1.8" strokeDasharray=${on ? null : '4 3'} opacity=".9" />
              <text x="150" y=${174 + k * 10} fontSize="9.5" fill=${on ? '#6EE7B7' : '#64748B'} className="m">${NAMES[k][2]} ${on ? 'HIGH' : 'LOW'}</text>
              <rect x=${sx[k] - 48} y="30" width="96" height="66" rx="8" fill=${clash ? '#4C0519' : on ? '#082F49' : '#111827'} stroke=${clash ? '#F43F5E' : boot ? '#F59E0B' : on ? '#22D3EE' : '#334155'} strokeWidth=${clash || boot ? 2.4 : 1.4} className=${clash ? 'pulse' : ''} />
              <text x=${sx[k]} y="50" textAnchor="middle" fontSize="11.5" fill="#E2E8F0">VL53L0X ${'LFR'[k]}</text>
              <text x=${sx[k]} y="70" textAnchor="middle" fontSize="15" fontWeight="700" className="m" fill=${a === null ? '#475569' : clash ? '#FDA4AF' : a === 0x29 ? '#FCD34D' : '#6EE7B7'}>${a === null ? 'OFF' : hex(a)}</text>
              <text x=${sx[k]} y="88" textAnchor="middle" fontSize="10.5" className="m" fill=${st.run ? '#67E8F9' : '#64748B'}>${st.run ? dist(k) + ' mm' : a === null ? 'standby' : clash ? 'COLLISION' : 'ready'}</text>
              <line x1=${sx[k] - 12} x2=${sx[k] - 12} y1="96" y2="130" stroke="#475569" /><line x1=${sx[k] + 12} x2=${sx[k] + 12} y1="96" y2="152" stroke="#475569" /></g>`; })}
          <text x="340" y="236" textAnchor="middle" fontSize="11" fill="#94A3B8">${t('كل الحساسات على نفس SDA/SCL. الفرق الوحيد: خط XSHUT لكل حساس.', 'Every sensor shares SDA/SCL. The only difference: one XSHUT line each.')}</text>
        </svg>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mt-3 items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn" onClick=${() => { setAuto(false); setI(Math.max(0, i - 1)); }} disabled=${i === 0}><${Icon} n=${MM.lang === 'ar' ? 'ChevronRight' : 'ChevronLeft'} size=${16} />${t('السابق', 'Back')}</button>
            <button className="btn on" onClick=${() => { setAuto(false); setI(Math.min(steps.length - 1, i + 1)); }} disabled=${i >= steps.length - 1}>${t('خطوة الإقلاع التالية', 'Next boot step')}<${Icon} n=${MM.lang === 'ar' ? 'ChevronLeft' : 'ChevronRight'} size=${16} /></button>
            <button className="btn" onClick=${() => { if (i >= steps.length - 1) setI(0); setAuto(!auto); }}><${Icon} n=${auto ? 'Pause' : 'Play'} size=${16} />${t('تشغيل تلقائي', 'Auto-play')}</button>
            <button className="btn" onClick=${() => { setI(0); setAuto(false); }}><${Icon} n="RotateCcw" size=${16} /></button>
            <span className="mono text-sm text-slate-400">${i + 1}/${steps.length}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden ltr"><div className="h-full bg-cyan-400 transition-all" style=${{ width: ((i + 1) / steps.length * 100) + '%' }}></div></div>
          <div className=${'rounded-xl p-3.5 text-[15.5px] leading-relaxed fadein ' + (st.col ? 'text-rose-100' : 'text-slate-100')} key=${bad + '-' + i} style=${{ background: st.col ? '#F43F5E1a' : '#06B6D414', border: '1px solid ' + (st.col ? '#F43F5E66' : '#06B6D455') }}>${t(st.ar, st.en)}</div>
          <div className="glass2 p-3">
            <div className="text-sm text-slate-400 mb-1.5">${t('مسح I²C (‏0x00–0x7F)', 'I²C scan (0x00–0x7F)')}</div>
            <div className="grid gap-[3px] ltr" style=${{ gridTemplateColumns: 'repeat(16,minmax(0,1fr))' }}>${Array.from({ length: 128 }, (_, a) => { const c = counts[a]; return html`<div key=${a} title=${hex(a)} className="aspect-square rounded-[3px] grid place-items-center mono text-[8px]" style=${{ background: c > 1 ? '#F43F5E' : c ? (a === 0x68 ? '#10B981' : a === 0x29 ? '#F59E0B' : '#06B6D4') : '#1E293B', color: c ? '#0B0F19' : 'transparent' }}>${c ? a.toString(16) : ''}</div>`; })}</div>
          </div>
        </div>
        <div className="glass2 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-700/50 ltr"><span className="mono text-xs text-slate-400">tof.cpp · Pololu VL53L0X library</span><${CopyBtn} text=${CODE.join('\n')} /></div>
          <pre className="m-0 py-2 text-[12px] leading-[1.6] mono">${CODE.map((l, k) => html`<div key=${k} className="px-3 transition-colors" style=${{ background: st.ln.includes(k) ? (st.col ? '#F43F5E33' : '#06B6D433') : 'transparent', color: st.ln.includes(k) ? '#fff' : '#94A3B8', borderInlineStart: st.ln.includes(k) ? '3px solid ' + (st.col ? '#F43F5E' : '#22D3EE') : '3px solid transparent' }}>${l}</div>`)}</pre>
        </div>
      </div>
    <//>`;
  }

  /* ================= D. power + stall ================= */
  function Power() {
    const [voc, setVoc] = useState(8.0);
    const [stall, setStall] = useState(false), [caps, setCaps] = useState(true), [aged, setAged] = useState(false), [cut, setCut] = useState(true);
    const sim = useRef({ t: 0, onset: -1, step: 0, hist: [], resetUntil: -1, low: 0, off: false, ev: [] });
    const [, force] = useState(0);
    const box = useRef(null); const W = useWidth(box);
    const prevStall = useRef(false);
    useInterval(() => {
      const s = sim.current, dt = 0.03; s.t += dt;
      const Rint = aged ? 0.6 : 0.18;
      const motOn = stall && !s.off;
      const Im = motOn ? 2 * Math.min(1.5, 0.7 * voc / 6) : 0.24;
      if (stall && !prevStall.current) { s.onset = s.t; s.step = Im - 0.24; s.ev.unshift([s.t, 'am', `stall ON · I_motors ≈ ${Im.toFixed(2)} A`]); }
      if (!stall && prevStall.current) { s.off = false; s.low = 0; s.ev.unshift([s.t, 'em', 'stall released']); }
      prevStall.current = stall;
      const rebooting = s.t < s.resetUntil;
      const Ilog = rebooting ? 0.03 : (5 * 0.22) / (0.88 * Math.max(5, voc));
      let vb = voc - (Im + Ilog) * Rint;
      if (s.onset >= 0) { const amp = s.step * (caps ? 0.15 : 1.15), tau = caps ? .07 : .035; vb -= amp * Math.exp(-(s.t - s.onset) / tau); }
      vb += (Math.random() - .5) * (motOn ? (caps ? .03 : .28) : .02);
      const vbk = vb >= 6.5 ? 5.0 : Math.max(0, vb - 1.5), v5 = Math.max(0, vbk - 0.3), v33 = rebooting ? Math.min(3.3, Math.max(0, v5 - 0.3)) : Math.min(3.3, Math.max(0, v5 - 0.3)) + (Math.random() - .5) * (caps ? .01 : .04);
      if (!rebooting && v33 < 2.75) { s.resetUntil = s.t + 0.6; s.ev.unshift([s.t, 'ro', `BROWNOUT: 3V3 = ${v33.toFixed(2)} V → ESP32 reset, map lost`]); }
      if (cut && motOn) { if (vb < 6.6) s.low += dt; else s.low = 0; if (s.low > 0.15) { s.off = true; s.ev.unshift([s.t, 'cy', `firmware cut-off: VBAT ${vb.toFixed(2)} V < 6.6 V → motors stopped`]); } }
      s.hist.push([vb, v33, rebooting]); if (s.hist.length > 160) s.hist.shift();
      s.ev = s.ev.slice(0, 6);
      force((x) => x + 1);
    }, 30);
    const s = sim.current, last = s.hist[s.hist.length - 1] || [voc, 3.3, false], H = 200;
    const pl = (k, lo, hi, y0, h) => s.hist.map((p, i) => `${(i / 159) * W},${y0 + h - ((p[k] - lo) / (hi - lo)) * h}`).join(' ');
    const motOn = stall && !s.off, flow = (on, c, fast) => ({ stroke: on ? c : '#334155', className: on ? 'trace' + (fast ? ' fast' : '') : '' });
    const B = (x, y, w, h, c, a, b) => html`<g><rect x=${x} y=${y} width=${w} height=${h} rx="8" fill="#0F172A" stroke=${c} strokeWidth="1.5" /><text x=${x + w / 2} y=${y + h / 2 - 2} textAnchor="middle" fontSize="12" fill="#F1F5F9" fontWeight="700">${a}</text><text x=${x + w / 2} y=${y + h / 2 + 13} textAnchor="middle" fontSize="10" fill="#94A3B8" className="m">${b}</text></g>`;
    return html`<${Card} className="glow-cy">
      <h3 className="font-bold text-white text-lg mb-3 flex items-center gap-2"><${Icon} n="Zap" className="text-amber-400" />${t('معمارية الطاقة ومحاكي توقف المحركين', 'Power architecture and dual motor-stall simulator')}</h3>
      <div className="glass2 p-2 ltr scroll">
        <svg viewBox="0 0 700 230" width="100%" style=${{ display: 'block', minWidth: 560 }} role="img" aria-label="power tree">
          ${B(10, 85, 92, 56, '#F59E0B', '2S LiPo', last[0].toFixed(2) + ' V')}
          <line x1="102" y1="113" x2="150" y2="113" strokeWidth="3" ...${flow(true, '#F59E0B', motOn)} /><text x="126" y="105" textAnchor="middle" fontSize="10" fill="#FCD34D" className="m">SW1</text>
          <circle cx="156" cy="113" r="5" fill="#F59E0B" /><text x="156" y="135" textAnchor="middle" fontSize="10" fill="#FCD34D" className="m">VBAT</text>
          <path d="M156 113 V40 H230" fill="none" strokeWidth=${motOn ? 5 : 2.5} ...${flow(true, motOn ? '#F43F5E' : '#A78BFA', motOn)} />
          ${B(230, 14, 120, 52, motOn ? '#F43F5E' : '#A78BFA', 'DRV8833', caps ? 'C1 100µF + C2 100nF' : 'no caps!')}
          <path d="M350 40 H420" fill="none" strokeWidth=${motOn ? 5 : 2.5} ...${flow(true, motOn ? '#F43F5E' : '#A78BFA', motOn)} />
          ${B(420, 14, 110, 52, motOn ? '#F43F5E' : '#A78BFA', 'M1 + M2', motOn ? 'STALL' : 'N20 6 V')}
          <path d="M156 113 H230" fill="none" strokeWidth="2.5" ...${flow(!(s.t < s.resetUntil), '#F59E0B')} />
          ${B(230, 88, 120, 52, last[0] < 6.5 ? '#F43F5E' : '#F59E0B', 'TSR 1-2450', last[0] < 6.5 ? 'dropout <6.5 V' : '5.0 V · C3')}
          <path d="M350 113 H392" fill="none" strokeWidth="2.5" ...${flow(true, '#F59E0B')} /><text x="371" y="105" textAnchor="middle" fontSize="10" fill="#FCD34D" className="m">D1</text>
          ${B(392, 88, 120, 52, s.t < s.resetUntil ? '#F43F5E' : '#06B6D4', 'T7-S3', s.t < s.resetUntil ? 'RESETTING' : 'LDO → 3V3')}
          <path d="M512 113 H560" fill="none" strokeWidth="2.5" ...${flow(true, last[1] < 2.9 ? '#F43F5E' : '#22D3EE')} />
          ${B(560, 88, 130, 52, '#22D3EE', '3V3 ' + last[1].toFixed(2) + ' V', 'ToF · IMU · enc')}
          <path d="M156 113 V185 H230" fill="none" strokeWidth="1.6" ...${flow(true, '#10B981')} />
          ${B(230, 162, 120, 46, '#10B981', '100k / 20k', '→ IO1 ' + (last[0] / 6).toFixed(2) + ' V')}
          <line x1="10" x2="690" y1="224" y2="224" stroke="#64748B" strokeWidth="2" /><text x="690" y="219" textAnchor="end" fontSize="10" fill="#94A3B8">${t('أرضي مشترك واحد GND', 'one common GND')}</text>
        </svg>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] mt-3 items-start">
        <div ref=${box} className="glass2 p-2 ltr">
          <svg width="100%" height=${H} viewBox=${`0 0 ${W} ${H}`} style=${{ display: 'block' }} role="img" aria-label="scope">
            ${[0, 1].map((k) => html`<rect key=${k} x="0" y=${k * 100 + 2} width=${W} height="94" fill="#020617" rx="6" />`)}
            <line x1="0" x2=${W} y1=${2 + 94 - ((6.5 - 4) / 5) * 94} y2=${2 + 94 - ((6.5 - 4) / 5) * 94} stroke="#F59E0B" strokeDasharray="3 4" opacity=".6" /><text x=${W - 4} y=${2 + 94 - ((6.5 - 4) / 5) * 94 - 3} textAnchor="end" fontSize="10" fill="#FCD34D">6.5 V (TSR min)</text>
            <polyline points=${pl(0, 4, 9, 2, 94)} fill="none" stroke="#F59E0B" strokeWidth="1.8" />
            <line x1="0" x2=${W} y1=${102 + 94 - ((2.75 - 1.5) / 2) * 94} y2=${102 + 94 - ((2.75 - 1.5) / 2) * 94} stroke="#F43F5E" strokeDasharray="3 4" opacity=".7" /><text x=${W - 4} y=${102 + 94 - ((2.75 - 1.5) / 2) * 94 + 12} textAnchor="end" fontSize="10" fill="#FDA4AF">brownout ≈2.75 V</text>
            <polyline points=${pl(1, 1.5, 3.5, 102, 94)} fill="none" stroke="#22D3EE" strokeWidth="1.8" />
            <text x="6" y="16" fontSize="11" fill="#FCD34D" className="m">VBAT ${last[0].toFixed(2)} V</text><text x="6" y="116" fontSize="11" fill="#67E8F9" className="m">3V3 ${last[1].toFixed(2)} V</text>
          </svg>
        </div>
        <div className="space-y-2.5">
          <button className=${'btn w-full !min-h-[48px] text-base ' + (stall ? 'ro' : 'am')} onClick=${() => setStall(!stall)}><${Icon} n=${stall ? 'OctagonX' : 'Zap'} size=${18} />${stall ? t('حرّر المحركين', 'Release the motors') : t('محاكاة توقف المحركين', 'Simulate dual motor stall')}</button>
          <label className="block" htmlFor="voc"><div className="flex justify-between text-sm text-slate-300"><span>${t('شحن البطارية (بدون حمل)', 'Battery, no-load')}</span><span className="mono text-white">${voc.toFixed(1)} V</span></div><input id="voc" type="range" min="6.4" max="8.4" step="0.1" value=${voc} onChange=${(e) => setVoc(+e.target.value)} /></label>
          <div className="flex flex-wrap gap-2"><${Toggle} on=${caps} onChange=${setCaps} label="C1 + C2" color="#10B981" /><${Toggle} on=${aged} onChange=${setAged} label=${t('بطارية قديمة', 'Aged pack')} color="#F43F5E" /><${Toggle} on=${cut} onChange=${setCut} label=${t('قطع 6.6V', '6.6 V cut-off')} color="#06B6D4" /></div>
          <div className="term p-2 h-[118px] overflow-hidden">${s.ev.length ? s.ev.map((e, k) => html`<div key=${k} style=${{ color: { am: '#FCD34D', ro: '#FDA4AF', em: '#6EE7B7', cy: '#67E8F9' }[e[1]] }}>[${e[0].toFixed(2)}s] ${e[2]}</div>`) : html`<div className="text-slate-500">${t('اضغط الزر الأحمر. جرّب بعدها: 6.8V + بطارية قديمة + بدون مكثفات.', 'Press the stall button. Then try: 6.8 V + aged pack + no caps.')}</div>`}</div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3 mt-4">
        <${Callout} tone="em" icon="ShieldCheck" title=${t('لماذا ينجو تصميمنا', 'Why our design survives')}>${t('الـESP32 يأخذ 5V من الـTSR المستقل، الذي يبقى ثابتاً حتى 6.5V. البطارية تهبط تحت الحمل، لكن الـ3.3V لا تتحرك.', 'The ESP32 gets 5 V from the separate TSR, which holds down to 6.5 V. The pack sags under load, but 3.3 V does not move.')}<//>
        <${Callout} tone="am" icon="Waves" title=${t('دور المكثفات', 'What the capacitors do')}>${t('القفزة اللحظية عند التوقف تستمر عشرات الميلي ثانية: أسرع من قطع البرنامج (قراءة كل 100 ms). C1/C2 ملاصقة للدرايفر هي التي تمسك الجهد في تلك اللحظة.', 'The dip at stall onset lasts tens of milliseconds: faster than the firmware cut-off (sampled every 100 ms). C1/C2 right at the driver hold the voltage in that moment.')}<//>
        <${Callout} tone="ro" icon="TriangleAlert" title=${t('متى يحصل Reset', 'When a reset happens')}>${t('بطارية قرب 6.8V + مقاومة داخلية عالية + بدون مكثفات ⇒ VBAT تحت 6.5V ⇒ ينهار الـ5V ثم الـ3.3V ⇒ brownout وضياع الخريطة. لذلك: تحذير 7.0V وإيقاف 6.6V.', 'A pack near 6.8 V + high internal resistance + no caps ⇒ VBAT below 6.5 V ⇒ 5 V collapses, then 3.3 V ⇒ brownout and a lost map. Hence: warn at 7.0 V, stop at 6.6 V.')}<//>
      </div>
      <p className="text-[12.5px] text-slate-500 mt-2">${t('النموذج تقريبي: مقاومة داخلية 0.18Ω (جديدة) أو 0.6Ω (قديمة)، تيار توقف ≈ 0.7·V/6Ω لكل محرك. للتعليم، ليس قياساً.', 'Approximate model: internal resistance 0.18 Ω (new) or 0.6 Ω (aged), stall ≈ 0.7·V/6 Ω per motor. For teaching, not a measurement.')}</p>
    <//>`;
  }

  /* ================= E. bring-up checklist + serial ================= */
  const CHECK = [
    ['b1', 'order', ['طاقة فقط بدون ESP32: ‏5.0V على U9 VOUT، ‏~4.7V بعد D1، ‏~1.4V على VBAT_SENSE', 'Power only, NO ESP32: 5.0 V at U9 VOUT, ~4.7 V after D1, ~1.4 V on VBAT_SENSE']],
    ['b2', 'order', ['T7-S3 على USB: وميض LED الأخضر IO17، قراءة الزرين وجهد البطارية', 'T7-S3 on USB: blink green LED IO17, read both buttons and battery volts']],
    ['b3', 'order', ['MPU6500: مسح I²C يجد 0x68، WHO_AM_I = 0x70', 'MPU6500: I²C scan finds 0x68, WHO_AM_I = 0x70']],
    ['b4', 'order', ['VL53L0X واحداً واحداً: 0x30، 0x31، 0x32', 'VL53L0X one at a time: 0x30, 0x31, 0x32']],
    ['b5', 'order', ['المحركات والعجلات مرفوعة عن الأرض', 'Motors with the wheels off the ground']],
    ['b6', 'order', ['الإنكودر: العدّ يزيد عند المشي للأمام', 'Encoders: counts go UP when driving forward']],
    ['b7', 'order', ['كل شيء معاً بأقصى سرعة: بدون reset وبدون أخطاء I²C', 'Everything at once, full speed: no resets, no I²C errors']],
    ['m1', 'm3', ['المحركات: Forward', 'Motors: forward']], ['m2', 'm3', ['المحركات: Reverse', 'Motors: reverse']], ['m3', 'm3', ['المحركات: Brake (IN1 = IN2 = 1)', 'Motors: brake (IN1 = IN2 = 1)']], ['m4', 'm3', ['المحركات: PWM sweep 0 → 70%', 'Motors: PWM sweep 0 → 70%']],
    ['t1', 'm3', ['مصفوفة ToF الثلاثة بـ10 Hz', 'ToF array, all three at 10 Hz']], ['u1', 'm3', ['الأزرار START و RESET', 'Buttons START and RESET']], ['u2', 'm3', ['LED IO17', 'LED IO17']],
    ['u3', 'm3', ['Buzzer: غير موجود في المخطط', 'Buzzer: not in our schematic']], ['r1', 'm3', ['بناء بالراديو مطفأ: MM_RADIOS_ENABLED 0', 'Radios-off build: MM_RADIOS_ENABLED 0']], ['c1', 'm3', ['سجل الاختبار المشترك على Serial', 'Combined test log on Serial']]
  ];
  function Checklist() {
    const [done, setDone] = useLocal('check', {});
    const n = CHECK.filter((c) => done[c[0]]).length;
    const grp = (g, title, ic) => html`<div><div className="text-sm font-bold text-slate-300 mb-1.5 flex items-center gap-2"><${Icon} n=${ic} size=${15} />${title}</div>
      <div className="space-y-1">${CHECK.filter((c) => c[1] === g).map((c, k) => html`<label key=${c[0]} className="flex items-start gap-2.5 p-2 rounded-lg cursor-pointer hover:bg-slate-800/50" style=${{ background: done[c[0]] ? '#10B9811a' : 'transparent' }}>
        <input type="checkbox" className="w-5 h-5 mt-0.5 accent-emerald-500 shrink-0" checked=${!!done[c[0]]} onChange=${(e) => setDone({ ...done, [c[0]]: e.target.checked })} />
        <span className=${'text-[14.5px] ' + (done[c[0]] ? 'text-emerald-200 line-through decoration-emerald-500/50' : 'text-slate-200')}>${g === 'order' ? html`<b className="mono text-cyan-300">${k + 1} </b>` : null}${tp(c[2])} ${c[0] === 'u3' ? html`<${EM}>${t('أضيفوه أو برّروا', 'add or justify')}<//>` : null}</span></label>`)}</div></div>`;
    return html`<${Card}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="ListChecks" className="text-emerald-400" />${t('قائمة التشغيل والاختبارات', 'Bring-up checklist')}</h3><span className="mono text-emerald-300">${n}/${CHECK.length}</span></div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden mb-3 ltr"><div className="h-full bg-emerald-500 transition-all" style=${{ width: (n / CHECK.length * 100) + '%' }}></div></div>
      <div className="grid gap-4 md:grid-cols-2">${grp('order', t('ترتيب الـbring-up (من المخطط)', 'Bring-up order (from the schematic)'), 'Footprints')}${grp('m3', t('اختبارات M3 المطلوبة', 'Required M3 tests'), 'ClipboardCheck')}</div>
    <//>`;
  }

  function Serial() {
    const [run, setRun] = useState(true);
    const [mode, setMode] = useState('idle');
    const [seq, setSeq] = useState(false);
    const [vb, setVb] = useState(7.9);
    const [hand, setHand] = useState(0);
    const [btn, setBtn] = useState({ s: 1, r: 1 });
    const st = useRef({ t: 0, el: 0, eL: 0, eR: 0, sw: 0, lines: [] });
    const [, force] = useState(0);
    const boot = ['ESP-ROM:esp32s3-20210327', 'mm_begin("T26") · radios OFF (MM_RADIOS_ENABLED 0)', 'I2C scan: 0x30 0x31 0x32 0x68', 'MPU6500 WHO_AM_I=0x70 OK · INT on IO38', 'VL53L0X L@0x30 F@0x31 R@0x32 · continuous 100 ms (10 Hz)', 'DRV8833: IN1..IN4 LOW, EEP(IO15)=HIGH, nFAULT(IO16)=1', '--- combined test, 10 lines/s ---'];
    useEffect(() => { st.current.lines = boot.map((l) => ['b', l]); force((x) => x + 1); }, []);
    useInterval(() => {
      const s = st.current; s.t += .1; s.el += .1;
      let m = mode;
      if (seq) { const ph = Math.floor(s.el / 2) % 5; m = ['forward', 'reverse', 'brake', 'sweep', 'idle'][ph]; if (s.el > 10) { setSeq(false); setMode('idle'); } }
      if (m === 'sweep') s.sw = (s.sw + 18) % 180; else s.sw = 0;
      const pwm = { idle: 0, forward: 180, reverse: -180, brake: 0, sweep: s.sw }[m];
      const lowStop = vb < 6.6, cmd = lowStop ? 0 : pwm;
      s.eL += Math.round(cmd * .55 + (Math.random() - .5) * 2); s.eR += Math.round(cmd * .54 + (Math.random() - .5) * 2);
      const v = vb - Math.abs(cmd) / 180 * .25 + (Math.random() - .5) * .02;
      const d = (b) => String(Math.max(0, Math.round(b + (Math.random() - .5) * 4))).padStart(3, '0');
      const ln = `[${s.t.toFixed(1).padStart(6)} s] VBAT=${v.toFixed(2)}V | ToF L=${d(hand === 1 ? 24 : 43)} F=${d(hand === 2 ? 22 : 128)} R=${d(hand === 3 ? 25 : 41)} mm | BTN S=${btn.s} R=${btn.r} | MOT L=${(cmd >= 0 ? '+' : '') + cmd} R=${(cmd >= 0 ? '+' : '') + cmd} ${m === 'brake' ? 'BRAKE' : m.toUpperCase()} | ENC L=${s.eL} R=${s.eR}`;
      s.lines.push(['n', ln]);
      if (v < 7.0 && !lowStop && Math.round(s.t * 10) % 10 === 0) s.lines.push(['w', `[WARN] battery ${v.toFixed(2)} V < 7.0 V`]);
      if (lowStop && Math.round(s.t * 10) % 10 === 0) s.lines.push(['e', `[STOP] battery ${v.toFixed(2)} V < 6.6 V → motors disabled`]);
      if (hand && Math.round(s.t * 10) % 10 === 0) s.lines.push(['w', `[WARN] ToF ${'LFR'[hand - 1]} < 30 mm: below reliable range`]);
      if (s.lines.length > 220) s.lines.splice(0, s.lines.length - 220);
      force((x) => x + 1);
    }, run ? 100 : null);
    const lines = st.current.lines;
    const press = (k, v) => setBtn((b) => ({ ...b, [k]: v }));
    return html`<${Card} className="glow-cy">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-white text-lg flex items-center gap-2"><${Icon} n="Terminal" className="text-emerald-400" />${t('Serial Monitor: الاختبار المشترك', 'Serial monitor: combined test')}</h3>
        <div className="flex flex-wrap gap-2"><button className="btn" onClick=${() => setRun(!run)}><${Icon} n=${run ? 'Pause' : 'Play'} size=${16} />${run ? t('إيقاف', 'Pause') : t('تشغيل', 'Resume')}</button>
          <button className="btn" onClick=${() => { st.current.lines = []; force((x) => x + 1); }}><${Icon} n="Eraser" size=${16} />${t('مسح', 'Clear')}</button><${CopyBtn} text=${lines.map((l) => l[1]).join('\n')} /></div>
      </div>
      <div className="term p-3 h-[300px] overflow-y-auto" ref=${(el) => { if (el && run) el.scrollTop = el.scrollHeight; }} role="log">${lines.slice(-120).map((l, k) => html`<div key=${k} className="whitespace-pre" style=${{ color: l[0] === 'b' ? '#67E8F9' : l[0] === 'w' ? '#FCD34D' : l[0] === 'e' ? '#FDA4AF' : '#86EFAC' }}>${l[1]}</div>`)}</div>
      <div className="grid gap-3 md:grid-cols-3 mt-3">
        <div className="glass2 p-3"><div className="text-sm text-slate-400 mb-2">${t('اختبار المحركات', 'Motor test')}</div>
          <div className="flex flex-wrap gap-1.5">${[['forward', 'Forward'], ['reverse', 'Reverse'], ['brake', 'Brake'], ['sweep', 'PWM sweep'], ['idle', 'Idle']].map((m) => html`<button key=${m[0]} className=${'btn !min-h-[34px] !px-2.5 text-xs ' + (mode === m[0] && !seq ? 'on' : '')} onClick=${() => { setSeq(false); setMode(m[0]); }}>${m[1]}</button>`)}</div>
          <button className=${'btn w-full mt-2 ' + (seq ? 'em' : '')} onClick=${() => { st.current.el = 0; setSeq(true); }}><${Icon} n="ListVideo" size=${16} />${t('تسلسل كامل 10 ثوانٍ', 'Full 10 s sequence')}</button></div>
        <div className="glass2 p-3"><div className="text-sm text-slate-400 mb-2">${t('الأزرار والحساسات', 'Buttons and sensors')}</div>
          <div className="flex gap-2 mb-2">${[['s', 'START IO40'], ['r', 'RESET IO39']].map(([k, l]) => html`<button key=${k} className=${'btn flex-1 !px-2 text-xs ' + (btn[k] === 0 ? 'em' : '')} onPointerDown=${() => press(k, 0)} onPointerUp=${() => press(k, 1)} onPointerLeave=${() => press(k, 1)}>${l}</button>`)}</div>
          <div className="text-[12px] text-slate-400 mb-1">${t('ضع يدك قرب حساس:', 'Put a hand near a sensor:')}</div>
          <div className="flex gap-1.5">${[[0, t('لا', 'none')], [1, 'L'], [2, 'F'], [3, 'R']].map((h) => html`<button key=${h[0]} className=${'btn flex-1 !min-h-[34px] !px-2 text-xs ' + (hand === h[0] ? 'on' : '')} onClick=${() => setHand(h[0])}>${h[1]}</button>`)}</div></div>
        <div className="glass2 p-3"><label htmlFor="vbs"><div className="flex justify-between text-sm text-slate-400"><span>${t('جهد البطارية', 'Battery voltage')}</span><span className="mono" style=${{ color: vb < 6.6 ? '#F43F5E' : vb < 7 ? '#F59E0B' : '#E2E8F0' }}>${vb.toFixed(2)} V</span></div><input id="vbs" type="range" min="6.3" max="8.4" step="0.05" value=${vb} onChange=${(e) => setVb(+e.target.value)} /></label>
          <div className="text-[12.5px] text-slate-400">${t('تحذير تحت 7.0V، إيقاف المحركات تحت 6.6V (من ملاحظات المخطط).', 'Warn below 7.0 V, stop motors below 6.6 V (from the schematic notes).')}</div></div>
      </div>
    <//>`;
  }

  const TABS = [['A', 'CircuitBoard', ['المخطط والـPCB', 'Schematic & PCB']], ['B', 'Cpu', ['خريطة الأرجل', 'Pinout']], ['C', 'Binary', ['XSHUT', 'XSHUT']], ['D', 'Zap', ['الطاقة والتوقف', 'Power & stall']], ['E', 'ListChecks', ['التشغيل والـSerial', 'Bring-up & serial']]];
  function M3() {
    const [tab, setTab] = useLocal('m3tab', 'A');
    return html`<div className="space-y-5 fadein">
      <${H2} icon="Cpu" color="#F59E0B" title=${t('M3: الإلكترونيات، الـPCB والتشغيل', 'M3: electronics, PCB and bring-up')} sub=${t('M3 فيها مناقشة فردية كاملة. كل رقم هنا من micromouse.kicad_sch (rev 4) وmicromouse.kicad_pcb.', 'M3 has full individual questioning. Every number here comes from micromouse.kicad_sch (rev 4) and micromouse.kicad_pcb.')} />
      <div className="glass p-1.5 flex gap-1 navscroll sticky top-[64px] z-20">${TABS.map((x) => html`<button key=${x[0]} onClick=${() => setTab(x[0])} className=${'btn !min-h-[40px] shrink-0 ' + (tab === x[0] ? 'on' : '')} style=${tab === x[0] ? null : { background: 'transparent', borderColor: 'transparent' }}><span className="mono text-xs opacity-70">${x[0]}</span><${Icon} n=${x[1]} size=${16} />${tp(x[2])}</button>`)}</div>
      ${tab === 'A' ? html`<${Explorer} />` : tab === 'B' ? html`<${Pinout} />` : tab === 'C' ? html`<${Xshut} />` : tab === 'D' ? html`<${Power} />` : html`<div className="space-y-5"><${Serial} /><${Checklist} /></div>`}
    </div>`;
  }
  Object.assign(MM, { M3 });
})();
