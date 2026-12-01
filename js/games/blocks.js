/* 모양 조각 맞추기 (비교 놀이 방, 2026-12-01) — 그림 테두리 안 빈자리에 맞는 도형 조각을 골라 채워요
   - 보충 기획 '공간 지각: 도형 조립'의 키즈판. 그림은 모두 코드로 그린 단순 도형(네모·긴 네모·세모·동그라미·반달)뿐이에요. 새 그림 파일 없음.
   - 단계: 조각 2개 딱 맞게 → 3개 + 다른 모양 1개 → 크기만 다른 조각 섞기 → 방향만 다른 조각 섞기 → 안쪽 선 없이 테두리만
   - 벌 없음: 자리가 없는 조각을 누르면 그 조각만 잠깐 흐려지고 "다른 조각을 찾아봐요". 그림을 다 채우면 다음 그림.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 맞는 조각을 가리켜요.
   - 단추 카드(수집, 2026-12-01): 한 판(그림 5개)을 끝까지 하면 몇 개를 한 번에 채웠든 단추가 정해진 순서대로 하나씩 달려요(무작위 아님, 12개).
     12개가 다 모이면 완성 카드. 새로 시작은 보호자 설정의 '단추 카드 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.buttons). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, shuffle = U.shuffle, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  /* 조각: s = sq(네모)·rect(긴 네모)·tri(세모, 0도는 꼭짓점이 위)·semi(반달, 0도는 둥근 쪽이 위)·circ(동그라미)
     x·y = 가운데(그림판 100×100 안), w·h = 돌리기 전 너비·높이, r = 돌린 각도(시계 방향) */
  const P = (s, x, y, w, h, r) => ({ s, x, y, w, h: h == null ? w : h, r: r || 0 });
  /* 그림 (이름은 lang 'g.blocks.fig.이름' 없이 바로 씀: 쉬운 낱말만) */
  const FIGS = [
    { id: "house", name: "집", parts: [P("tri", 50, 30, 56, 30), P("sq", 50, 65, 40)] },
    { id: "tree", name: "나무", parts: [P("tri", 50, 36, 52, 48), P("rect", 50, 73, 14, 26)] },
    { id: "mushroom", name: "버섯", parts: [P("semi", 50, 44, 60, 30), P("rect", 50, 72, 20, 26)] },
    { id: "icecream", name: "아이스크림", parts: [P("circ", 50, 32, 36), P("tri", 50, 68, 32, 40, 180)] },
    { id: "boat", name: "배", parts: [P("semi", 50, 74, 66, 22, 180), P("tri", 46, 41, 34, 44)] },
    { id: "fish", name: "물고기", parts: [P("circ", 44, 50, 50, 34), P("tri", 80, 50, 30, 24, 270)] },
    { id: "rocket", name: "로켓", parts: [P("tri", 50, 22, 26, 20), P("rect", 50, 54, 26, 44), P("tri", 50, 82, 14, 12, 180)] },
    { id: "snowman", name: "눈사람", parts: [P("circ", 50, 70, 40), P("circ", 50, 36, 28), P("rect", 50, 17, 22, 10)] },
    { id: "pencil", name: "연필", parts: [P("rect", 44, 50, 52, 16), P("tri", 78, 50, 16, 16, 90), P("rect", 14, 50, 8, 16)] },
    { id: "car", name: "자동차", parts: [P("rect", 50, 56, 64, 20), P("semi", 48, 38, 36, 16), P("circ", 30, 70, 16), P("circ", 70, 70, 16)] },
    { id: "train", name: "기차", parts: [P("rect", 38, 56, 44, 28), P("rect", 71, 52, 22, 36), P("circ", 28, 78, 16), P("circ", 62, 78, 16)] },
    { id: "castle", name: "성", parts: [P("sq", 50, 64, 40), P("rect", 20, 58, 20, 52), P("rect", 80, 58, 20, 52), P("tri", 20, 24, 24, 16), P("tri", 80, 24, 24, 16)] },
  ];
  const COLORS = () => { const C = Art.COLORS || {}; return [C.honey || "#F0AE45", C.sky || "#82ADD3", C.apricot || "#EB9468", C.lilac || "#BC93CC", C.mint || "#7DC0A8", C.pink || "#EF9D8D", C.sprout || "#A8C870"]; };
  const DATA = {
    stages: [
      { id: "b2", name: T("g.blocks.s1"), min: 2, max: 2, decoys: [], outline: false, tip: T("g.blocks.tip.shape") },
      { id: "b3", name: T("g.blocks.s2"), min: 2, max: 3, decoys: ["shape"], outline: false, tip: T("g.blocks.tip.shape") },
      { id: "bs", name: T("g.blocks.s3"), min: 3, max: 4, decoys: ["size", "size"], outline: false, tip: T("g.blocks.tip.size") },
      { id: "br", name: T("g.blocks.s4"), min: 2, max: 4, decoys: ["turn", "turn", "size"], outline: false, tip: T("g.blocks.tip.turn") },
      { id: "bo", name: T("g.blocks.s5"), min: 3, max: 5, decoys: ["turn", "size", "shape"], outline: true, tip: T("g.blocks.tip.outline") },
    ],
    questionsPerGame: 5, passScore: 4, timing: { okMs: 1300, missMs: 900 },
  };
  /* 단추 12개 (정해진 순서): 단추 색 12가지 + 모양 4가지(동그라미·네모·꽃·하트). 색만으로 구별하지 않게 모양과 구멍 수(4·2)도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·숫자 기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·쿠키·등불·크레용·종이배·우산…)과 겹치지 않게 '단추'예요.
     모양 놀이에 어울리는 여러 모양 단추. 얼굴·글자 없음 */
  const BN_MAX = 12;
  const BN_COLORS = ["#E9827A", "#7FA8D8", "#F2CF5B", "#9CC97A", "#A493D2", "#F2A65E", "#6FB3A8", "#E59AB8", "#8EC5E8", "#C9D96A", "#B98A63", "#F0B49A"];
  const BN_SHAPES = [
    "M20 4 A16 16 0 1 0 20.01 4 Z",                                                                                        // 동그라미
    "M9 5 H31 Q35 5 35 9 V31 Q35 35 31 35 H9 Q5 35 5 31 V9 Q5 5 9 5 Z",                                                       // 네모
    "M20 3.5 Q25.5 3.5 26 9 Q31 6.5 34 11 Q36.5 16 32 20 Q36.5 24 34 29 Q31 33.5 26 31 Q25.5 36.5 20 36.5 Q14.5 36.5 14 31 Q9 33.5 6 29 Q3.5 24 8 20 Q3.5 16 6 11 Q9 6.5 14 9 Q14.5 3.5 20 3.5 Z",   // 꽃
    "M20 35 Q6 26 4.5 16 Q4 7 12 6 Q17.5 6 20 11 Q22.5 6 28 6 Q36 7 35.5 16 Q34 26 20 35 Z",                                  // 하트
  ];
  function buttonBody(i) {
    const INK = Art.INK || "#4A3F37", Wt = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = BN_COLORS[i % BN_MAX], sh = i % 4, four = sh % 2 === 0, cy = sh === 3 ? 18 : 20;
    let b = `<path d="${BN_SHAPES[sh]}" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    b += `<circle cx="20" cy="${cy}" r="${sh === 3 ? 7.5 : 9}" fill="none" stroke="${INK}" stroke-width="1.3" opacity=".45"/>`;   // 안쪽 테
    const holes = four ? [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]] : [[-3.4, 0], [3.4, 0]];
    for (const [dx, dy] of holes) b += `<circle cx="${20 + dx}" cy="${cy + dy}" r="1.8" fill="${Wt}" stroke="${INK}" stroke-width="1"/>`;
    return b;
  }
  const buttonSvg = (i) => `<svg viewBox="0 0 40 40" aria-hidden="true">${buttonBody(i)}</svg>`;
  /* 단추 카드 그림 (가로 300 × 세로 220): 종이 카드에 4칸 × 3줄, 실로 꿰맨 정해진 자리 */
  function cardSvg() {
    const C2 = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="292" height="212" rx="16" fill="${C2.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<rect x="14" y="14" width="272" height="192" rx="10" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="5 4" opacity=".45"/>`;   // 바느질 테두리
    for (let i = 0; i < BN_MAX; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 30 + col * 64, y = 22 + row * 64;
      b += `<g transform="translate(${x} ${y}) scale(1.25)">${buttonBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 300 220" aria-hidden="true">${b}</svg>`;
  }
  const BN_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="bn-o" cx="20" cy="20" r="15"/><circle class="bn-h" cx="16.6" cy="16.6" r="2"/><circle class="bn-h" cx="23.4" cy="16.6" r="2"/><circle class="bn-h" cx="16.6" cy="23.4" r="2"/><circle class="bn-h" cx="23.4" cy="23.4" r="2"/></svg>`;
  /* 같은 조각인지: 모양 + 크기 + (모양에 따라) 방향 */
  function norm(p) {
    let w = p.w, hh = p.h, r = ((p.r % 360) + 360) % 360;
    if (p.s === "rect" && w === hh) return { s: "sq", w, h: w, r: 0 };   // 정사각형인 긴 네모 = 네모
    if (p.s === "sq" || p.s === "circ") { r = 0; if (p.s === "sq") hh = w; }
    if (p.s === "rect" && r % 180 === 90) { const t = w; w = hh; hh = t; r = 0; }
    if (p.s === "rect") r = 0;
    if (p.s === "circ" && w !== hh) r = 0;
    return { s: p.s, w, h: hh, r };
  }
  const key = (p) => { const n = norm(p); return n.s + ":" + n.w + "x" + n.h + "@" + n.r; };
  /* 조각 모양 (가운데가 0,0) */
  function shapeD(p) {
    const w = p.w / 2, hh = p.h / 2;
    if (p.s === "tri") return `M0 ${-hh} L${w} ${hh} L${-w} ${hh} Z`;
    if (p.s === "semi") return `M${-w} ${hh} A${w} ${p.h} 0 0 1 ${w} ${hh} Z`;
    if (p.s === "circ") return `M${-w} 0 A${w} ${hh} 0 1 0 ${w} 0 A${w} ${hh} 0 1 0 ${-w} 0 Z`;
    const rr = Math.min(2.5, w / 3);
    return `M${-w + rr} ${-hh} H${w - rr} Q${w} ${-hh} ${w} ${-hh + rr} V${hh - rr} Q${w} ${hh} ${w - rr} ${hh} H${-w + rr} Q${-w} ${hh} ${-w} ${hh - rr} V${-hh + rr} Q${-w} ${-hh} ${-w + rr} ${-hh} Z`;
  }
  const at = (p, x, y) => `transform="translate(${x == null ? p.x : x} ${y == null ? p.y : y}) rotate(${p.r})"`;
  /* 같은 모양·방향인데 크기가 22% 안쪽으로 비슷하면 눈으로 가리기 어려워요 → 그런 조각은 섞지 않아요 */
  function tooClose(d, parts) {
    const a = norm(d);
    return parts.some((p) => { const b = norm(p); if (a.s !== b.s || a.r !== b.r) return false;
      if (a.w === b.w && a.h === b.h) return false;   // 크기가 똑같으면 key 로 이미 걸러요
      return Math.abs(a.w - b.w) / b.w < 0.22 && Math.abs(a.h - b.h) / b.h < 0.22; });
  }
  /* 일부러 섞는 조각: 다른 모양 · 크기만 다름 · 방향만 다름 */
  function decoyFrom(kind, parts, used, picked) {
    const base = pick(parts);
    for (let t = 0; t < 30; t++) {
      let d = null;
      if (kind === "size") {
        const b = pick(parts);
        let f = pick([0.6, 0.65]);
        if (Math.min(b.w, b.h) * f < 9 || Math.random() < 0.3) f = 1.5;   // 너무 작아지면 크게
        d = P(b.s, 0, 0, Math.round(b.w * f), Math.round(b.h * f), b.r);
        if (Math.max(d.w, d.h) > 66) d = null;
      } else if (kind === "turn") {
        const turnable = parts.filter((p) => p.s === "tri" || p.s === "semi" || (p.s === "rect" && Math.abs(p.w - p.h) >= 8));
        const b = turnable.length ? pick(turnable) : null;
        if (!b) return decoyFrom("shape", parts, used, picked);
        d = P(b.s, 0, 0, b.w, b.h, b.r + (b.s === "rect" ? 90 : pick([90, 180, 270])));
      } else {
        const others = ["sq", "tri", "semi", "circ"].filter((s) => !parts.some((p) => p.s === s));
        const s = others.length ? pick(others) : pick(["sq", "tri", "semi", "circ"]);
        const sz = Math.max(18, Math.min(40, Math.round((base.w + base.h) / 2)));
        d = P(s, 0, 0, sz, s === "semi" ? Math.round(sz / 2) : sz, 0);
      }
      if (d && !used.has(key(d)) && !tooClose(d, parts.concat(picked || []))) { used.add(key(d)); return d; }
    }
    return null;
  }
  function makeProblem(st, avoid) {
    const pool = FIGS.filter((f) => f.parts.length >= st.min && f.parts.length <= st.max);
    const fig = pick(pool.length > 1 ? pool.filter((f) => f.id !== avoid) : pool);
    const cols = shuffle(COLORS());
    const slots = fig.parts.map((p, i) => ({ p, col: cols[i % cols.length], filled: false }));
    const used = new Set(fig.parts.map(key));
    const tray = fig.parts.map((p, i) => ({ p, col: cols[i % cols.length], real: true }));
    const picked = [];
    st.decoys.forEach((kind, i) => { const d = decoyFrom(kind, fig.parts, used, picked); if (d) picked.push(d); if (d) tray.push({ p: d, col: cols[(fig.parts.length + i) % cols.length], real: false }); });
    return { fig, slots, tray: shuffle(tray) };
  }
  /* 그림판 SVG: 빈자리는 점선, 채운 자리는 색. 테두리만 단계는 바깥 선만 보여요 */
  function figSvg(prob, outline) {
    const INK = Art.INK || "#4A3F37", C = Art.COLORS || {}, paper = C.white || "#FFFDF7";
    let b = "";
    if (outline) {
      prob.slots.forEach((sl) => { b += `<path d="${shapeD(sl.p)}" ${at(sl.p)} fill="${paper}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`; });
      prob.slots.forEach((sl) => { b += `<path d="${shapeD(sl.p)}" ${at(sl.p)} fill="${paper}" stroke="${paper}" stroke-width="1.2" stroke-linejoin="round"/>`; });
    }
    prob.slots.forEach((sl, i) => {
      if (sl.filled) b += `<path class="jz-fill" data-slot="${i}" d="${shapeD(sl.p)}" ${at(sl.p)} fill="${sl.col}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
      else if (!outline) b += `<path class="jz-slot" data-slot="${i}" d="${shapeD(sl.p)}" ${at(sl.p)} fill="${paper}" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3.5" stroke-linejoin="round" opacity=".85"/>`;
    });
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
  }
  /* 조각 카드 SVG: 한 문제의 카드는 모두 같은 눈금(가장 큰 조각이 꽉 차게)이라 크기를 서로 견줄 수 있어요 */
  /* 조각 카드 SVG: 그림판과 같은 눈금(1칸 = 같은 px)이라 조각이 빈자리와 똑같은 크기로 보여요. vw·vh = 카드 크기(칸 단위) */
  function pieceSvg(it, vw, vh) {
    const INK = Art.INK || "#4A3F37";
    return `<svg viewBox="${(-vw / 2).toFixed(2)} ${(-vh / 2).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}" aria-hidden="true"><path d="${shapeD(it.p)}" ${at(it.p, 0, 0)} fill="${it.col}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
  }
  const shapeName = (p) => T("g.blocks.shape." + p.s);
  /* 모양 조각 아이콘 (방 카드·새 소식에 쓰는 GAME_ICON 은 art.js 에 있어요) */

  JN.registerGame({
    id: "모양조각", stages: DATA.stages,
    hintHelp: { always: T("g.blocks.hh.always"), button: T("g.blocks.hh.button"), none: T("g.blocks.hh.none") },
    parentNote: T("g.blocks.parentNote"),
    /* 보호자 설정의 '단추 카드 비우기': 지우는 것은 이 아이의 단추 수(mem.buttons)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "buttons", max: BN_MAX, label: T("g.blocks.reset.label"), sub: T("g.blocks.reset.sub"), button: T("g.blocks.reset.btn"), confirm: T("g.blocks.reset.confirm"), done: T("g.blocks.reset.done"), nowKey: "g.blocks.reset.now" },
    chart: { key: "correct", label: T("g.blocks.chart"), unit: T("g.blocks.unit") },
    describe: (e) => T("g.blocks.describe", { total: e.total || DATA.questionsPerGame, n: e.correct || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.blocks.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("ss-board", "jz-board");
      const fig = h("div", { class: "ss-card ss-target jz-fig", role: "img" });
      const tip = h("div", { class: "ss-tip" });
      const tray = h("div", { class: "jz-tray" });
      const left = h("div", { class: "ss-left" }, fig, tip);
      board.append(left, tray);
      let prob = null, qNo = 0, correct = 0, mistakes = 0, hints = 0, figMiss = 0, busy = true, hinted = false, ended = false, lastFig = "";
      const prog = h("span", { class: "qprog" });
      /* 단추 카드 (상태 칸): 단추 그림 + n/12 */
      const bnNow = () => Math.max(0, Math.min(BN_MAX, mem.buttons | 0));
      const bnTxt = h("span", { class: "jz-bn-n" }), bnIcon = h("i", { class: "bn-i", "aria-hidden": "true", svg: BN_ICON });
      const bnChip = h("span", { class: "jz-bn" }, bnIcon, bnTxt);
      const paintBN = () => { bnTxt.textContent = bnNow() + "/" + BN_MAX; bnChip.setAttribute("aria-label", T("g.blocks.bn.aria", { n: bnNow(), max: BN_MAX })); };
      paintBN(); ctx.status(h("span", { class: "jz-stat" }, prog, bnChip));
      let bnGot = 0, completed = false, doneCard = null;
      const answerK = () => {
        if (!prob) return -1;
        for (let k = 0; k < prob.tray.length; k++) { const it = prob.tray[k]; if (!it.used && prob.slots.some((s) => !s.filled && key(s.p) === key(it.p))) return k; }
        return -1;
      };
      const nudge = U.nudge(ctx, () => { const k = busy ? -1 : answerK(); return k >= 0 ? tray.children[k] || null : null; });

      /* 판 크기 맞추기 (2026-12-01 고침): 아래 조각을 그림판과 '같은 크기 비율'로 그려요 — 조각이 빈자리와 똑같은 크기로 보여요.
         조각 카드는 조각 모양에 맞춘 크기(손가락용 최소 60px)로 줄지어 놓고, 다 안 들어가면 그림판을 조금씩 줄여요. */
      function layout() {
        if (!prob) return;
        const W = board.clientWidth - 24, H = board.clientHeight - 24;
        const side = W > H * 1.05;
        board.classList.toggle("side", side);
        let fSize = Math.max(140, Math.min(side ? H * 0.86 : H * 0.5, side ? W * 0.5 : W * 0.86, 340));
        for (let t = 0; t < 14; t++) {
          fig.style.width = fig.style.height = fSize + "px";
          const k = fSize * 0.9 / 100;   // 그림판 안쪽(5% 여백 빼고) 1칸 = k px
          const leftH = left.offsetHeight || fSize + 30;
          const cw = side ? W - fSize - 30 : W, ch = side ? H : H - leftH - 12;
          tray.style.maxWidth = cw + "px";
          prob.tray.forEach((it, i) => {
            const b = tray.children[i]; if (!b) return;
            const r = ((it.p.r % 180) + 180) % 180, pw = r === 90 ? it.p.h : it.p.w, ph = r === 90 ? it.p.w : it.p.h;
            const bw = Math.max(60, pw * k + 18), bh = Math.max(60, ph * k + 18);
            b.style.width = bw + "px"; b.style.height = bh + "px";
            b.innerHTML = pieceSvg(it, bw / k, bh / k);
          });
          if (tray.scrollHeight <= ch + 1 && tray.scrollWidth <= cw + 1) break;
          if (fSize <= 140) break;
          fSize = Math.max(140, fSize * 0.9);
        }
      }
      function paintFig() { fig.innerHTML = figSvg(prob, st.outline); fig.setAttribute("aria-label", T("g.blocks.fig.aria", { name: prob.fig.name, n: prob.slots.filter((s) => !s.filled).length })); }
      function next() {
        if (!ctx.alive()) return;
        if (qNo >= DATA.questionsPerGame) return end();
        prob = makeProblem(st, lastFig); lastFig = prob.fig.id; busy = false; hinted = false; figMiss = 0;
        prog.textContent = (qNo + 1) + " / " + DATA.questionsPerGame;
        fig.classList.remove("done");
        paintFig();
        tray.textContent = "";
        prob.tray.forEach((it, k) => {
          const b = h("button", { type: "button", class: "ss-card jz-piece", "data-k": String(k), "aria-label": T("g.blocks.piece.aria", { n: k + 1, shape: shapeName(it.p) }) });
          b.addEventListener("click", () => choose(k));
          tray.appendChild(b);
        });
        tip.textContent = mode === "always" ? T("g.blocks.tip", { tip: st.tip }) : "";
        layout();
        ctx.say(T("g.blocks.say.ask", { name: U.josa(prob.fig.name, "을/를") }));
        nudge.arm();
      }
      function choose(k) {
        if (busy || !prob) return;
        const it = prob.tray[k], btn = tray.children[k];
        if (!it || it.used) return;
        const slot = prob.slots.find((s) => !s.filled && key(s.p) === key(it.p));
        if (!slot) {
          mistakes++; figMiss++; nudge.wrong();
          btn.classList.add("dim"); ctx.say(T("g.blocks.say.miss"));
          ctx.later(() => { btn.classList.remove("dim"); }, DATA.timing.missMs / JN.TIME_SCALE);
          return;
        }
        slot.filled = true; slot.col = it.col; it.used = true;
        btn.classList.add("used"); btn.disabled = true; btn.setAttribute("aria-hidden", "true");
        paintFig();
        if (prob.slots.every((s) => s.filled)) {
          busy = true; qNo++; if (figMiss === 0) correct++;
          nudge.ok(); fig.classList.add("done"); JN.markRight(fig);
          ctx.sound("ok"); ctx.say(T("g.blocks.say.ok", { name: prob.fig.name }));
          ctx.later(next, DATA.timing.okMs / JN.TIME_SCALE);
        } else { nudge.ok(); ctx.sound("tap"); }
      }
      function end() {
        if (ended) return;
        ended = true;
        const time = ctx.timer.stop();
        busy = true; nudge.stop();
        const grew = addButton(), n = bnNow();
        const bnLine = T(completed ? "g.blocks.bn.line.full" : grew ? "g.blocks.bn.line.got" : "g.blocks.bn.line.again", { n, max: BN_MAX });
        const fin = () => ctx.finish({ cleared: correct >= DATA.passScore, time, mistakes, hints, metrics: { correct, total: DATA.questionsPerGame },
          title: T("g.blocks.title", { n: DATA.questionsPerGame }), line: T("g.blocks.line", { n: correct }) + " · " + bnLine,
          bestKey: st.id, bestValue: correct, higherBetter: true });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      function addButton() {   // 카드에 단추 하나 (12개가 다 모였으면 그대로)
        const n = bnNow();
        if (n >= BN_MAX) return false;
        mem.buttons = n + 1; ctx.saveMem(); bnGot++; if (n + 1 >= BN_MAX) completed = true;
        paintBN(); bnIcon.innerHTML = buttonSvg(n); bnIcon.classList.add("pop");
        ctx.later(() => { bnIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 단추 카드 완성 카드: 단추 12개가 정해진 자리에 달린 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "jzDoneOk" }, T("g.blocks.done.ok"));
        doneCard = h("div", { class: "dw-done jz-done", id: "jzDone", role: "group", "aria-label": T("g.blocks.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.blocks.done.title") }), h("div", { class: "jz-donecard", "aria-hidden": "true", svg: cardSvg() }), h("p", { text: T("g.blocks.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.blocks.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || hinted || !prob) return;
        hinted = true; hints++;
        const wrong = [...tray.children].filter((b, k) => !prob.tray[k].real && !prob.tray[k].used);
        if (wrong.length) wrong.slice(0, Math.max(1, Math.ceil(wrong.length / 2))).forEach((b) => b.classList.add("faded"));
        else { const k = answerK(); if (k >= 0) { const b = tray.children[k]; b.classList.add("glow"); ctx.later(() => b.classList.remove("glow"), 2600); } }
        tip.textContent = T("g.blocks.tip", { tip: st.tip });
      });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        destroy() { busy = true; nudge.stop(); },
        test: {
          state: () => ({ qNo, correct, answer: busy ? -1 : answerK(), n: prob ? prob.tray.length : 0, busy, mistakes, nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(),
            phase: ended ? "end" : busy ? "wait" : "pick", fig: prob ? prob.fig.id : "", slots: prob ? prob.slots.length : 0, filled: prob ? prob.slots.filter((s) => s.filled).length : 0,
            wrongK: prob ? prob.tray.findIndex((it) => !it.real && !it.used) : -1,
            buttons: bnNow(), bnGot, completed, card: !!(doneCard && doneCard.isConnected) }),
          makeProblem: (i) => { const p = makeProblem(DATA.stages[i]); return { fig: p.fig.id, slots: p.slots.map((s) => key(s.p)), tray: p.tray.map((t) => key(t.p)), real: p.tray.map((t) => t.real) }; },
        },
      };
    },
  });
})();
