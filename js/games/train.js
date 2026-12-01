/* 기차 길 안내 (규칙 놀이 방, 2026-12-01) — 갈림길을 눌러 길을 바꾸고, 기차를 깃발과 같은 역으로 보내요
   - 기획: 나오 통합기획안 보충판 '멀티태스킹 — 기차 길 안내(여러 길을 살펴 목적지 안내)'를 키즈 눈높이로. 새 캐릭터·새 그림 파일 없음(선로·역·기차는 코드로 그려요).
   - 단계: 갈림길 하나(역 2) → 갈림길 둘(역 3) → 갈림길 셋(역 4) → 달리는 기차(역 3, 기차가 움직이는 동안 바꾸기) → 달리는 기차 · 역 넷
   - 1~3단계는 길을 다 바꾼 뒤 '출발!'을 눌러요. 4~5단계는 기차가 스스로 천천히 출발하고, 기차가 아직 안 지나간 갈림길만 바꿀 수 있어요.
   - 역은 색 + 모양(동그라미·네모·세모·하트)이 같이 달라서 색을 몰라도 모양으로 찾을 수 있어요. 기차 깃발에 같은 색·모양이 있어요.
   - 한 판 = 기차 6대. 벌 없음: 다른 역에 가면 "다시 가 볼까?"만 하고 기차가 처음 자리로 돌아와요(갈림길은 그대로라 고쳐서 다시).
     달리는 단계에서 같은 기차로 두 번 막히면 그 기차는 '출발!'을 눌러 떠나요(서두르지 않아도 되게).
   - 역 우산 걸이(수집, 2026-12-01): 한 판(기차 6대)을 끝까지 하면 몇 대를 한 번에 보냈든 우산이 정해진 순서대로 하나씩 걸려요(무작위 아님, 12개).
     12개가 다 모이면 완성 카드. 새로 시작은 보호자 설정의 '우산 걸이 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.umbrellas). 점수·순위 없음.
   - 한 번에 맞게 보낸 기차가 4대 이상이면 다음 판은 한 단계 위. 점수·순위·반응 시간 저장 없음(한 번에 간 기차 수·걸린 시간만).
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 바꿔야 할 갈림길(다 맞으면 '출발!')을 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, rnd = U.rnd, T = JN.t;
  const W = 400, H = 240;   // 지도 크기 (SVG 좌표)
  /* 지도: start → 갈림길(sw: [위, 아래]) → 역(st: 역 번호). 역 번호 = 색·모양 번호 */
  const MAPS = {
    one: { start: [30, 120], nodes: { A: { x: 150, y: 120, sw: ["s0", "s1"] }, s0: { x: 350, y: 56, st: 0 }, s1: { x: 350, y: 184, st: 1 } }, first: "A" },
    two: { start: [30, 120], nodes: { A: { x: 112, y: 128, sw: ["B", "s2"] }, B: { x: 236, y: 76, sw: ["s0", "s1"] }, s0: { x: 350, y: 34, st: 0 }, s1: { x: 350, y: 118, st: 1 }, s2: { x: 350, y: 200, st: 2 } }, first: "A" },
    three: { start: [30, 120], nodes: { A: { x: 104, y: 120, sw: ["B", "C"] }, B: { x: 228, y: 62, sw: ["s0", "s1"] }, C: { x: 228, y: 178, sw: ["s2", "s3"] },
      s0: { x: 350, y: 28, st: 0 }, s1: { x: 350, y: 92, st: 1 }, s2: { x: 350, y: 148, st: 2 }, s3: { x: 350, y: 212, st: 3 } }, first: "A" },
  };
  const DATA = {
    stages: [
      { id: "one", name: T("g.train.s1"), map: "one", run: false, speed: 170 },
      { id: "two", name: T("g.train.s2"), map: "two", run: false, speed: 170 },
      { id: "three", name: T("g.train.s3"), map: "three", run: false, speed: 170 },
      { id: "run2", name: T("g.train.s4"), map: "two", run: true, speed: 46 },
      { id: "run3", name: T("g.train.s5"), map: "three", run: true, speed: 58 },
    ],
    trainsPerGame: 6, passScore: 4, timing: { okMs: 1300, backMs: 1500, autoGoMs: 1600 },
  };
  /* 우산 12개 (정해진 순서): 우산 색 12가지 + 무늬 4가지(줄·점·물결·반쪽). 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·숫자 기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·쿠키·등불·크레용·종이배…)과 겹치지 않게 '우산'이에요.
     역 승강장에 어울리는 그림. 얼굴·글자 없음 */
  const UM_MAX = 12;
  const UM_COLORS = ["#E9827A", "#7FA8D8", "#F2CF5B", "#9CC97A", "#A493D2", "#F2A65E", "#6FB3A8", "#E59AB8", "#8EC5E8", "#C9D96A", "#B98A63", "#F0B49A"];
  const UM_TOP = "M4 22 Q4 5 20 4 Q36 5 36 22 Q32 18 28 22 Q24 18 20 22 Q16 18 12 22 Q8 18 4 22 Z";   // 우산 덮개 (아래 가장자리는 물결)
  function umbrellaBody(i) {
    const INK = Art.INK || "#4A3F37", Wt = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = UM_COLORS[i % UM_MAX], pat = i % 4;
    let b = `<path d="M20 20 V37 Q20 42 16 42 Q13 42 13 39" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;   // 손잡이
    b += `<path d="${UM_TOP}" fill="${c}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>`;                               // 덮개
    const marks = [
      `<path d="M20 5 Q14 10 12 21 M20 5 Q26 10 28 21" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`,             // 줄
      `<circle cx="13" cy="15" r="1.6" fill="${Wt}"/><circle cx="20" cy="11" r="1.6" fill="${Wt}"/><circle cx="27" cy="15" r="1.6" fill="${Wt}"/>`,     // 점
      `<path d="M7.5 15 Q11 12.5 14 15 T20.5 15 T27 15 T32.5 15" fill="none" stroke="${Wt}" stroke-width="1.8" stroke-linecap="round"/>`,                // 물결
      `<path d="M20 5 Q14 10 12 21 Q16 18 20 21 Z M20 5 Q26 10 28 21 Q32 18 36 21.5 Q35 7 20 5 Z" fill="${Wt}" opacity=".75"/>`,                       // 반쪽
    ];
    b += marks[pat];
    b += `<circle cx="20" cy="3" r="1.7" fill="${INK}"/>`;   // 꼭지
    return b;
  }
  const umbrellaSvg = (i) => `<svg viewBox="0 0 40 44" aria-hidden="true">${umbrellaBody(i)}</svg>`;
  /* 우산 걸이 그림 (가로 300 × 세로 220): 승강장 지붕 아래 걸이 두 줄에 6개씩 정해진 자리 */
  function rackSvg() {
    const C2 = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="292" height="212" rx="16" fill="${C2.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<path d="M14 28 L40 12 H260 L286 28 Z" fill="${C2.sky || "#82ADD3"}" opacity=".55" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;   // 승강장 지붕
    for (let r = 0; r < 2; r++) {
      const y = 46 + r * 88;
      b += `<path d="M18 ${y} H282" stroke="#B98A63" stroke-width="5" stroke-linecap="round"/>`;   // 나무 걸이
    }
    b += `<path d="M14 202 H286" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>`;   // 승강장 바닥
    for (let i = 0; i < UM_MAX; i++) {
      const col = i % 6, row = Math.floor(i / 6), x = 22 + col * 44, y = 50 + row * 88;
      b += `<path d="M${x + 22} ${y - 4} V${y + 3}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;   // 걸이 끈
      b += `<g transform="translate(${x} ${y}) scale(1.1)">${umbrellaBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 300 220" aria-hidden="true">${b}</svg>`;
  }
  const UM_ICON = `<svg viewBox="0 0 40 44" aria-hidden="true"><path class="um-h" d="M20 20 V37 Q20 42 16 42 Q13 42 13 39"/><path class="um-o" d="${UM_TOP}"/></svg>`;
  /* 역 색과 모양: 색만으로 구별하지 않게 모양을 늘 같이 (0 동그라미 · 1 네모 · 2 세모 · 3 하트) */
  const ST_COLORS = ["#DD7550", "#7FAAD0", "#F0B23A", "#93C08A"];
  const ST_NAMES = () => T("g.train.names");
  function shapeSvg(k, cx, cy, r, fill, stroke) {
    const sw = `stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"`;
    if (k === 0) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${sw}/>`;
    if (k === 1) return `<rect x="${cx - r * 0.9}" y="${cy - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="${r * 0.2}" fill="${fill}" ${sw}/>`;
    if (k === 2) return `<path d="M${cx} ${cy - r * 1.05} L${cx + r * 1.08} ${cy + r * 0.82} H${cx - r * 1.08} Z" fill="${fill}" ${sw}/>`;
    return `<path d="M${cx} ${cy + r * 0.95} C${cx - r * 1.5} ${cy - r * 0.1} ${cx - r * 0.75} ${cy - r * 1.35} ${cx} ${cy - r * 0.45} C${cx + r * 0.75} ${cy - r * 1.35} ${cx + r * 1.5} ${cy - r * 0.1} ${cx} ${cy + r * 0.95} Z" fill="${fill}" ${sw}/>`;
  }
  /* 두 점 사이 선로 곡선 (가로로 나갔다 가로로 들어가는 부드러운 S자) */
  function curve(P, Q) { const dx = (Q[0] - P[0]) / 2; return [P, [P[0] + dx, P[1]], [Q[0] - dx, Q[1]], Q]; }
  const bz = (c, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i]); };
  function samples(c) {   // 곡선을 잘게 나눈 점 + 이어지는 길이
    const pts = []; let len = 0;
    for (let i = 0; i <= 30; i++) { const p = bz(c, i / 30); if (pts.length) { const q = pts[pts.length - 1]; len += Math.hypot(p[0] - q.p[0], p[1] - q.p[1]); } pts.push({ p, d: len }); }
    return { pts, len };
  }
  const pathD = (c) => `M${c[0][0]} ${c[0][1]} C${c[1][0]} ${c[1][1]} ${c[2][0]} ${c[2][1]} ${c[3][0]} ${c[3][1]}`;
  /* 기차 그림 (가운데가 0,0 · 오른쪽으로 감): 기관차 + 깃발(역과 같은 색·모양) */
  function trainSvg(k) {
    const INK = Art.INK || "#4A3F37", c = ST_COLORS[k], W2 = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    let b = `<path d="M-6 -27 V-12" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
    b += `<path d="M-6 -27 H12 L8 -22 L12 -17 H-6 Z" fill="${W2}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;   // 깃발
    b += shapeSvg(k, 2.5, -22, 3.6, c, INK);
    b += `<rect x="-20" y="-14" width="15" height="17" rx="3" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;   // 운전칸
    b += `<rect x="-17" y="-11" width="9" height="7" rx="1.5" fill="#EAF3FA" stroke="${INK}" stroke-width="1.4"/>`;
    b += `<rect x="-6" y="-6" width="26" height="11" rx="3" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;    // 몸통
    b += `<rect x="11" y="-13" width="5" height="8" rx="1" fill="#6B5D52" stroke="${INK}" stroke-width="1.4"/>`;                          // 굴뚝
    b += [-14, 0, 13].map((x) => `<circle cx="${x}" cy="7" r="4.4" fill="#6B5D52" stroke="${INK}" stroke-width="1.6"/><circle cx="${x}" cy="7" r="1.4" fill="${W2}"/>`).join("");
    return b;
  }

  JN.registerGame({
    id: "기차길", stages: DATA.stages,
    /* 걸음마다 조금씩 어렵게 (2026-12-01): 멈춘 기차 단계는 갈림길을 바꿔야 하는 기차가 늘고(5걸음째는 거의 늘),
       갈림길이 둘 이상이면 4걸음째부터 두 개를 바꿔야 하는 역이 자주 나와요. 달리는 단계는 기차가 걸음마다 조금씩 빨라져요(5걸음째 약 1.3배) */
    tune: (st, f) => {
      f = Math.max(0, Math.min(1, f || 0));
      if (st.run) return Object.assign(st, { speed: Math.round(st.speed * (1 + 0.3 * f)) });
      return Object.assign(st, { flipChance: 0.75 + 0.23 * f, want: f >= 0.75 && st.map !== "one" ? 2 : 1 });
    },
    hintHelp: { always: T("g.train.hh.always"), button: T("g.train.hh.button"), none: T("g.train.hh.none") },
    parentNote: T("g.train.parentNote"),
    /* 보호자 설정의 '우산 걸이 비우기': 지우는 것은 이 아이의 우산 수(mem.umbrellas)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "umbrellas", max: UM_MAX, label: T("g.train.reset.label"), sub: T("g.train.reset.sub"), button: T("g.train.reset.btn"), confirm: T("g.train.reset.confirm"), done: T("g.train.reset.done"), nowKey: "g.train.reset.now" },
    chart: { key: "first", label: T("g.train.chart"), unit: T("g.train.unit") },
    describe: (e) => T("g.train.describe", { total: e.total || DATA.trainsPerGame, n: e.first || 0, time: U.fmtTime(e.time) }),
    intro: (st) => T(st && st.run ? "g.train.intro.run" : "g.train.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, M = MAPS[st.map], mem = ctx.mem;
      const INK = Art.INK || "#4A3F37", C2 = Art.COLORS || {};
      board.classList.add("kc-board");
      const wrap = h("div", { class: "kc-wrap" });
      const go = h("button", { type: "button", class: "jn-btn jn-btn--big kc-go", id: "kcGo" }, T("g.train.go"));
      board.append(wrap, go);
      const N = M.nodes, swIds = Object.keys(N).filter((k) => N[k].sw), stIds = Object.keys(N).filter((k) => N[k].st != null);
      const dir = {};   // 갈림길 방향: 0 위 · 1 아래 (판 안에서는 기차가 바뀌어도 그대로 남아요)
      swIds.forEach((k) => { dir[k] = rnd(2); });
      /* 선로 조각: from → to 곡선 (start → 첫 갈림길, 갈림길 → 두 갈래) */
      const pos = (k) => k === "start" ? M.start : [N[k].x, N[k].y];
      const edges = {};   // "from>to" → { c, s }
      const endPos = (k) => N[k] && N[k].st != null ? [N[k].x - 30, N[k].y + 6] : pos(k);   // 역은 승강장 앞에서 멈춰요
      const addEdge = (a, b) => { const c = curve(pos(a), endPos(b)); edges[a + ">" + b] = { c, s: samples(c) }; };
      addEdge("start", M.first);
      swIds.forEach((k) => N[k].sw.forEach((t) => addEdge(k, t)));
      /* 그림: 바탕(풀밭) · 선로(침목 + 레일) · 역 · 기차. 갈림길이 가리키지 않는 갈래는 흐리게 */
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "kc-map"); svg.setAttribute("aria-hidden", "true");
      let bg = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="18" fill="${C2.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2" opacity=".9"/>`;
      bg += `<path d="M30 226 q8 -8 16 0 M300 18 q8 -8 16 0 M170 222 q7 -7 14 0" fill="none" stroke="${C2.sprout || "#A8C870"}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`;
      let tracks = `<g class="kc-hint" id="kcHintPath"></g>`;
      for (const key of Object.keys(edges)) {
        const d = pathD(edges[key].c), from = key.split(">")[0], to = key.split(">")[1];
        tracks += `<g class="kc-edge" data-from="${from}" data-to="${to}"><path d="${d}" class="kc-tie" fill="none" stroke="#B98A63" stroke-width="13" stroke-dasharray="3 6"/>` +
          `<path d="${d}" class="kc-rail" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/></g>`;
      }
      let stations = "";
      for (const k of stIds) {
        const n = N[k], c = ST_COLORS[n.st];
        stations += `<g class="kc-st" data-st="${n.st}" transform="translate(${n.x} ${n.y}) scale(1.3)">` +
          `<path d="M-6 -15 L10 -27 L26 -15 Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
          `<rect x="-3" y="-15" width="26" height="24" rx="3" fill="${C2.white || "#FFFDF7"}" stroke="${INK}" stroke-width="2"/>` +
          shapeSvg(n.st, 10, -3, 6.6, c, INK) + `<path d="M-14 12 H30" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>`;
      }
      svg.innerHTML = bg + tracks + `<g class="kc-start"><path d="M18 100 h22 a6 6 0 0 1 6 6 v28 h-34 v-28 a6 6 0 0 1 6 -6z" fill="#C9B79C" stroke="${INK}" stroke-width="2"/><path d="M20 134 v-16 a9 9 0 0 1 18 0 v16" fill="#6B5D52" opacity=".55"/></g>` +
        stations + `<g class="kc-train" id="kcTrain"></g>`;
      wrap.appendChild(svg);
      const trainG = svg.querySelector("#kcTrain"), hintG = svg.querySelector("#kcHintPath");
      /* 역 위 투명 칸 (정답 연필 동그라미가 그려질 자리) */
      const stBox = {};
      for (const k of stIds) {
        const n = N[k], el = h("span", { class: "kc-stbox", "aria-hidden": "true" });
        el.style.left = ((n.x + 10) / W * 100) + "%"; el.style.top = ((n.y - 5) / H * 100) + "%";
        wrap.appendChild(el); stBox[n.st] = el;
      }
      /* 갈림길 단추: 누르면 위 ↔ 아래 */
      const swBtn = {};
      for (const k of swIds) {
        const n = N[k], b = h("button", { type: "button", class: "kc-sw", "data-sw": k });
        b.style.left = (n.x / W * 100) + "%"; b.style.top = (n.y / H * 100) + "%";
        b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="kc-arrow" d="M9 20 H22 M22 20 L31 11 M31 11 h-8 M31 11 v8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        U.onTap(b, () => flip(k));
        wrap.appendChild(b); swBtn[k] = b;
      }
      const prog = h("span", { class: "qprog" });
      /* 역 우산 걸이 (상태 칸): 우산 그림 + n/12 */
      const umNow = () => Math.max(0, Math.min(UM_MAX, mem.umbrellas | 0));
      const umTxt = h("span", { class: "kc-um-n" }), umIcon = h("i", { class: "um-i", "aria-hidden": "true", svg: UM_ICON });
      const umChip = h("span", { class: "kc-um" }, umIcon, umTxt);
      const paintUM = () => { umTxt.textContent = umNow() + "/" + UM_MAX; umChip.setAttribute("aria-label", T("g.train.um.aria", { n: umNow(), max: UM_MAX })); };
      paintUM(); ctx.status(h("span", { class: "kc-stat" }, prog, umChip));
      let umGot = 0, completed = false, doneCard = null;
      let target = 0, tNo = 0, first = 0, mistakes = 0, hints = 0, triesThis = 0, phase = "wait", ended = false, hinted = false;
      let tr = null;   // 달리는 기차: { at, edge, d }
      const passed = new Set();
      const nudge = U.nudge(ctx, () => {
        if (phase !== "wait" && phase !== "run") return null;
        const k = needFlip()[0];
        if (k) return swBtn[k];
        return phase === "wait" && !go.hidden ? go : null;
      });
      /* 목표 역까지 가는 길에서 각 갈림길이 어느 쪽이어야 하는지 */
      function routeTo(stNo) {
        const want = {}, path = ["start"];
        const find = (k) => { if (N[k].st != null) return N[k].st === stNo; for (let i = 0; i < 2; i++) { if (find(N[k].sw[i])) { want[k] = i; return true; } } return false; };
        find(M.first);
        let k = M.first; path.push(k);
        while (N[k].sw) { k = N[k].sw[want[k]]; path.push(k); }
        return { want, path };
      }
      const needFlip = () => { const w = routeTo(target).want; return Object.keys(w).filter((k) => dir[k] !== w[k] && !passed.has(k)); };
      function paintTracks() {
        svg.querySelectorAll(".kc-edge").forEach((g) => {
          const f = g.dataset.from, t = g.dataset.to;
          g.classList.toggle("off", !!(N[f] && N[f].sw) && N[f].sw[dir[f]] !== t);
        });
        for (const k of swIds) {
          const b = swBtn[k];
          b.classList.toggle("down", dir[k] === 1);
          b.classList.toggle("passed", passed.has(k));
          b.disabled = passed.has(k) || phase === "move" || phase === "end";
          b.setAttribute("aria-label", T(dir[k] ? "g.train.sw.down" : "g.train.sw.up"));
        }
      }
      function paintHint(on) {
        hintG.innerHTML = "";
        if (!on) return;
        const p = routeTo(target).path;
        let s = "";
        for (let i = 0; i + 1 < p.length; i++) s += `<path d="${pathD(edges[p[i] + ">" + p[i + 1]].c)}" fill="none" stroke="${ST_COLORS[target]}" stroke-width="20" stroke-linecap="round" opacity=".35"/>`;
        hintG.innerHTML = s;
      }
      function flip(k) {
        if (ended || passed.has(k) || !(phase === "wait" || phase === "run")) return;
        dir[k] = 1 - dir[k];
        ctx.sound("tap");
        paintTracks();
        nudge.arm();
      }
      function placeTrain(x, y, a) { trainG.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(1.25)`); }
      function newTrain(again) {
        if (!ctx.alive() || ended) return;
        if (!again) {
          if (tNo >= DATA.trainsPerGame) return end();
          tNo++; triesThis = 0; hinted = false;
          /* 다음 목표 역: 바로 전과 다른 역. 1~3단계는 갈림길을 한 번은 바꿔야 가는 일이 많게(4번에 3번쯤 → 걸음이 오르면 거의 늘,
             갈림길이 둘 이상인 지도는 4걸음째부터 두 번 바꿔야 하는 역을 더 자주) */
          let tries = 0;
          do { target = pick(stIds.map((k) => N[k].st).filter((v) => v !== target || stIds.length < 2)); tries++; }
          while (!st.run && tries < 16 && needFlip().length < (st.want || 1) && Math.random() < (st.flipChance || 0.75));
          trainG.innerHTML = trainSvg(target);
          prog.textContent = tNo + " / " + DATA.trainsPerGame;
          Object.values(stBox).forEach((e) => { e.textContent = ""; });
        }
        passed.clear();
        tr = { at: "start", key: "start>" + M.first, d: 0 };
        placeTrain(M.start[0] + 8, M.start[1], 0);
        trainG.classList.remove("gone");
        paintHint(mode === "always");
        const waitGo = !st.run || triesThis >= 2;
        phase = "wait"; go.hidden = !waitGo;
        paintTracks();
        ctx.say(T(waitGo ? "g.train.say.ask" : "g.train.say.run", { name: ST_NAMES()[target] }));
        if (!waitGo) { phase = "run"; ctx.later(() => { if (phase === "run" && !ended) depart(true); }, Math.max(JN.ms(DATA.timing.autoGoMs), 30)); }
        nudge.arm();
      }
      function depart(running) {
        if (ended || !(phase === "wait" || phase === "run") || !tr) return;
        nudge.hide();
        phase = running ? "run" : "move"; go.hidden = true;
        paintTracks();
        ctx.sound("tap");
        tick();
      }
      const STEP_MS = 33;
      function tick() {
        if (!ctx.alive() || ended || !tr) return;
        const e = edges[tr.key];
        tr.d += st.speed * JN.TIME_SCALE * STEP_MS / 1000;
        if (tr.d >= e.s.len) {
          const to = tr.key.split(">")[1];
          if (N[to].sw) {   // 갈림길에 닿았어요: 지금 방향으로 가고, 이 갈림길은 이제 못 바꿔요
            passed.add(to);
            tr.d -= e.s.len; tr.key = to + ">" + N[to].sw[dir[to]];
            paintTracks();
          } else return arrive(N[to].st);
        }
        const s = edges[tr.key].s, pts = s.pts;
        let i = 1; while (i < pts.length - 1 && pts[i].d < tr.d) i++;
        const a = pts[i - 1], b = pts[i], f = b.d > a.d ? Math.min(1, (tr.d - a.d) / (b.d - a.d)) : 0;
        const x = a.p[0] + (b.p[0] - a.p[0]) * f, y = a.p[1] + (b.p[1] - a.p[1]) * f;
        placeTrain(x, y, Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0]) * 180 / Math.PI * 0.6);
        ctx.later(tick, STEP_MS);
      }
      function arrive(stNo) {
        tr = null; phase = "arrived";
        paintTracks();
        if (stNo === target) {
          if (triesThis === 0) first++;
          nudge.ok(); ctx.sound("ok");
          JN.markRight(stBox[stNo]);
          ctx.say(pick(T("g.train.say.ok")));
          ctx.later(() => { trainG.classList.add("gone"); ctx.later(() => newTrain(false), 250); }, DATA.timing.okMs / JN.TIME_SCALE);
        } else {
          mistakes++; triesThis++; nudge.wrong();
          ctx.say(T("g.train.say.miss", { name: ST_NAMES()[stNo] }));
          ctx.later(() => { trainG.classList.add("gone"); ctx.later(() => newTrain(true), 250); }, DATA.timing.backMs / JN.TIME_SCALE);
        }
      }
      function end() {
        if (ended) return;
        ended = true; phase = "end"; go.hidden = true;
        const time = ctx.timer.stop();
        nudge.stop(); paintTracks();
        const grew = addUmbrella(), n = umNow();
        const umLine = T(completed ? "g.train.um.line.full" : grew ? "g.train.um.line.got" : "g.train.um.line.again", { n, max: UM_MAX });
        const fin = () => ctx.finish({ cleared: first >= DATA.passScore, time, mistakes, hints, metrics: { first, total: DATA.trainsPerGame },
          title: T("g.train.title", { n: DATA.trainsPerGame }), line: T("g.train.line", { n: first }) + " · " + umLine,
          bestKey: st.id, bestValue: first, higherBetter: true });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      function addUmbrella() {   // 걸이에 우산 하나 (12개가 다 모였으면 그대로)
        const n = umNow();
        if (n >= UM_MAX) return false;
        mem.umbrellas = n + 1; ctx.saveMem(); umGot++; if (n + 1 >= UM_MAX) completed = true;
        paintUM(); umIcon.innerHTML = umbrellaSvg(n); umIcon.classList.add("pop");
        ctx.later(() => { umIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 우산 걸이 완성 카드: 우산 12개가 정해진 자리에 걸린 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "kcDoneOk" }, T("g.train.done.ok"));
        doneCard = h("div", { class: "dw-done kc-done", id: "kcDone", role: "group", "aria-label": T("g.train.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.train.done.title") }), h("div", { class: "kc-donerack", "aria-hidden": "true", svg: rackSvg() }), h("p", { text: T("g.train.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.train.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      U.onTap(go, () => depart(false));
      function layout() {
        const bw = board.clientWidth - 24, bh = board.clientHeight - 24 - 72;
        const w = Math.max(240, Math.min(bw, bh * W / H, 760));
        wrap.style.width = w + "px"; wrap.style.height = (w * H / W) + "px";
        const s = Math.round(Math.max(56, Math.min(72, w * 0.13)));
        Object.values(swBtn).forEach((b) => { b.style.width = b.style.height = s + "px"; });
      }
      ctx.hint(mode === "button", () => {
        if (hinted || !(phase === "wait" || phase === "run")) return;
        hinted = true; hints++;
        paintHint(true);
        ctx.later(() => { if (mode !== "always") paintHint(false); }, Math.max(JN.ms(3000), 40));
      });
      return {
        start() { ctx.timer.start(); layout(); newTrain(false); },
        resize: layout,
        destroy() { ended = true; nudge.stop(); },
        test: {
          state: () => ({ phase, tNo, first, mistakes, hints, target, need: needFlip(), dir: Object.assign({}, dir), passed: [...passed], go: !go.hidden, run: !!st.run,
            route: routeTo(target).path, umbrellas: umNow(), umGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          routeTo: (k) => routeTo(k),
        },
      };
    },
  });
})();
