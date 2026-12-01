/* 숫자 찾기 (옛 '차례차례 콕콕') — 숫자를 차례대로 콕콕 누르기
   - 숫자 기차(수집, 보충 기획 3-2, 2026-11-29): 한 판을 끝낼 때마다 기차에 칸이 정해진 순서대로 하나씩 붙어요(무작위 아님, 12칸).
     몇 번 잘못 눌렀든 한 판을 끝까지 하면 1칸(벌 없음). 12칸이 다 이어지면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '기차 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요 (바깥으로 보내지 않아요). 점수·순위 없음.
   - 첫 판 손짓 도우미(2026-11-29): 이 놀이를 처음 하는 아이에게만, 두 번 다른 숫자를 누르거나 한참 가만있으면 손 그림이 다음에 누를 숫자를 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  /* [1] 단계 데이터 — 원래 놀이의 GAME_DATA 그대로 (단계 이름·짧은 이름은 언어 파일, 가나다 글자 목록도 언어 파일) */
  const STAGES = [
    { id: "n10", name: T("g.number.n10"), short: T("g.number.n10.short"), type: "range", from: 1, to: 10, step: 1, vary: false },
    { id: "n15", name: T("g.number.n15"), short: T("g.number.n15.short"), type: "range", from: 1, to: 15, step: 1, vary: false },
    { id: "n20", name: T("g.number.n20"), short: T("g.number.n20.short"), type: "range", from: 1, to: 20, step: 1, vary: false },
    { id: "n25", name: T("g.number.n25"), short: T("g.number.n25.short"), type: "range", from: 1, to: 25, step: 1, vary: true },
    { id: "skip2", name: T("g.number.skip2"), short: T("g.number.skip2.short"), type: "range", from: 2, to: 20, step: 2, vary: true },
    { id: "tens", name: T("g.number.tens"), short: T("g.number.tens.short"), type: "range", from: 10, to: 100, step: 10, vary: true },
    { id: "down10", name: T("g.number.down10"), short: T("g.number.down10.short"), type: "range", from: 10, to: 1, step: -1, vary: true },
    { id: "gana", name: T("g.number.gana"), short: T("g.number.gana.short"), type: "list", items: T("g.number.gana.items"), vary: true },
    { id: "mix", name: T("g.number.mix"), short: T("g.number.mix.short"), type: "list", items: T("g.number.mix.items"), vary: true },
  ];
  const LAYOUT = { minButtonPx: 64, maxButtonPx: 96, gapPx: 8, scaleRange: [0.88, 1.15], tiltDeg: 12,
    tints: ["seeing", "attention", "memory", "thinking", "hands", "body", "words"] };   // 동그라미 바탕 = 영역 연한 색
  const HINT_BUTTON_MS = 2500;
  /* 숫자 기차 12칸 (정해진 순서): 칸 모양 4가지 × 색 3가지 + 칸 번호. 색만으로 구별하지 않게 모양과 번호가 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불 조각·별·양말…)과 겹치지 않게 '이어지는 기차 칸'이에요. 기관차에는 얼굴이 없어요(새 캐릭터 아님) */
  const K = Art.COLORS || {}, INK = Art.INK || "#4A3F37", WHITE = K.white || "#FFFCF5";
  const CAR_MAX = 12;
  const WHEELS = `<circle cx="18" cy="48" r="5" fill="${INK}"/><circle cx="42" cy="48" r="5" fill="${INK}"/>`;
  const CAR_SHAPES = [
    (c) => `<rect x="6" y="16" width="48" height="28" rx="3" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M14 20 V40 M46 20 V40" stroke="${INK}" stroke-width="1.6" opacity=".5"/>`,
    (c) => `<circle cx="20" cy="26" r="7" fill="${K.sand || "#D6B88E"}" stroke="${INK}" stroke-width="1.6"/><circle cx="34" cy="24" r="8" fill="${K.sand || "#D6B88E"}" stroke="${INK}" stroke-width="1.6"/><path d="M6 26 H54 L50 44 H10Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    (c) => `<rect x="6" y="14" width="48" height="30" rx="10" fill="${c}" stroke="${INK}" stroke-width="2"/><rect x="11" y="19" width="9" height="8" rx="2" fill="${WHITE}" stroke="${INK}" stroke-width="1.4"/><rect x="40" y="19" width="9" height="8" rx="2" fill="${WHITE}" stroke="${INK}" stroke-width="1.4"/>`,
    (c) => `<rect x="24" y="13" width="12" height="9" rx="3" fill="${c}" stroke="${INK}" stroke-width="2"/><rect x="6" y="20" width="48" height="24" rx="12" fill="${c}" stroke="${INK}" stroke-width="2"/>`];
  const CAR_COLORS = [K.sky || "#8DA9BF", K.apricot || "#D98B65", K.leaf || "#7F9650"];
  const carBody = (i) => CAR_SHAPES[i % 4](CAR_COLORS[Math.floor(i / 4) % 3]) + WHEELS +
    `<text x="30" y="${i % 4 === 1 ? 40 : 37}" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="${INK}">${i + 1}</text>`;
  const carSvg = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true">${carBody(i)}</svg>`;
  const ENGINE = `<rect x="6" y="22" width="34" height="22" rx="4" fill="${K.red || "#C65D48"}" stroke="${INK}" stroke-width="2"/><rect x="30" y="8" width="22" height="36" rx="3" fill="${K.red || "#C65D48"}" stroke="${INK}" stroke-width="2"/>` +
    `<rect x="35" y="13" width="12" height="10" rx="2" fill="${WHITE}" stroke="${INK}" stroke-width="1.4"/><rect x="10" y="10" width="9" height="12" rx="2" fill="${INK}"/>` + WHEELS;
  /* 완성 카드 그림: 기관차 + 칸 12개를 두 줄(6칸씩)로, 선로 위에 차례대로 */
  function trainSvg() {
    let b = "";
    for (const row of [0, 1]) {
      const y = 6 + row * 84;
      b += `<path d="M2 ${y + 54} H398" stroke="${INK}" stroke-width="2.4"/>`;
      if (row === 0) b += `<g transform="translate(0 ${y})">${ENGINE}</g>`;
      for (let k = 0; k < 6; k++) b += `<g class="nt-car" transform="translate(${58 + k * 56} ${y})">${carBody(row * 6 + k)}</g>`;
    }
    return `<svg viewBox="0 0 400 176" aria-hidden="true">${b}</svg>`;
  }
  const TRAIN_ICON = '<svg viewBox="0 0 60 60" aria-hidden="true"><rect class="nt-o" x="6" y="16" width="48" height="28" rx="3"/><circle class="nt-w" cx="18" cy="48" r="5"/><circle class="nt-w" cx="42" cy="48" r="5"/></svg>';

  function buildSeq(st) {
    if (st.type === "list") return st.items.map(String);
    const out = [], step = st.step || 1;
    if (step > 0) for (let v = st.from; v <= st.to; v += step) out.push(String(v));
    else for (let v = st.from; v >= st.to; v += step) out.push(String(v));
    return out;
  }
  /* 흩어 놓되 겹치지 않게 (원래 놀이의 배치 규칙) */
  function tryRandom(sizes, w, h2, gap) {
    const order = sizes.map((d, i) => i).sort((a, b) => sizes[b] - sizes[a]);
    const pos = new Array(sizes.length), placed = [];
    for (const i of order) {
      const r = sizes[i] / 2;
      if (2 * r > w || 2 * r > h2) return null;
      let ok = false;
      for (let t = 0; t < 700; t++) {
        const x = U.rand(r, w - r), y = U.rand(r, h2 - r);
        if (!placed.some((p) => { const dx = p.x - x, dy = p.y - y, m = p.r + r + gap; return dx * dx + dy * dy < m * m; })) {
          placed.push({ x, y, r }); pos[i] = { x, y }; ok = true; break;
        }
      }
      if (!ok) return null;
    }
    return pos;
  }
  function gridFallback(n, w, h2, gap, d0) {
    let best = { c: 1, cell: 0 };
    for (let c = 1; c <= n; c++) { const cell = Math.min(w / c, h2 / Math.ceil(n / c)); if (cell > best.cell) best = { c, cell }; }
    const cols = best.c, rows = Math.ceil(n / cols), cw = w / cols, ch = h2 / rows;
    const cells = U.shuffle([...Array(cols * rows).keys()]).slice(0, n);
    const d = Math.max(10, Math.min(d0, Math.min(cw, ch) - gap));
    const pos = cells.map((cell) => {
      const sx = (cw - d - gap) / 2, sy = (ch - d - gap) / 2;
      return { x: (cell % cols) * cw + cw / 2 + U.rand(-sx, sx), y: Math.floor(cell / cols) * ch + ch / 2 + U.rand(-sy, sy) };
    });
    return { pos, sizes: cells.map(() => d) };
  }
  function computeLayout(scales, w, h2) {
    const n = scales.length, gap = LAYOUT.gapPx;
    const rEff = Math.sqrt((w * h2 * 0.34) / (n * Math.PI));
    const base = Math.min(LAYOUT.maxButtonPx, Math.max(LAYOUT.minButtonPx, 2 * rEff - gap));
    for (let k = 0; k < 10; k++) {
      const sizes = scales.map((s) => Math.min(LAYOUT.maxButtonPx, Math.max(LAYOUT.minButtonPx, base * s * (1 - 0.06 * k))));
      for (let t = 0; t < 4; t++) { const pos = tryRandom(sizes, w, h2, gap); if (pos) return { pos, sizes }; }
    }
    return gridFallback(n, w, h2, gap, LAYOUT.minButtonPx);
  }

  JN.registerGame({
    id: "숫자찾기", stages: STAGES, trackTotal: true,
    /* 걸음마다 조금씩 어렵게 (2026-12-01): 1씩 세는 단계는 숫자가 한 걸음에 하나씩 늘고(1~10 → 5걸음째 1~14, 다음 단계 바로 앞까지),
       2씩 세기는 2개까지 늘어요. 반듯한 단계도 뒤쪽 걸음부터 숫자가 살짝 기울고, 기울기는 걸음마다 조금씩 커져요 */
    tune: (st, f) => {
      const k = Math.round(Math.max(0, Math.min(1, f || 0)) * 4), o = Object.assign(st, { tilt: LAYOUT.tiltDeg + Math.round(8 * (f || 0)) });
      if (st.type === "range" && Math.abs(st.step) === 1 && Math.abs(st.to - st.from) < 24) {
        if (st.step > 0) o.to = st.to + k; else o.from = st.from + k;
        o.extra = k;
      } else if (st.type === "range" && st.step === 2) { o.extra = Math.round(k / 2); o.to = st.to + 2 * o.extra; }
      if (!st.vary && k >= 2) o.vary = true;
      return o;
    },
    hintHelp: { always: T("g.number.hh.always"), button: T("g.number.hh.button"), none: T("g.number.hh.none") },
    extraSettings: [
      { key: "showTrail", type: "bool", label: T("g.number.x.trail"), sub: T("g.number.x.trail.sub"), def: false },
      { key: "autoHint", type: "bool", label: T("g.number.x.auto"), sub: T("g.number.x.auto.sub"), def: false },
      { key: "hintDelay", type: "select", label: T("g.number.x.delay"), def: 10, options: [5, 10, 15, 20, 30].map((n) => [n, T("common.sec", { n })]) },
      { key: "vary", type: "select", label: T("g.number.x.vary"), def: "auto", options: [["auto", T("g.number.x.vary.auto")], ["on", T("g.number.x.vary.on")], ["off", T("g.number.x.vary.off")]] },
    ],
    parentNote: T("g.number.parentNote"),
    /* 보호자 설정의 '기차 비우기': 지우는 것은 이 아이의 기차 칸 수(mem.cars)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "cars", max: CAR_MAX, label: T("g.number.reset.label"), sub: T("g.number.reset.sub"), button: T("g.number.reset.btn"), confirm: T("g.number.reset.confirm"), done: T("g.number.reset.done"), nowKey: "g.number.reset.now" },
    chart: { key: "time", label: T("common.time"), unit: T("common.unit.sec") },
    describe: (e) => U.fmtTime(e.time) + T("g.number.describe", { m: e.mistakes || 0 }) + (e.hints ? T("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => T("g.number.intro", { name: st.name }),
    mount(ctx) {
      const st = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board;
      board.classList.add("nf-board");
      const seq = buildSeq(st);
      const vary = set.vary === "on" || (set.vary === "auto" && st.vary);
      const tints = U.shuffle(LAYOUT.tints.slice());
      let idx = 0, mistakes = 0, hints = 0, autoHints = 0, active = false, hintT = 0, peekT = 0;
      const items = seq.map((label, i) => {
        const el = h("button", { type: "button", class: "num", "data-order": String(i), "aria-label": label, text: label,
          style: "--paper-bg: var(--area-" + tints[i % tints.length] + "-tint)" });
        el.style.setProperty("--rot", (vary ? U.rand(-(st.tilt || LAYOUT.tiltDeg), st.tilt || LAYOUT.tiltDeg) : 0).toFixed(1) + "deg");
        el.addEventListener("pointerdown", (e) => { e.preventDefault(); press(el); });
        board.appendChild(el);
        return { el, label, scale: vary ? U.rand(LAYOUT.scaleRange[0], LAYOUT.scaleRange[1]) : 1 };
      });
      const nb = h("span", { class: "nextbox", "aria-live": "polite" }, h("span", { class: "trail" }), h("span", { class: "w", text: T("g.number.next") }), h("b"));
      ctx.bottom.appendChild(nb);
      nb.style.visibility = mode === "always" ? "visible" : "hidden";
      /* 숫자 기차 (상태 칸): 기차 칸 그림 + n/12 */
      const mem = ctx.mem;
      const carsNow = () => Math.max(0, Math.min(CAR_MAX, mem.cars | 0));
      const trTxt = h("span", { class: "nt-n" }), trIcon = h("i", { class: "nt-i", "aria-hidden": "true", svg: TRAIN_ICON });
      const train = h("span", { class: "nt-train" }, trIcon, trTxt);
      const paintTrain = () => { trTxt.textContent = carsNow() + "/" + CAR_MAX; train.setAttribute("aria-label", T("g.number.train", { n: carsNow(), max: CAR_MAX })); };
      paintTrain(); ctx.status(train);
      let carGot = 0, completed = false, doneCard = null;
      /* 첫 판 손짓 도우미: 다음에 누를 숫자를 가리켜요 */
      const nudge = U.nudge(ctx, () => (active && items[idx] ? items[idx].el : null));

      function layout() {
        const pad = 6, w = board.clientWidth - pad * 2, h2 = board.clientHeight - pad * 2;
        if (w < 40 || h2 < 40) return;
        const { pos, sizes } = computeLayout(items.map((it) => it.scale), w, h2);
        items.forEach((it, i) => {
          const d = sizes[i], s = it.el.style;
          s.width = s.height = d + "px"; s.left = (pad + pos[i].x - d / 2) + "px"; s.top = (pad + pos[i].y - d / 2) + "px";
          s.fontSize = Math.round(d * (it.label.length >= 3 ? 0.32 : 0.42)) + "px";
        });
      }
      function updateNext() {
        nb.querySelector("b").textContent = seq[idx] || "";
        const trail = mode === "always" && set.showTrail ? seq.slice(0, idx) : [];
        const shown = trail.length > 4 ? ["…"].concat(trail.slice(-4)) : trail;
        nb.querySelector(".trail").textContent = shown.length ? shown.join(" → ") + " →" : "";
        nb.querySelector(".w").hidden = shown.length > 0;
      }
      function clearHint() { clearTimeout(hintT); items.forEach((it) => it.el.classList.remove("hint")); }
      function scheduleHint() {
        clearHint();
        if (!set.autoHint || !active || mode === "none") return;
        hintT = ctx.later(() => { const it = items[idx]; if (active && it) { it.el.classList.add("hint"); autoHints++; } }, Math.max(1, Number(set.hintDelay) || 10) * 1000 / JN.TIME_SCALE);
      }
      function press(el) {
        if (!active || el.classList.contains("done")) return;
        if (Number(el.dataset.order) === idx) {
          el.classList.remove("hint"); el.classList.add("done"); el.setAttribute("aria-disabled", "true"); el.tabIndex = -1;
          idx++; nudge.ok();
          if (idx >= seq.length) return finish();
          ctx.sound("ok");
          if (mode === "button") { clearTimeout(peekT); nb.style.visibility = "hidden"; }
          updateNext(); scheduleHint();
        } else {
          mistakes++;                    // 화면에는 표시하지 않고 기록에만
          nudge.wrong();
          el.classList.remove("gentle"); void el.offsetWidth; el.classList.add("gentle");
          ctx.sound("miss");
        }
      }
      function addCar() {   // 기차에 칸 하나 (12칸이 다 이어졌으면 그대로)
        const n = carsNow();
        if (n >= CAR_MAX) return false;
        mem.cars = n + 1; ctx.saveMem(); carGot++; if (n + 1 >= CAR_MAX) completed = true;
        paintTrain(); trIcon.innerHTML = carSvg(n); trIcon.classList.add("pop");
        ctx.later(() => { trIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function finish() {
        active = false; clearHint(); clearTimeout(peekT); nudge.stop();
        const time = ctx.timer.stop();
        const grew = addCar(), n = carsNow();
        const extra = T(completed ? "g.number.line.full" : grew ? "g.number.line.car" : "g.number.line.again", { n, max: CAR_MAX });
        const line = (hints ? T("g.number.line.hints", { n: hints }) + " · " : "") + extra;
        const fin = () => ctx.finish({ cleared: true, time, mistakes, hints, metrics: { autoHints }, title: U.pick(T("g.number.titles")),
          line, bestKey: st.id + (st.extra ? "+" + st.extra : ""), bestValue: U.r1(time) });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 숫자 기차 완성 카드: 기관차 + 12칸이 이어진 기차 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "ntDoneOk" }, T("g.number.done.ok"));
        doneCard = h("div", { class: "dw-done nt-done", id: "ntDone", role: "group", "aria-label": T("g.number.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.number.done.title") }), h("div", { class: "nt-donetrain", "aria-hidden": "true", svg: trainSvg() }), h("p", { text: T("g.number.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(T("g.number.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (!active) return;
        const it = items[idx]; if (!it) return;
        hints++;
        it.el.classList.add("hint");
        nb.style.visibility = "visible";
        clearTimeout(peekT);
        const at = idx;
        peekT = ctx.later(() => { if (mode === "button") nb.style.visibility = "hidden"; if (items[at]) items[at].el.classList.remove("hint"); }, HINT_BUTTON_MS);
      });
      layout(); updateNext();
      return {
        start() { active = true; ctx.timer.start(); ctx.say(T("g.number.say", { name: st.name })); scheduleHint(); nudge.arm(); },
        resize: layout,
        destroy() { active = false; clearHint(); nudge.stop(); },
        test: { next: () => seq[idx], seq: () => seq.slice(), idx: () => idx,
          state: () => ({ idx, total: seq.length, active, mistakes, cars: carsNow(), carGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }) },
      };
    },
  });
})();
