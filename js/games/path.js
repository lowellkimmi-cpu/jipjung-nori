/* 다람쥐 길 만들기 (비교 놀이 방, 2026-12-01) — 화살표를 순서대로 놓고 '출발!'을 누르면 다람쥐가 그대로 움직여 도토리까지 가요
   - 기획: 나오 통합기획안 보충판 '공간 지각 — 길 찾기(목표까지 경로 구성)'를 키즈 눈높이로. 새 캐릭터 없음(프로필 다람쥐 얼굴을 씀), 돌·도토리·화살표는 코드로 그려요.
   - 선 긋기 미로(손으로 길 따라가기)·기차 길 안내(갈림길 바꾸기)와 달리 '움직이기 전에 순서를 미리 짜는' 규칙이에요.
   - 단계: 한 칸씩 바로 움직여요(누르면 바로 한 칸) → 화살표 미리 놓기(지나갈 자리가 점으로 보여요) → 돌 피해 가요 → 긴 길(점 없이 머릿속으로) → 넓은 지도
   - 벌 없음: 돌이나 울타리에 막히면 다람쥐가 처음 자리로 돌아오고, 막힌 화살표부터 뒤는 치워져요(앞은 그대로). 도토리까지 모자라면 화살표는 그대로 두고 처음 자리로.
   - 한 판 = 도토리 5개. 한 번에(처음 '출발!'로) 간 길이 4개 이상이면 다음 판은 한 단계 위. 점수·순위·반응 시간 저장 없음(한 번에 간 길 수·걸린 시간만).
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 다음에 놓을 화살표(다 놓았으면 '출발!', 막히는 화살표가 있으면 '지우기')를 가리켜요.
   - 깃발 줄(수집, 2026-12-01): 한 판(도토리 5개)을 끝까지 하면 한 번에 간 길이 몇 개든 깃발이 정해진 순서대로 하나씩 걸려요(무작위 아님, 12개).
     12개가 다 모이면 완성 카드. 새로 시작은 보호자 설정의 '깃발 줄 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.flags). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, rnd = U.rnd, T = JN.t;
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const ROT = { u: 0, r: 90, d: 180, l: 270 };
  const ORDER = ["l", "u", "d", "r"];   // 화살표 단추 줄 순서 (← ↑ ↓ →)
  const DATA = {
    stages: [
      { id: "p1", name: T("g.path.s1"), cols: 3, rows: 3, min: 2, max: 3, rocks: [0, 0], direct: true, trail: true, turn: false },
      { id: "p2", name: T("g.path.s2"), cols: 4, rows: 3, min: 2, max: 3, rocks: [0, 1], direct: false, trail: true, turn: false },
      { id: "p3", name: T("g.path.s3"), cols: 4, rows: 4, min: 3, max: 4, rocks: [2, 3], direct: false, trail: true, turn: true },
      { id: "p4", name: T("g.path.s4"), cols: 4, rows: 4, min: 4, max: 5, rocks: [2, 4], direct: false, trail: false, turn: true },
      { id: "p5", name: T("g.path.s5"), cols: 5, rows: 5, min: 5, max: 7, rocks: [4, 6], direct: false, trail: false, turn: true },
    ],
    questionsPerGame: 5, passScore: 4, timing: { stepMs: 430, okMs: 1300, backMs: 900 },
  };
  /* 깃발 12개 (정해진 순서): 깃발 색 12가지 × 모양 4가지(세모·제비꼬리·네모·둥근 끝) × 무늬 3가지(민무늬·줄·점).
     색만으로 구별하지 않게 모양과 무늬도 함께 바뀌어요. 다른 놀이 모음(꽃·구슬·우표·조약돌·이불·별·양말·숫자 기차·꿀단지·풍선·연·액자·보따리·열쇠·
     말풍선·조개·쿠키·등불·크레용·종이배·우산·단추…)과 겹치지 않게 '깃발'이에요. 길 찾기 놀이에 어울리는 길 깃발. 얼굴·글자 없음 */
  const FL_MAX = 12;
  const FL_COLORS = ["#E9827A", "#7FA8D8", "#F2CF5B", "#9CC97A", "#A493D2", "#F2A65E", "#6FB3A8", "#E59AB8", "#8EC5E8", "#C9D96A", "#B98A63", "#F0B49A"];
  const FL_SHAPES = [
    "M6 6 H34 L20 36 Z",                                          // 세모
    "M8 6 H32 V35 L20 26 L8 35 Z",                                // 제비꼬리
    "M8 6 H32 V29 Q32 32 29 32 H11 Q8 32 8 29 Z",                 // 네모
    "M7 6 H33 V20 Q33 35 20 35 Q7 35 7 20 Z",                     // 둥근 끝
  ];
  function flagBody(i) {
    const I = Art.INK || "#4A3F37", Wt = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = FL_COLORS[i % FL_MAX], sh = i % 4, pat = Math.floor(i / 4) % 3;
    let b = `<path d="${FL_SHAPES[sh]}" fill="${c}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>`;
    if (pat === 1) b += `<path d="M13.5 12.5 H26.5 M15 18 H25" stroke="${Wt}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`;   // 줄무늬
    if (pat === 2) b += `<circle cx="15.5" cy="12.5" r="2.1" fill="${Wt}" opacity=".9"/><circle cx="24.5" cy="12.5" r="2.1" fill="${Wt}" opacity=".9"/><circle cx="20" cy="19" r="2.1" fill="${Wt}" opacity=".9"/>`;   // 점무늬
    b += `<path d="M6 6 H34" stroke="${I}" stroke-width="2.4" stroke-linecap="round"/>`;   // 매단 끈 자리
    return b;
  }
  const flagSvg = (i) => `<svg viewBox="0 0 40 40" aria-hidden="true">${flagBody(i)}</svg>`;
  /* 깃발 줄 그림 (가로 300 × 세로 220): 종이 위에 늘어진 끈 두 줄, 줄마다 깃발 6개가 정해진 자리에 */
  function bannerSvg() {
    const C2 = Art.COLORS || {}, I = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="292" height="212" rx="16" fill="${C2.paper || "#FDF6E6"}" stroke="${I}" stroke-width="2.4"/>`;
    for (let row = 0; row < 2; row++) {
      const y0 = 26 + row * 98, sag = 26;
      b += `<path d="M14 ${y0} Q150 ${y0 + sag * 2} 286 ${y0}" fill="none" stroke="${I}" stroke-width="2" stroke-linecap="round"/>`;
      b += `<circle cx="14" cy="${y0}" r="3.4" fill="${I}"/><circle cx="286" cy="${y0}" r="3.4" fill="${I}"/>`;
      for (let k = 0; k < 6; k++) {
        const t = (k + 0.5) / 6, x = (1 - t) * (1 - t) * 14 + 2 * (1 - t) * t * 150 + t * t * 286, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
        const slope = 2 * (1 - t) * (sag * 2) - 2 * t * (sag * 2), ang = Math.atan2(slope, 272) * 180 / Math.PI;   // 끈 기울기를 따라 살짝 기울어요
        b += `<g transform="translate(${(x - 21).toFixed(1)} ${(y - 6.3).toFixed(1)}) rotate(${ang.toFixed(1)} 21 6.3) scale(1.05)">${flagBody(row * 6 + k)}</g>`;
      }
    }
    return `<svg viewBox="0 0 300 220" aria-hidden="true">${b}</svg>`;
  }
  const FL_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="fl-o" d="M7 7 H33 L20 35 Z"/><path class="fl-s" d="M5 7 H35"/></svg>`;
  /* ---------- 지도 만들기 ---------- */
  const inGrid = (st, x, y) => x >= 0 && y >= 0 && x < st.cols && y < st.rows;
  const cellKey = (x, y) => x + "," + y;
  /* 가장 짧은 길 (돌은 못 지나가요). 없으면 null */
  function shortest(st, rocks, from, to) {
    const prev = new Map([[cellKey(from[0], from[1]), null]]), q = [from];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === to[0] && y === to[1]) {
        const path = []; let k = cellKey(x, y);
        while (prev.get(k)) { const p = prev.get(k); path.unshift(p.d); k = p.k; }
        return path;
      }
      for (const d of ORDER) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], nk = cellKey(nx, ny);
        if (!inGrid(st, nx, ny) || rocks.has(nk) || prev.has(nk)) continue;
        prev.set(nk, { k: cellKey(x, y), d }); q.push([nx, ny]);
      }
    }
    return null;
  }
  const turns = (path) => path.reduce((n, d, i) => n + (i && d !== path[i - 1] ? 1 : 0), 0);
  function makeMap(st, avoid) {
    for (let t = 0; t < 400; t++) {
      const start = [rnd(st.cols), rnd(st.rows)], goal = [rnd(st.cols), rnd(st.rows)];
      const man = Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]);
      if (man < (st.rocks[1] ? Math.max(2, st.min - 2) : st.min) || man > st.max) continue;
      const rocks = new Set(), want = st.rocks[0] + rnd(st.rocks[1] - st.rocks[0] + 1);
      for (let r = 0; r < 40 && rocks.size < want; r++) {
        const x = rnd(st.cols), y = rnd(st.rows), k = cellKey(x, y);
        if ((x === start[0] && y === start[1]) || (x === goal[0] && y === goal[1])) continue;
        rocks.add(k);
      }
      const path = shortest(st, rocks, start, goal);
      if (!path || path.length < st.min || path.length > st.max) continue;
      if (st.turn && turns(path) < 1) continue;
      const sig = cellKey(start[0], start[1]) + ">" + cellKey(goal[0], goal[1]);
      if (sig === avoid && t < 200) continue;
      /* 돌 피해 가요 단계부터는 돌이 길을 정말 막고 있게: 돌을 다 치우면 더 짧아지는 지도만 (가끔은 그냥 둠) */
      if (st.rocks[0] > 0 && t < 300 && path.length === man && Math.random() < 0.7) continue;
      return { start, goal, rocks, path, sig };
    }
    /* 못 만들면 아주 쉬운 지도 (거의 일어나지 않아요) */
    const start = [0, st.rows - 1], goal = [Math.min(st.cols - 1, 2), st.rows - 1 - Math.min(st.rows - 1, 1)], rocks = new Set();
    return { start, goal, rocks, path: shortest(st, rocks, start, goal), sig: "" };
  }
  /* 화살표대로 걸어 보기: 막힌 칸 번호(bad), 도토리에 닿은 칸 번호(reach), 마지막 자리(end) */
  function walk(st, map, plan) {
    let x = map.start[0], y = map.start[1];
    const cells = [];
    for (let i = 0; i < plan.length; i++) {
      const nx = x + DIRS[plan[i]][0], ny = y + DIRS[plan[i]][1];
      if (!inGrid(st, nx, ny) || map.rocks.has(cellKey(nx, ny))) return { bad: i, reach: -1, end: [x, y], cells };
      x = nx; y = ny; cells.push([x, y]);
      if (x === map.goal[0] && y === map.goal[1]) return { bad: -1, reach: i, end: [x, y], cells };
    }
    return { bad: -1, reach: -1, end: [x, y], cells };
  }
  /* ---------- 그림 (코드로 그린 단순한 모양) ---------- */
  const INK = () => Art.INK || "#4A3F37";
  const arrowSvg = (d) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(${ROT[d]} 20 20)"><path d="M20 33 V10 M10 19 L20 8 L30 19" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  function acornSvg() {
    const I = INK();
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 18 Q11 34 20 36 Q29 34 29 18 Z" fill="#C98A4E" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M8 18 Q8 9 20 9 Q32 9 32 18 Z" fill="#8A6142" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M12 15 h16 M14 12 h12" stroke="#B48A63" stroke-width="1.4" stroke-linecap="round"/><path d="M20 9 Q21 4 25 3" fill="none" stroke="${I}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M15 22 Q15 29 18 32" fill="none" stroke="#FFFDF7" stroke-width="1.8" stroke-linecap="round" opacity=".6"/></svg>`;
  }
  function rockSvg(i) {
    const I = INK(), shapes = ["M6 30 Q4 18 13 12 Q20 6 28 11 Q36 16 34 28 Q33 34 20 34 Q8 34 6 30 Z", "M5 31 Q6 20 12 15 Q17 9 25 12 Q34 15 35 25 Q36 33 22 34 Q7 35 5 31 Z"];
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${shapes[i % 2]}" fill="#B8AFA4" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M12 20 Q15 15 21 15" fill="none" stroke="#FFFDF7" stroke-width="2" stroke-linecap="round" opacity=".55"/><path d="M24 27 q4 -1 6 -4" fill="none" stroke="${I}" stroke-width="1.4" stroke-linecap="round" opacity=".35"/></svg>`;
  }
  const squirrelSvg = () => (Art.profile ? Art.profile("다람쥐", { color: "honey", face: "웃음" }) : "");

  JN.registerGame({
    id: "길만들기", stages: DATA.stages,
    /* 걸음마다 조금씩 어렵게 (2026-12-02): 길이 한 칸씩 길어지고(2·4걸음) 돌이 하나 늘어요(3걸음, 돌 단계만). 지도 크기·단계 규칙은 그대로 */
    tune: (st, f) => {
      const k = Math.round(Math.max(0, Math.min(1, f || 0)) * 4), most = st.cols + st.rows - 2 + (st.rocks[1] ? 2 : 0);
      const add = (k >= 2 ? 1 : 0) + (k >= 4 ? 1 : 0);
      st.max = Math.min(most, st.max + add); st.min = Math.min(st.max, st.min + add);
      if (k >= 3 && st.rocks[1] > 0) st.rocks = [st.rocks[0] + 1, st.rocks[1] + 1];
      if (k >= 3 && !st.turn && !st.direct) st.turn = true;
      return st;
    },
    hintHelp: { always: T("g.path.hh.always"), button: T("g.path.hh.button"), none: T("g.path.hh.none") },
    parentNote: T("g.path.parentNote"),
    /* 보호자 설정의 '깃발 줄 비우기': 지우는 것은 이 아이의 깃발 수(mem.flags)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "flags", max: FL_MAX, label: T("g.path.reset.label"), sub: T("g.path.reset.sub"), button: T("g.path.reset.btn"), confirm: T("g.path.reset.confirm"), done: T("g.path.reset.done"), nowKey: "g.path.reset.now" },
    chart: { key: "first", label: T("g.path.chart"), unit: T("g.path.unit") },
    describe: (e) => T("g.path.describe", { total: e.total || DATA.questionsPerGame, n: e.first || 0, time: U.fmtTime(e.time) }),
    intro: (st) => T(st && st.direct ? "g.path.intro.direct" : "g.path.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("gm-board");
      /* 지도: 칸 + 돌 + 도토리 + 다람쥐 (모두 % 자리라 크기가 바뀌어도 그대로) */
      const map = h("div", { class: "gm-map", role: "img" });
      const trail = h("div", { class: "gm-trail", "aria-hidden": "true" });
      const squirrel = h("div", { class: "gm-sq", "aria-hidden": "true", svg: squirrelSvg() });
      const acorn = h("div", { class: "gm-acorn", "aria-hidden": "true", svg: acornSvg() });
      /* 화살표 줄 (미리 놓는 단계만) */
      const plan = h("div", { class: "gm-plan", "aria-live": "polite" });
      const tip = h("div", { class: "ss-tip gm-tip" });
      const pad = h("div", { class: "gm-pad" });
      const arrowBtn = {};
      for (const d of ORDER) {
        const b = h("button", { type: "button", class: "gm-arrow", "data-d": d, "aria-label": T("g.path.dir." + d), svg: arrowSvg(d) });
        U.onTap(b, () => press(d));
        pad.appendChild(b); arrowBtn[d] = b;
      }
      const undo = h("button", { type: "button", class: "jn-btn gm-undo", id: "gmUndo", "aria-label": T("g.path.undo.aria") }, T("g.path.undo"));
      const go = h("button", { type: "button", class: "jn-btn jn-btn--big gm-go", id: "gmGo" }, T("g.path.go"));
      U.onTap(undo, () => removeLast());
      U.onTap(go, () => run());
      const acts = h("div", { class: "gm-acts" }, undo, go);
      const ctrl = h("div", { class: "gm-ctrl" }, plan, pad, acts, tip);
      if (st.direct) { plan.hidden = true; acts.hidden = true; }
      board.append(map, ctrl);
      const prog = h("span", { class: "qprog" });
      /* 깃발 줄 (상태 칸): 깃발 그림 + n/12 */
      const flNow = () => Math.max(0, Math.min(FL_MAX, mem.flags | 0));
      const flTxt = h("span", { class: "gm-fl-n" }), flIcon = h("i", { class: "fl-i", "aria-hidden": "true", svg: FL_ICON });
      const flChip = h("span", { class: "gm-fl" }, flIcon, flTxt);
      const paintFL = () => { flTxt.textContent = flNow() + "/" + FL_MAX; flChip.setAttribute("aria-label", T("g.path.fl.aria", { n: flNow(), max: FL_MAX })); };
      paintFL(); ctx.status(h("span", { class: "gm-stat" }, prog, flChip));
      let flGot = 0, completed = false, doneCard = null;
      let missed = false, m = null, steps = [], qNo = 0, first = 0, mistakes = 0, hints = 0, runs = 0, missThis = 0, phase = "wait", ended = false, hinted = false, pos = [0, 0], dirNow = "r";
      const maxSlots = st.direct ? 0 : st.max + 2;
      /* 지금 해야 할 것: 다음 화살표(need) · 출발(go) · 지우기(undo) */
      function want() {
        if (!m || phase !== "plan") return { need: null, go: false, undo: false };
        if (st.direct) { const p = shortest(st, m.rocks, pos, m.goal); return { need: p && p.length ? p[0] : null, go: false, undo: false }; }
        const w = walk(st, m, steps);
        if (w.bad >= 0) return { need: null, go: false, undo: true };
        if (w.reach >= 0) return { need: null, go: true, undo: false };
        if (steps.length >= maxSlots) return { need: null, go: false, undo: true };
        const p = shortest(st, m.rocks, w.end, m.goal);
        return { need: p && p.length ? p[0] : null, go: false, undo: false };
      }
      const nudge = U.nudge(ctx, () => { const w = want(); return w.need ? arrowBtn[w.need] : w.go ? go : w.undo ? undo : null; });
      const pct = (v, n) => ((v + 0.5) / n * 100) + "%";
      function place(el, x, y) { el.style.left = pct(x, st.cols); el.style.top = pct(y, st.rows); }
      function paintMap() {
        map.textContent = "";
        map.style.setProperty("--gm-cols", st.cols); map.style.setProperty("--gm-rows", st.rows);
        for (let y = 0; y < st.rows; y++) for (let x = 0; x < st.cols; x++) {
          const c = h("span", { class: "gm-cell" + ((x + y) % 2 ? " alt" : "") });
          map.appendChild(c);
        }
        let i = 0;
        for (const k of m.rocks) { const [x, y] = k.split(",").map(Number); const r = h("span", { class: "gm-rock", "aria-hidden": "true", svg: rockSvg(i++) }); place(r, x, y); map.appendChild(r); }
        place(acorn, m.goal[0], m.goal[1]); acorn.classList.remove("got");
        map.append(trail, acorn, squirrel);
        map.setAttribute("aria-label", T("g.path.map.aria", { n: m.rocks.size }));
      }
      function setSq(x, y, d) {
        pos = [x, y]; if (d) dirNow = d;
        place(squirrel, x, y);
        squirrel.classList.toggle("flip", dirNow === "l");
      }
      function paintPlan(bad, now) {
        plan.textContent = "";
        /* 칸이 9개 이상이면 한 칸만 아랫줄로 떨어지지 않게 두 줄로 고르게 (5+4) */
        plan.classList.toggle("two", maxSlots >= 9); plan.style.setProperty("--gm-row", Math.ceil(maxSlots / 2));
        for (let i = 0; i < maxSlots; i++) {
          const d = steps[i];
          const s = h("span", { class: "gm-slot" + (d ? " on" : "") + (i === bad ? " bad" : "") + (i === now ? " now" : ""), svg: d ? arrowSvg(d) : "" });
          plan.appendChild(s);
        }
        plan.setAttribute("aria-label", steps.length ? T("g.path.plan.aria", { list: steps.map((d) => T("g.path.dir." + d)).join(", ") }) : T("g.path.plan.empty"));
        const full = steps.length >= maxSlots;
        for (const d of ORDER) arrowBtn[d].disabled = phase !== "plan" || (!st.direct && full);
        undo.disabled = phase !== "plan" || !steps.length;
        go.disabled = phase !== "plan" || !steps.length;
        paintTrail();
      }
      /* 지나갈 자리 점 (점 보이는 단계, 또는 힌트) */
      function paintTrail(cells) {
        trail.textContent = "";
        let list = cells;
        if (!list && st.trail && !st.direct && phase === "plan") { const w = walk(st, m, steps); list = w.cells; }
        if (!list) return;
        for (const [x, y] of list) { const dot = h("span", { class: "gm-dot" + (cells ? " hint" : "") }); place(dot, x, y); trail.appendChild(dot); }
      }
      function layout() {
        const W = board.clientWidth - 24, H = board.clientHeight - 24;
        const side = W > H * 1.15;
        board.classList.toggle("side", side);
        const ratio = st.cols / st.rows;
        let mw, mh;
        if (side) { const cw = Math.min(360, Math.max(250, W * 0.42)); mw = Math.min(W - cw - 24, H * ratio); }
        else { const ch = ctrl.offsetHeight || 230; mw = Math.min(W, (H - ch - 14) * ratio, 460); }
        mw = Math.max(150, mw); mh = mw / ratio;
        map.style.width = mw + "px"; map.style.height = mh + "px";
      }
      function next() {
        if (!ctx.alive() || ended) return;
        if (qNo >= DATA.questionsPerGame) return end();
        m = makeMap(st, m ? m.sig : ""); steps = []; missThis = 0; runs = 0; hinted = false;
        prog.textContent = (qNo + 1) + " / " + DATA.questionsPerGame;
        map.classList.remove("done");
        map.querySelectorAll(".pencil-mark").forEach((e) => e.remove());
        paintMap();
        setSq(m.start[0], m.start[1], m.goal[0] < m.start[0] ? "l" : "r");
        phase = "plan";
        paintPlan();
        tip.textContent = mode === "always" ? T("g.path.tip", { n: m.path.length }) : "";
        layout();
        ctx.say(T(st.direct ? "g.path.say.direct" : "g.path.say.ask"));
        nudge.arm();
      }
      function press(d) {
        if (phase !== "plan" || ended) return;
        if (st.direct) return stepDirect(d);
        if (steps.length >= maxSlots) return;
        if (missed) { missed = false; ctx.say(T("g.path.say.ask")); }   // 막힌 뒤 다시 놓기 시작하면 '막혔어요' 말을 지워요
        steps.push(d); ctx.sound("tap");
        paintPlan(); nudge.ok();
      }
      function removeLast() {
        if (phase !== "plan" || !steps.length) return;
        steps.pop(); ctx.sound("tap"); paintPlan(); nudge.arm();
      }
      /* 한 칸씩 바로 (1단계) */
      function stepDirect(d) {
        const nx = pos[0] + DIRS[d][0], ny = pos[1] + DIRS[d][1];
        if (!inGrid(st, nx, ny) || m.rocks.has(cellKey(nx, ny))) {
          mistakes++; missThis++; nudge.wrong(); bump(d);
          ctx.say(T(inGrid(st, nx, ny) ? "g.path.say.rock" : "g.path.say.edge"));
          return;
        }
        setSq(nx, ny, d === "l" || d === "r" ? d : null); ctx.sound("tap");
        if (nx === m.goal[0] && ny === m.goal[1]) return arrive();
        nudge.ok();
      }
      function bump(d) {
        squirrel.style.setProperty("--bx", DIRS[d][0] * 12 + "%"); squirrel.style.setProperty("--by", DIRS[d][1] * 12 + "%");
        squirrel.classList.remove("bump"); void squirrel.offsetWidth; squirrel.classList.add("bump");
        ctx.later(() => squirrel.classList.remove("bump"), 520);
      }
      /* 출발! 화살표대로 한 칸씩 */
      function run() {
        if (phase !== "plan" || !steps.length || ended) return;
        nudge.hide(); runs++;
        phase = "run"; paintPlan(-1, 0); paintTrail([]);
        const w = walk(st, m, steps);
        let i = 0;
        const tick = () => {
          if (!ctx.alive() || ended) return;
          if (i === w.bad) {   // 막혔어요: 처음 자리로, 막힌 화살표부터 뒤는 치워요
            bump(steps[i]); mistakes++; missThis++; nudge.wrong();
            const nx = pos[0] + DIRS[steps[i]][0], ny = pos[1] + DIRS[steps[i]][1];
            ctx.say(T(inGrid(st, nx, ny) ? "g.path.say.rock" : "g.path.say.edge"));
            paintPlan(i);
            const keep = i;
            ctx.later(() => back(keep), DATA.timing.backMs / JN.TIME_SCALE);
            return;
          }
          if (i >= steps.length) {   // 화살표가 모자라요: 화살표는 그대로, 처음 자리로
            mistakes++; missThis++; nudge.wrong();
            ctx.say(T("g.path.say.short"));
            ctx.later(() => back(steps.length), DATA.timing.backMs / JN.TIME_SCALE);
            return;
          }
          const d = steps[i];
          setSq(pos[0] + DIRS[d][0], pos[1] + DIRS[d][1], d === "l" || d === "r" ? d : null);
          paintPlan(-1, i);
          if (i === w.reach) { ctx.later(arrive, 260 / JN.TIME_SCALE); return; }
          i++;
          ctx.later(tick, DATA.timing.stepMs / JN.TIME_SCALE);
        };
        ctx.sound("tap");
        ctx.later(tick, 200 / JN.TIME_SCALE);
      }
      function back(keep) {
        if (!ctx.alive() || ended) return;
        steps = steps.slice(0, keep);
        squirrel.classList.add("hop");
        setSq(m.start[0], m.start[1], m.goal[0] < m.start[0] ? "l" : "r");
        ctx.later(() => squirrel.classList.remove("hop"), 400);
        phase = "plan"; missed = true; paintPlan();
        nudge.arm();
      }
      function arrive() {
        if (ended) return;
        phase = "wait"; qNo++; if (missThis === 0) first++;
        paintPlan(); nudge.ok(); nudge.hide();
        acorn.classList.add("got"); map.classList.add("done"); JN.markRight(acorn);
        ctx.sound("ok"); ctx.say(T("g.path.say.ok"));
        ctx.later(next, DATA.timing.okMs / JN.TIME_SCALE);
      }
      function end() {
        if (ended) return;
        ended = true; phase = "end";
        const time = ctx.timer.stop();
        nudge.stop(); paintPlan();
        const grew = addFlag(), n = flNow();
        const flLine = T(completed ? "g.path.fl.line.full" : grew ? "g.path.fl.line.got" : "g.path.fl.line.again", { n, max: FL_MAX });
        const fin = () => ctx.finish({ cleared: first >= DATA.passScore, time, mistakes, hints, metrics: { first, total: DATA.questionsPerGame },
          title: T("g.path.title", { n: DATA.questionsPerGame }), line: T("g.path.line", { n: first }) + " · " + flLine,
          bestKey: st.id, bestValue: first, higherBetter: true });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      function addFlag() {   // 깃발 줄에 깃발 하나 (12개가 다 모였으면 그대로)
        const n = flNow();
        if (n >= FL_MAX) return false;
        mem.flags = n + 1; ctx.saveMem(); flGot++; if (n + 1 >= FL_MAX) completed = true;
        paintFL(); flIcon.innerHTML = flagSvg(n); flIcon.classList.add("pop");
        ctx.later(() => { flIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 깃발 줄 완성 카드: 깃발 12개가 정해진 자리에 걸린 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "gmDoneOk" }, T("g.path.done.ok"));
        doneCard = h("div", { class: "dw-done gm-done", id: "gmDone", role: "group", "aria-label": T("g.path.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.path.done.title") }), h("div", { class: "gm-donebanner", "aria-hidden": "true", svg: bannerSvg() }), h("p", { text: T("g.path.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.path.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (phase !== "plan" || hinted || !m) return;
        hinted = true; hints++;
        /* 도토리까지 가는 길을 점으로 잠깐 (지금 놓인 화살표 끝이 아니라 처음 자리부터) */
        let x = m.start[0], y = m.start[1]; const cells = [];
        for (const d of m.path) { x += DIRS[d][0]; y += DIRS[d][1]; cells.push([x, y]); }
        paintTrail(cells);
        ctx.later(() => { if (phase === "plan") paintTrail(); }, 3200);
        tip.textContent = T("g.path.tip", { n: m.path.length });
      });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        destroy() { ended = true; nudge.stop(); },
        test: {
          state: () => { const w = want(); return { qNo, first, mistakes, phase, need: w.need, go: w.go, undo: w.undo, steps: steps.length, len: m ? m.path.length : 0,
            direct: !!st.direct, busy: phase !== "plan", nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(), pos: pos.slice(), runs,
            flags: flNow(), flGot, completed, card: !!(doneCard && doneCard.isConnected) }; },
          makeMap: (i) => { const s = DATA.stages[i], mm = makeMap(s); return { start: mm.start, goal: mm.goal, rocks: [...mm.rocks], path: mm.path, turns: turns(mm.path) }; },
          walk: (plan) => walk(st, m, plan),
        },
      };
    },
  });
})();
