/* 반쪽 그림 (옛 '반쪽 그림 완성') — 접는 선 건너편에 나머지 반쪽 그리기
   - 하늘의 연(수집, 보충 기획 3-2, 2026-11-29): 한 판을 끝낼 때마다 연이 정해진 순서대로 하나씩 하늘에 올라가요(12개, 벌 없음).
   - 첫 판 손짓 도우미(2026-11-29): 이 놀이를 처음 하는 아이에게만, 점 아닌 곳을 두 번 누르거나 빈 채로 '다 그렸어요'를 두 번 누르거나
     한참 가만있으면 손 그림이 아직 안 그린 정답 선의 점 하나를 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, TX = JN.t;   // TX: 화면 글자는 lang/ko.js 에서 (T 는 아래 좌표 뒤집기 함수)
  const SN = (name) => TX("g.half.shape." + name);   // 그림 이름(name 은 코드용 이름, 화면에는 SN 으로)
  const N = 10, C = 5;   // 10x10 칸, 접는 선 위치
  const SHAPES = {
    "네모": [[[5, 2], [2, 2], [2, 8], [5, 8]]],
    "집": [[[5, 1], [1, 5], [2, 5], [2, 9], [5, 9]], [[2, 5], [5, 5]], [[4, 9], [4, 7], [5, 7]]],
    "나무": [[[5, 1], [3, 1], [1, 3], [1, 5], [3, 7], [4, 7], [4, 9], [5, 9]]],
    "나비": [[[5, 3], [3, 1], [1, 1], [1, 4], [4, 5], [1, 7], [2, 9], [4, 8], [5, 6]], [[5, 3], [4, 1]]],
    "하트": [[[5, 3], [4, 2], [2, 2], [1, 3], [1, 5], [5, 9]]],
    "로켓": [[[5, 0], [3, 2], [3, 8], [5, 8]], [[3, 5], [1, 7], [1, 9], [3, 8]], [[5, 3], [4, 4], [5, 5]], [[4, 8], [5, 10]]],
    "고양이 얼굴": [[[5, 3], [3, 3], [2, 1], [1, 4], [1, 7], [3, 9], [5, 9]], [[3, 5], [3, 6]], [[3, 7], [0, 6]], [[5, 7], [4, 8]]],
    "크리스마스트리": [[[5, 0], [3, 2], [4, 2], [2, 4], [3, 4], [1, 6], [2, 6], [0, 8], [4, 8], [4, 10], [5, 10]]],
    "성": [[[5, 4], [3, 4], [3, 1], [2, 1], [2, 2], [1, 2], [1, 1], [0, 1], [0, 10], [5, 10]], [[4, 10], [4, 7], [5, 6]], [[1, 4], [2, 4], [2, 5], [1, 5], [1, 4]]],
    "꽃병": [[[5, 1], [3, 1], [3, 2], [4, 3], [4, 4], [2, 6], [2, 9], [3, 10], [5, 10]], [[2, 7], [5, 7]]],
  };
  const FISH_H = [[[2, 5], [0, 2], [0, 5]], [[2, 5], [4, 3], [7, 2], [9, 3], [10, 5]], [[8, 3], [8, 4]], [[5, 3], [6, 1], [7, 2]]];
  const T = (segs) => segs.map((l) => l.map(([x, y]) => [y, x]));
  const LV = [
    { name: "네모", axis: "v", dots: true }, { name: "집", axis: "v", dots: true }, { name: "나무", axis: "v", dots: true },
    { name: "나비", axis: "v", dots: true }, { name: "하트", axis: "v", dots: true },
    { name: "로켓", axis: "v", dots: false }, { name: "고양이 얼굴", axis: "v", dots: false }, { name: "크리스마스트리", axis: "v", dots: false },
    { name: "성", axis: "v", dots: false }, { name: "꽃병", axis: "v", dots: false },
    { name: "물고기", axis: "h", dots: true, lines: FISH_H }, { name: "로켓", axis: "h", dots: true, lines: T(SHAPES["로켓"]) },
    { name: "나비", axis: "h", dots: false, lines: T(SHAPES["나비"]) }, { name: "하트", axis: "h", dots: false, lines: T(SHAPES["하트"]) },
  ];
  const STAGES = LV.map((l, i) => Object.assign({ id: "h" + (i + 1), lines: l.lines || SHAPES[l.name] }, l,
    { label: SN(l.name) + (l.axis === "h" ? TX("g.half.updown") : "") + TX("g.half.mode." + (l.dots ? "dots" : "free")) }));
  const CONF = { feedback: { almost: 0.85, good: 0.55 }, tolerance: { dots: 0.35, free: 0.7 }, peekMs: 2500, checkShowMs: 1600 };
  const ERASER = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M38 82 L14 58 a8 8 0 0 1 0 -11 L50 11 a8 8 0 0 1 11 0 L86 36 a8 8 0 0 1 0 11 L51 82 Z M30 42 L66 78 M38 82 H86" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- 하늘의 연 12개 (수집, 보충 기획 3-2, 2026-11-29, 정해진 순서) ----------
     한 판을 끝낼 때마다(비슷한 정도와 상관없이, 벌 없음) 연이 하나씩 하늘에 올라가요. 12개면 '완성 카드'로 끝, 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '하늘 비우기'에서만. 아이별로 이 기기 안에만 저장(바깥으로 보내지 않아요). 점수·순위 없음.
     반쪽 그림처럼 '양쪽이 똑같은' 연이에요. 연 모양 4가지(마름모·방패·육각·세모 날개) × 색 3가지 + 가운데 번호.
     색만으로 구별하지 않게 모양과 번호가 함께 바뀌어요. 다른 놀이 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선…)과 겹치지 않아요. 얼굴 없음 */
  const KITE_MAX = 12;
  const KC = Art.COLORS, KINK = Art.INK;
  const KITE_SHAPES = [
    { body: `<path d="M30 4 L47 22 L30 41 L13 22Z"/>`, spar: `M30 4 V41 M13 22 H47` },                           // 마름모연
    { body: `<rect x="15" y="6" width="30" height="34" rx="2.5"/>`, spar: `M15 6 L45 40 M45 6 L15 40` },        // 방패연
    { body: `<path d="M30 4 L45 13 L45 31 L30 40 L15 31 L15 13Z"/>`, spar: `M30 4 V40 M15 13 L45 31 M45 13 L15 31` }, // 육각연
    { body: `<path d="M30 4 L50 36 Q30 30 10 36Z"/>`, spar: `M30 4 V33 M17 27 H43` }];                                // 세모 날개연
  const KITE_COLORS = [KC.red || "#C65D48", KC.honey || "#F0AE45", KC.mint || "#7DC0A8"];
  function kiteBody(i, noTail) {
    const s = KITE_SHAPES[i % 4], c = KITE_COLORS[Math.floor(i / 4) % 3];
    return (noTail ? "" : `<path d="M30 40 Q24 46 30 51 Q36 56 30 61" fill="none" stroke="${KINK}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M25 47 L30 49 L25 51Z M35 53 L30 55 L35 57Z" fill="${c}" stroke="${KINK}" stroke-width="1.2" stroke-linejoin="round"/>`) +
      `<g fill="${c}" stroke="${KINK}" stroke-width="2" stroke-linejoin="round">${s.body}</g>` +
      `<path d="${s.spar}" fill="none" stroke="${KINK}" stroke-width="1.2" opacity=".45"/>` +
      `<circle cx="30" cy="22" r="7.5" fill="${KC.white || "#FFFDF7"}" stroke="${KINK}" stroke-width="1.4"/>` +
      `<text x="30" y="25.6" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="${KINK}">${i + 1}</text>`;
  }
  const kiteSvg = (i) => `<svg viewBox="0 0 60 62" aria-hidden="true">${kiteBody(i)}</svg>`;
  /* 완성 카드 그림: 하늘에 연 12개가 두 줄로 떠 있고, 연줄이 아래 언덕 한 점으로 모여요 */
  function skySvg() {
    let strings = "", tops = "";
    for (let i = 0; i < KITE_MAX; i++) {
      const SC = 1.2, row = i < 6 ? 0 : 1, k = row ? i - 6 : i, x = 12 + k * 70, y = row ? 74 : 6;
      const sx = +(x + 30 * SC).toFixed(1), sy = +(y + 40 * SC).toFixed(1);
      strings += `<path d="M${sx} ${sy} Q${((sx + 220) / 2).toFixed(1)} ${(sy + 50).toFixed(1)} 220 190" fill="none" stroke="${KINK}" stroke-width="1.2" opacity=".6"/>`;
      tops += `<g class="hk-kite" transform="translate(${x} ${y}) scale(${SC})">${kiteBody(i, true)}</g>`;
    }
    return `<svg viewBox="0 0 440 206" aria-hidden="true"><rect x="2" y="2" width="436" height="202" rx="10" fill="#E4F0F7" stroke="${KINK}" stroke-width="2"/>` +
      `<path d="M3 192 Q120 172 220 186 T437 180 V194 Q437 204 427 204 H13 Q3 204 3 194Z" fill="${KC.sprout || "#A8C870"}" stroke="${KINK}" stroke-width="1.6"/>${strings}${tops}` +
      `<circle cx="220" cy="190" r="4" fill="${KC.brown || "#A3734F"}" stroke="${KINK}" stroke-width="1.4"/></svg>`;
  }
  const KITE_ICON = '<svg viewBox="0 0 60 62" aria-hidden="true"><path class="hk-s" d="M30 41 Q24 47 30 52 Q36 57 30 61"/><path class="hk-o" d="M30 4 L47 22 L30 41 L13 22Z"/></svg>';

  function distSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = U.clamp(l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0, 0, 1);
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }
  function samples(lines) {
    const out = [];
    lines.forEach((l) => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2)); for (let k = 0; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } });
    return out;
  }
  function minDist(p, lines) { let m = Infinity; lines.forEach((l) => { for (let i = 1; i < l.length; i++) m = Math.min(m, distSeg(p, l[i - 1], l[i])); }); return m; }

  JN.registerGame({
    id: "반쪽그림", stages: STAGES, stageLabel: (st) => st.label,
    /* 작은 걸음 (2026-12-01): 단계 하나 = 그림 한 장이라 걸음은 2번만(같은 그림 5번 X). 두 번째 걸음은 조금 더 반듯하게 그려야 '잘했어요' */
    steps: 2, tune: (st, f) => Object.assign(st, { tolK: 1 - 0.2 * Math.max(0, Math.min(1, f || 0)) }),
    hintHelp: { always: TX("g.half.hh.always"), button: TX("g.half.hh.button"), none: TX("g.half.hh.none") },
    parentNote: TX("g.half.parentNote"),
    /* 보호자 설정의 '하늘 비우기': 지우는 것은 이 아이의 연 수(mem.kites)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "kites", max: KITE_MAX, label: TX("g.half.reset.label"), sub: TX("g.half.reset.sub"), button: TX("g.half.reset.btn"), confirm: TX("g.half.reset.confirm"), done: TX("g.half.reset.done"), nowKey: "g.half.reset.now" },
    chart: { key: "time", label: TX("common.time"), unit: TX("common.unit.sec") },
    describe: (e) => U.fmtTime(e.time) + TX("g.half.describe", { state: e.cleared ? TX("g.half.done") : TX("g.half.retry"), n: e.strokes || 0 }) + (e.hints ? TX("g.half.describe.hint", { n: e.hints }) : ""),
    intro: (st) => TX("g.half.draw." + st.axis + "." + (st.dots ? "dots" : "free")),
    mount(ctx) {
      const lv = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("hd-board");
      const COL = { ink: JN.cssVar("--c-ink", "#2F3E46"), kid: JN.cssVar("--c-gentle-strong", "#E07A55"), fold: JN.cssVar("--c-gentle", "#F29E7E"),
        honey: JN.cssVar("--c-honey", "#F2C14E"), sky: JN.cssVar("--area-seeing", "#7FB7D9"), paper: JN.cssVar("--c-surface", "#FFFFFF"), faint: JN.cssVar("--c-ink-faint", "rgba(47,62,70,.3)"), mid: JN.cssVar("--c-ink-mid", "rgba(47,62,70,.6)") };
      const cv = h("canvas", { class: "hd-canvas", "aria-label": TX("g.half.canvas.aria") }), c2 = cv.getContext("2d");
      const tools = h("div", { class: "hd-tools" });
      board.append(h("div", { class: "hd-wrap" }, cv), tools);
      const tool = (label, svgText, fn, extra) => { const b = h("button", Object.assign({ type: "button", class: "toolbtn", "aria-label": label }, extra || {}), h("span", { class: "ic", svg: svgText }), label); U.onTap(b, fn); tools.appendChild(b); return b; };
      let strokes = [], current = null, pending = null, hover = null, eraser = false, peek = false, checked = false, drawing = false, hints = 0, active = false, misses = [];
      let size = 300, pad = 20, cell = 26, dpr = 1;
      /* 하늘의 연 (상태 칸): 연 그림 + n/12 */
      const kiteNow = () => Math.max(0, Math.min(KITE_MAX, mem.kites | 0));
      const kTxt = h("span", { class: "hk-n" }), kIcon = h("i", { class: "hk-i", "aria-hidden": "true", svg: KITE_ICON });
      const kiteBox = h("span", { class: "hk-sky" }, kIcon, kTxt);
      const paintKites = () => { kTxt.textContent = kiteNow() + "/" + KITE_MAX; kiteBox.setAttribute("aria-label", TX("g.half.sky", { n: kiteNow(), max: KITE_MAX })); };
      paintKites(); ctx.status(kiteBox);
      let kiteGot = 0, completed = false, doneCard = null;
      const inDraw = (p) => lv.axis === "v" ? p[0] >= C - 0.0001 : p[1] >= C - 0.0001;
      const mirror = (p) => lv.axis === "v" ? [2 * C - p[0], p[1]] : [p[0], 2 * C - p[1]];
      const answer = () => lv.lines.map((l) => l.map(mirror));
      const toPx = (p) => [pad + p[0] * cell, pad + p[1] * cell];

      function layout() {
        const W = board.clientWidth - 16, H = board.clientHeight - 16 - 84;
        size = Math.max(200, Math.min(W, H, 560));
        dpr = window.devicePixelRatio || 1;
        cv.style.width = cv.style.height = size + "px";
        cv.width = cv.height = Math.round(size * dpr);
        pad = size * 0.07; cell = (size - 2 * pad) / N;
        draw();
      }
      function toGrid(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - pad) / cell, (e.clientY - r.top - pad) / cell]; }
      function clampHalf(g) { let [x, y] = g; x = U.clamp(x, 0, N); y = U.clamp(y, 0, N); if (lv.axis === "v") x = Math.max(C, x); else y = Math.max(C, y); return [x, y]; }
      function nearestDot(g) { const d = [Math.round(g[0]), Math.round(g[1])]; if (d[0] < 0 || d[0] > N || d[1] < 0 || d[1] > N || !inDraw(d)) return null; return Math.hypot(g[0] - d[0], g[1] - d[1]) <= 0.38 ? d : null; }
      function line(pts, color, width, dash, alpha) {
        if (pts.length < 2) return;
        c2.save(); c2.globalAlpha = alpha || 1; c2.strokeStyle = color; c2.lineWidth = width; c2.lineCap = "round"; c2.lineJoin = "round"; c2.setLineDash(dash || []);
        c2.beginPath(); pts.forEach((p, i) => { const [x, y] = toPx(p); i ? c2.lineTo(x, y) : c2.moveTo(x, y); }); c2.stroke(); c2.restore();
      }
      function kidLine(pts, w) { JN.brush(c2, pts.map(toPx), w, COL.kid); }   // 아이가 그은 선 = 붓 느낌
      function draw() {
        c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, size, size);
        c2.fillStyle = COL.paper; c2.fillRect(0, 0, size, size);
        const dotR = lv.dots ? Math.max(3, cell * 0.11) : Math.max(1.5, cell * 0.05);
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
          const [x, y] = toPx([i, j]);
          c2.fillStyle = inDraw([i, j]) ? (lv.dots ? COL.mid : COL.faint) : COL.faint;
          c2.beginPath(); c2.arc(x, y, inDraw([i, j]) ? dotR : dotR * 0.8, 0, 7); c2.fill();
        }
        const a = toPx(lv.axis === "v" ? [C, -0.3] : [-0.3, C]), b = toPx(lv.axis === "v" ? [C, N + 0.3] : [N + 0.3, C]);
        c2.save(); c2.strokeStyle = COL.fold; c2.lineWidth = 3; c2.setLineDash([6, 7]); c2.beginPath(); c2.moveTo(a[0], a[1]); c2.lineTo(b[0], b[1]); c2.stroke(); c2.restore();
        const lw = Math.max(6, cell * 0.16);
        lv.lines.forEach((l) => line(l, COL.ink, lw));
        if (checked || peek || (mode === "always" && !checked)) answer().forEach((l) => line(l, COL.sky, lw * 2.2, null, checked ? 0.45 : mode === "always" && !peek ? 0.16 : 0.25));
        strokes.forEach((s) => kidLine(s.pts, lw));
        if (current) kidLine(current.pts, lw);
        const from = current && current.pts.length ? current.pts[current.pts.length - 1] : pending;
        if (lv.dots && from && hover) line([from, hover], COL.kid, lw * 0.7, [4, 6], 0.7);
        if (lv.dots && pending) { const [x, y] = toPx(pending); c2.strokeStyle = COL.honey; c2.lineWidth = 4; c2.beginPath(); c2.arc(x, y, cell * 0.3, 0, 7); c2.stroke(); }
        for (const m of misses) { const [x, y] = toPx(m); c2.fillStyle = COL.honey; c2.beginPath(); c2.arc(x, y, Math.max(4, cell * 0.14), 0, 7); c2.fill(); }
      }
      function eraseAt(g) {
        const n = strokes.length;
        strokes = strokes.filter((s) => !s.pts.some((p, i) => i === 0 ? Math.hypot(p[0] - g[0], p[1] - g[1]) < 0.4 : distSeg(g, s.pts[i - 1], p) < 0.4));
        if (strokes.length !== n) { ctx.tone(330, 0.1, 0.03); draw(); }
      }
      /* 첫 판 손짓 도우미: 아직 안 그린 정답 선의 점 하나(그릴 쪽, 접는 선에서 가까운 것부터)를 화면 좌표로 알려 줘요 */
      function nextPoint() {
        const mine = strokes.map((s) => s.pts), tol = (lv.dots ? CONF.tolerance.dots : CONF.tolerance.free) * (lv.tolK || 1);
        for (const l of answer()) for (const p of l) { if (!mine.length || minDist(p, mine) > tol) return p; }
        return null;
      }
      const drawTarget = () => {
        if (checked || !active || drawing) return null;
        const p = nextPoint(); if (!p) return null;
        const r = cv.getBoundingClientRect(), rr = Math.max(14, cell * 0.45);
        return { getBoundingClientRect: () => ({ left: r.left + pad + p[0] * cell - rr, top: r.top + pad + p[1] * cell - rr, width: rr * 2, height: rr * 2 }) };
      };
      const nudge = U.nudge(ctx, drawTarget, { idleMs: 12000 });
      cv.addEventListener("pointerdown", (e) => {
        if (checked || !active) return;
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
        const g = toGrid(e); drawing = true;
        if (eraser) return eraseAt(g);
        if (lv.dots) {
          const d = nearestDot(g);
          if (!d) { drawing = false; nudge.wrong(); return; }   // 점이 아닌 곳: 벌 없음 (처음 하는 아이는 두 번째부터 손이 도와줘요)
          if (pending && (pending[0] !== d[0] || pending[1] !== d[1])) { current = { pts: [pending, d] }; pending = null; ctx.tone(660, 0.08, 0.03); }
          else current = { pts: [d] };
          hover = g;
        } else current = { pts: [clampHalf(g)] };
        draw();
      });
      cv.addEventListener("pointermove", (e) => {
        if (!drawing) return;
        e.preventDefault();
        const g = toGrid(e);
        if (eraser) return eraseAt(g);
        if (!current) return;
        if (lv.dots) {
          hover = g;
          const d = nearestDot(g), last = current.pts[current.pts.length - 1];
          if (d && (d[0] !== last[0] || d[1] !== last[1])) { current.pts.push(d); ctx.tone(660, 0.08, 0.03); }
        } else {
          const p = clampHalf(g), last = current.pts[current.pts.length - 1];
          if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.05) current.pts.push(p);
        }
        draw();
      });
      function endStroke() {
        if (!drawing) return;
        drawing = false; hover = null;
        if (current) {
          if (current.pts.length >= 2) { strokes.push(current); pending = null; nudge.ok(); }
          else if (lv.dots) pending = current.pts[0];
          current = null;
        }
        draw();
      }
      cv.addEventListener("pointerup", endStroke);
      cv.addEventListener("pointercancel", endStroke);
      function similarity() {
        const ans = answer(), mine = strokes.map((s) => s.pts);
        if (!mine.length) return 0;
        const tol = (lv.dots ? CONF.tolerance.dots : CONF.tolerance.free) * (lv.tolK || 1), A = samples(ans), B = samples(mine);
        const recall = A.filter((p) => minDist(p, mine) <= tol).length / A.length;
        const precision = B.length ? B.filter((p) => minDist(p, ans) <= tol).length / B.length : 0;
        misses = A.filter((p, i) => i % 3 === 0 && minDist(p, mine) > tol);
        return Math.min(recall, precision);
      }
      tool(TX("g.half.tool.undo"), Art.icon("다시"), () => { if (checked) return; if (pending) pending = null; else strokes.pop(); draw(); });
      const er = tool(TX("g.half.tool.eraser"), ERASER, () => { eraser = !eraser; er.setAttribute("aria-pressed", String(eraser)); }, { "aria-pressed": "false" });
      tool(TX("g.half.tool.reset"), Art.icon("지우기"), () => { if (checked) return; strokes = []; pending = null; draw(); });
      const doneBtn = h("button", { type: "button", class: "jn-btn jn-btn--primary", id: "hdDone" }, TX("g.half.done.btn"));
      ctx.bottom.appendChild(doneBtn);
      U.onTap(doneBtn, () => {
        if (!active || checked) return;
        if (!strokes.length) { ctx.say(TX("g.half.say.empty." + lv.axis)); nudge.wrong(); return; }
        checked = true; peek = false; pending = null; active = false; nudge.stop();
        const s = similarity(), time = ctx.timer.stop(), cleared = s >= CONF.feedback.good;
        if (s >= CONF.feedback.almost) misses = [];
        ctx.say(s >= CONF.feedback.almost ? TX("g.half.fb.almost") : cleared ? TX("g.half.fb.good") : TX("g.half.fb.again"));
        draw();
        const grew = addKite(), n = kiteNow();
        const fin = () => ctx.finish({ cleared, time, hints, metrics: { strokes: strokes.length }, title: cleared ? TX("g.half.title.ok") : TX("g.half.title.try"),
          line: (cleared ? TX("g.half.line.ok", { name: SN(lv.name) }) : TX("g.half.line.try")) + " " + TX(completed ? "g.half.line.full" : grew ? "g.half.line.kite" : "g.half.line.again", { n, max: KITE_MAX }),
          bestKey: cleared ? lv.id : null, bestValue: U.r1(time) });
        ctx.later(() => { if (completed) showDone(fin); else fin(); }, CONF.checkShowMs / JN.TIME_SCALE);
      });
      function addKite() {   // 하늘에 연 하나 (12개가 다 모였으면 그대로)
        const n = kiteNow();
        if (n >= KITE_MAX) return false;
        mem.kites = n + 1; ctx.saveMem(); kiteGot++; if (n + 1 >= KITE_MAX) completed = true;
        paintKites(); kIcon.innerHTML = kiteSvg(n); kIcon.classList.add("pop");
        ctx.later(() => { kIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 하늘 완성 카드: 연 12개 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "hkDoneOk" }, TX("g.half.done.ok"));
        doneCard = h("div", { class: "dw-done hk-done", id: "hkDone", role: "group", "aria-label": TX("g.half.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: TX("g.half.done.title") }), h("div", { class: "hk-donesky", "aria-hidden": "true", svg: skySvg() }), h("p", { text: TX("g.half.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(TX("g.half.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (checked || !active) return;
        hints++; peek = true; draw();
        ctx.later(() => { peek = false; draw(); }, CONF.peekMs);
      });
      layout();
      return {
        start() { active = true; ctx.timer.start(); ctx.say(TX("g.half.draw." + lv.axis + "." + (lv.dots ? "dots" : "free"))); nudge.arm(); },
        resize: layout,
        destroy() { active = false; nudge.stop(); },
        test: {
          answer: () => answer(), dots: () => lv.dots,
          toClient: (gx, gy) => { const r = cv.getBoundingClientRect(); return [r.left + pad + gx * cell, r.top + pad + gy * cell]; },
          strokes: () => strokes.length,
          next: () => nextPoint(),
          state: () => ({ strokes: strokes.length, checked, active, kites: kiteNow(), kiteGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
        },
      };
    },
  });
})();
