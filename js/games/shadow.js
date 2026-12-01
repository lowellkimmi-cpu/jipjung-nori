/* 그림자 찾기 (비교 놀이 방, 2026-11-29) — 보기 그림과 똑같은 그림자를 골라요
   - 그림은 모두 art.js 의 과일·동물·탈것·곤충 그림과 그 그림자(Art.silhouette)만 써요. 새 그림 파일 없음.
   - 단계: 그림자 2개(다른 무리) → 3개 → 4개(같은 무리) → 4개(좌우 뒤집힌 그림자 섞임) → 6개(뒤집힘 + 두 개 그림자 섞임)
   - 벌 없음: 다른 그림자를 고르면 그 카드만 흐려지고 맞는 그림자에 연필 동그라미, 다음 문제로 넘어가요.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 맞는 그림자를 가리켜요.
   - 등불 줄(수집, 2026-11-30): 한 판(8문제)을 끝까지 하면 몇 개를 찾았든 등불이 정해진 순서대로 하나씩 걸려요(무작위 아님, 12개).
     12개가 다 걸리면 완성 카드. 새로 시작은 보호자 설정의 '등불 줄 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.lanterns). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, shuffle = U.shuffle, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  /* 그림 무리 (그림자가 서로 잘 구별되는 것만: 꽃등에는 그림자가 흐릿해 뺐어요) */
  const POOL = {
    fruit: Art.FRUITS.slice(),
    animal: Art.ANIMALS.slice(),
    vehicle: Art.VEHICLES.slice(),
    insect: Art.INSECTS.filter((k) => k !== "꽃등에"),
  };
  const TOO_CLOSE = [["사과", "귤"]];   // 그림자가 너무 닮아 한 문제에 같이 안 나와요
  /* 좌우로 뒤집으면 확실히 달라 보이는 것만 (버스·자전거는 뒤집어도 거의 같아요, 과일·곤충은 거의 좌우 같음) */
  const MIRRORABLE = { animal: Art.ANIMALS.slice(), vehicle: ["자동차", "기차", "비행기", "배"] };
  const DATA = {
    stages: [
      { id: "w2", name: T("g.shadow.w2"), choices: 2, same: 0, mirror: false, twin: false, tip: T("g.shadow.tip.far") },
      { id: "w3", name: T("g.shadow.w3"), choices: 3, same: 1, mirror: false, twin: false, tip: T("g.shadow.tip.far") },
      { id: "w4", name: T("g.shadow.w4"), choices: 4, same: 3, mirror: false, twin: false, tip: T("g.shadow.tip.same") },
      { id: "m4", name: T("g.shadow.m4"), choices: 4, same: 2, mirror: true, twin: false, tip: T("g.shadow.tip.dir") },
      { id: "m6", name: T("g.shadow.m6"), choices: 6, same: 3, mirror: true, twin: true, tip: T("g.shadow.tip.mirror") },
    ],
    questionsPerGame: 8, passScore: 6, timing: { okMs: 1100, showAnswerMs: 2200 },
  };
  /* 등불 줄 12개 (정해진 순서): 모양 4가지(둥근·길쭉한·네모·물방울) × 종이 색 3가지. 색만으로 구별하지 않게 모양도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·쿠키·책장·카드첩…)과 겹치지 않게 '등불'이에요.
     그림자 놀이와 어울리게 빛을 내는 종이 등불. 얼굴·글자 없음 */
  const LN_MAX = 12;
  const LN_COLORS = ["#F2B872", "#E89A8E", "#F4D879"];
  function lanternBody(i) {
    const INK = Art.INK || "#4A3F37", W = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = LN_COLORS[Math.floor(i / 4) % 3], shape = i % 4;
    const shapes = [
      "M30 14 C46 14 52 24 52 33 C52 42 46 51 30 51 C14 51 8 42 8 33 C8 24 14 14 30 14 Z",            // 둥근
      "M30 12 C41 12 45 22 45 32 C45 43 41 53 30 53 C19 53 15 43 15 32 C15 22 19 12 30 12 Z",          // 길쭉한
      "M14 15 H46 Q49 15 49 18 V48 Q49 51 46 51 H14 Q11 51 11 48 V18 Q11 15 14 15 Z",                  // 네모
      "M30 12 C38 20 49 28 49 38 C49 46 41 52 30 52 C19 52 11 46 11 38 C11 28 22 20 30 12 Z",          // 물방울
    ];
    const ribs = [
      "M30 15 V50 M20 17 Q15 33 20 49 M40 17 Q45 33 40 49",
      "M30 13 V52 M23 15 Q19 32 23 51 M37 15 Q41 32 37 51",
      "M11 26 H49 M11 37 H49",
      "M30 16 V51 M22 26 Q18 39 23 50 M38 26 Q42 39 37 50",
    ];
    let b = `<path d="M30 3 V10" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    b += `<path d="M30 9 C44 9 54 18 54 30 C54 43 44 55 30 55 C16 55 6 43 6 30 C6 18 16 9 30 9 Z" fill="${W}" opacity=".45"/>`;   // 은은한 빛
    b += `<path d="${shapes[shape]}" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
    b += `<path d="${ribs[shape]}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>`;
    b += `<rect x="23" y="9" width="14" height="5" rx="1.5" fill="${INK}"/><rect x="24" y="51" width="12" height="4" rx="1.5" fill="${INK}"/>`;
    b += `<path d="M30 55 V59" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    return b;
  }
  const lanternSvg = (i) => `<svg viewBox="0 0 60 62" aria-hidden="true">${lanternBody(i)}</svg>`;
  /* 등불 줄 그림 (가로 260 × 세로 220): 줄 3개에 등불 4개씩 정해진 자리 */
  function stringSvg() {
    const C = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="252" height="212" rx="16" fill="${C.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2.4"/>`;
    for (let r = 0; r < 3; r++) {
      const y = 14 + r * 68;
      b += `<path d="M10 ${y} Q130 ${y + 16} 250 ${y}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    for (let i = 0; i < LN_MAX; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 22 + col * 56, y = 14 + row * 68 + (col === 1 || col === 2 ? 9 : 5);
      b += `<g transform="translate(${x} ${y}) scale(.82)">${lanternBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 260 220" aria-hidden="true">${b}</svg>`;
  }
  const LN_ICON = `<svg viewBox="0 0 60 62" aria-hidden="true"><path class="ln-o" d="M30 14 C46 14 52 24 52 33 C52 42 46 51 30 51 C14 51 8 42 8 33 C8 24 14 14 30 14 Z"/><path class="ln-r" d="M30 15 V50 M20 17 Q15 33 20 49 M40 17 Q45 33 40 49"/><rect class="ln-c" x="23" y="9" width="14" height="5" rx="1.5"/><rect class="ln-c" x="24" y="51" width="12" height="4" rx="1.5"/></svg>`;

  const key = (c) => c.type + ":" + c.kind + ":" + (c.flip ? 1 : 0) + ":" + (c.count || 1);
  const close = (a, b) => TOO_CLOSE.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
  /* 그림 옵션: 동물은 기본 왼쪽, 탈것은 기본 오른쪽을 봐요. flip = 반대쪽 */
  function opts(c, extra) {
    const o = Object.assign({}, extra);
    if (c.flip) o.dir = c.type === "vehicle" ? "left" : "right";
    if (c.count > 1) o.count = c.count;
    return o;
  }
  const pictureSvg = (c) => Art[c.type](c.kind, opts(c, { label: c.kind }));
  const shadowSvg = (c) => Art.silhouette(c.type, c.kind, opts(c, {}));

  function makeProblem(st) {
    for (let tries = 0; tries < 60; tries++) {
      const types = st.mirror ? Object.keys(MIRRORABLE) : Object.keys(POOL);
      const type = pick(types);
      const kind = pick(st.mirror ? MIRRORABLE[type] : POOL[type]);
      const t = { type, kind, flip: false, count: 1 };
      const wrongs = [], seen = new Set([key(t)]);
      const add = (c) => { const k = key(c); if (seen.has(k) || wrongs.length >= st.choices - 1) return false;
        if (c.kind !== kind && (close(c.kind, kind) || wrongs.some((w) => w.kind !== kind && close(w.kind, c.kind)))) return false;
        seen.add(k); wrongs.push(c); return true; };
      if (st.mirror) add({ type, kind, flip: true, count: 1 });              // 좌우가 뒤집힌 그림자
      if (st.twin) add({ type, kind, flip: false, count: 2 });               // 같은 그림이 두 개인 그림자
      const sameKinds = shuffle(POOL[type].filter((k) => k !== kind));
      for (let i = 0, n = 0; i < sameKinds.length && n < st.same; i++) if (add({ type, kind: sameKinds[i], flip: false, count: 1 })) n++;
      const others = shuffle(Object.keys(POOL).filter((x) => x !== type));
      for (let guard = 0; wrongs.length < st.choices - 1 && guard < 40; guard++) {
        const ot = others[guard % others.length];
        add({ type: ot, kind: pick(POOL[ot]), flip: false, count: 1 });
      }
      for (let i = 0; wrongs.length < st.choices - 1 && i < sameKinds.length; i++) add({ type, kind: sameKinds[i], flip: false, count: 1 });
      if (wrongs.length < st.choices - 1) continue;
      const cands = shuffle([t, ...wrongs]);
      return { target: t, cands, answer: cands.indexOf(t) };
    }
    throw new Error("문제를 만들지 못했어요");
  }

  JN.registerGame({
    id: "그림자찾기", stages: DATA.stages,
    /* 작은 걸음 (2026-12-01): 뒤 걸음일수록 비슷한 종류 그림자가 하나 더, 마지막 걸음엔 보기도 하나 더(뒤집힌 단계는 '두 개짜리' 그림자도) */
    tune: (st, f) => { f = Math.max(0, Math.min(1, f || 0)); const o = {};
      const ch = f >= 0.75 ? ({ 2: 3, 3: 4 })[st.choices] || st.choices : st.choices;
      o.choices = ch;
      o.same = Math.min(ch - 1, st.same + (f >= 0.5 ? 1 : 0));
      if (st.mirror && f >= 0.75) o.twin = true;
      return Object.assign(st, o); },
    hintHelp: { always: T("g.shadow.hh.always"), button: T("g.shadow.hh.button"), none: T("g.shadow.hh.none") },
    parentNote: T("g.shadow.parentNote"),
    /* 보호자 설정의 '등불 줄 비우기': 지우는 것은 이 아이의 등불 수(mem.lanterns)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "lanterns", max: LN_MAX, label: T("g.shadow.reset.label"), sub: T("g.shadow.reset.sub"), button: T("g.shadow.reset.btn"), confirm: T("g.shadow.reset.confirm"), done: T("g.shadow.reset.done"), nowKey: "g.shadow.reset.now" },
    chart: { key: "correct", label: T("g.shadow.chart"), unit: T("g.light.unit") },
    describe: (e) => T("g.shadow.describe", { total: e.total || DATA.questionsPerGame, n: e.correct || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.shadow.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("ss-board", "sw-board");
      const target = h("div", { class: "ss-card ss-target sw-target", "aria-label": T("g.shadow.target.aria") });
      const tip = h("div", { class: "ss-tip" });
      const cands = h("div", { class: "ss-cands sw-cands" });
      const left = h("div", { class: "ss-left" }, h("span", { class: "ss-tag", text: T("g.shadow.tag") }), target, tip);
      board.append(left, cands);
      let prob = null, qNo = 0, correct = 0, mistakes = 0, hints = 0, busy = true, hinted = false, ended = false;
      const prog = h("span", { class: "qprog" });
      /* 등불 줄 (상태 칸): 등불 그림 + n/12 */
      const lnNow = () => Math.max(0, Math.min(LN_MAX, mem.lanterns | 0));
      const lnTxt = h("span", { class: "sw-lnn" }), lnIcon = h("i", { class: "ln-i", "aria-hidden": "true", svg: LN_ICON });
      const lnChip = h("span", { class: "sw-ln" }, lnIcon, lnTxt);
      const paintLN = () => { lnTxt.textContent = lnNow() + "/" + LN_MAX; lnChip.setAttribute("aria-label", T("g.shadow.ln.aria", { n: lnNow(), max: LN_MAX })); };
      paintLN(); ctx.status(h("span", { class: "sw-stat" }, prog, lnChip));
      let lnGot = 0, completed = false, doneCard = null;
      const nudge = U.nudge(ctx, () => (!busy && prob ? cands.children[prob.answer] || null : null));

      function layout() {
        const W = board.clientWidth - 24, H = board.clientHeight - 24, n = st.choices;
        const side = W > H * 1.05;
        board.classList.toggle("side", side);
        const tSize = Math.max(96, Math.min(side ? H * 0.6 : H * (n > 4 ? 0.24 : 0.3), side ? W * 0.3 : W * 0.5, 220));
        target.style.width = target.style.height = tSize + "px";
        const leftH = left.offsetHeight || tSize + 56;   // 보기 + 살펴볼 곳 글(두 줄일 수도 있어요)까지 잰 높이
        const cw = side ? W - tSize - 32 : W, ch = side ? H : H - leftH - 12;
        let best = { cols: 1, s: 0 };
        const colsList = n <= 4 ? [n, ...(n === 4 ? [2] : [])] : [2, 3];   // 4개는 한 줄 또는 2×2, 6개는 3×2 또는 2×3
        for (const cols of colsList) { const rows = Math.ceil(n / cols); const s = Math.min((cw - 12 * (cols - 1)) / cols, (ch - 12 * (rows - 1)) / rows, 180); if (s > best.s) best = { cols, s }; }
        const s = Math.max(60, Math.floor(best.s));
        cands.style.gridTemplateColumns = "repeat(" + best.cols + ", " + s + "px)";
        for (const b of cands.children) b.style.width = b.style.height = s + "px";
      }
      function next() {
        if (!ctx.alive()) return;
        if (qNo >= DATA.questionsPerGame) return end();
        prob = makeProblem(st); busy = false; hinted = false;
        prog.textContent = (qNo + 1) + " / " + DATA.questionsPerGame;
        target.innerHTML = pictureSvg(prob.target);
        cands.textContent = "";
        prob.cands.forEach((c, k) => {
          const b = h("button", { type: "button", class: "ss-card sw-card", "data-k": String(k), "aria-label": T("g.shadow.cand.aria", { n: k + 1 }), svg: shadowSvg(c) });
          b.addEventListener("click", () => choose(k));
          cands.appendChild(b);
        });
        tip.textContent = mode === "always" ? T("g.shadow.tip", { tip: st.tip }) : "";
        layout();
        ctx.say(T("g.shadow.say.ask", { name: prob.target.kind }));
        nudge.arm();
      }
      function choose(k) {
        if (busy) return;
        busy = true; qNo++;
        const btns = cands.children;
        btns[prob.answer].classList.add("right");
        JN.markRight(btns[prob.answer]);   // 맞는 그림자 = 연필 동그라미
        if (k === prob.answer) { correct++; nudge.ok(); ctx.sound("ok"); ctx.say(pick(T("g.shadow.say.ok"))); ctx.later(next, DATA.timing.okMs / JN.TIME_SCALE); }
        else { mistakes++; nudge.wrong(); btns[k].classList.add("dim"); ctx.say(T("g.shadow.say.miss")); ctx.later(next, DATA.timing.showAnswerMs / JN.TIME_SCALE); }
      }
      function addLantern() {   // 줄에 등불 하나 (12개가 다 걸렸으면 그대로)
        const n = lnNow();
        if (n >= LN_MAX) return false;
        mem.lanterns = n + 1; ctx.saveMem(); lnGot++; if (n + 1 >= LN_MAX) completed = true;
        paintLN(); lnIcon.innerHTML = lanternSvg(n); lnIcon.classList.add("pop");
        ctx.later(() => { lnIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function end() {
        if (ended) return;
        ended = true;
        const time = ctx.timer.stop();
        busy = true; nudge.stop();
        const grew = addLantern(), n = lnNow();
        const lnLine = T(completed ? "g.shadow.ln.line.full" : grew ? "g.shadow.ln.line.got" : "g.shadow.ln.line.again", { n, max: LN_MAX });
        const fin = () => ctx.finish({ cleared: correct >= DATA.passScore, time, mistakes, hints, metrics: { correct, total: DATA.questionsPerGame },
          title: T("g.shadow.title", { n: correct }), line: T("g.shadow.line") + " · " + lnLine,
          bestKey: st.id, bestValue: correct, higherBetter: true });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 등불 줄 완성 카드: 등불 12개가 정해진 자리에 걸린 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "swDoneOk" }, T("g.shadow.done.ok"));
        doneCard = h("div", { class: "dw-done sw-done", id: "swDone", role: "group", "aria-label": T("g.shadow.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.shadow.done.title") }), h("div", { class: "sw-donestring", "aria-hidden": "true", svg: stringSvg() }), h("p", { text: T("g.shadow.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.shadow.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || hinted) return;
        hinted = true; hints++;
        const w = shuffle([...cands.children].filter((b) => +b.dataset.k !== prob.answer));
        w.slice(0, Math.max(1, Math.floor(w.length / 2))).forEach((b) => b.classList.add("faded"));
        tip.textContent = T("g.shadow.tip", { tip: st.tip });
      });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        destroy() { busy = true; nudge.stop(); },
        test: {
          state: () => ({ qNo, correct, answer: prob ? prob.answer : -1, n: prob ? prob.cands.length : 0, busy, mistakes, nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(),
            phase: ended ? "end" : busy ? "wait" : "pick", lanterns: lnNow(), lnGot, completed, card: !!(doneCard && doneCard.isConnected) }),
          makeProblem: (i) => { const p = makeProblem(DATA.stages[i]); return { t: key(p.target), c: p.cands.map(key), a: p.answer }; },
        },
      };
    },
  });
})();
