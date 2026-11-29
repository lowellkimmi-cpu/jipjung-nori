/* 그림자 찾기 (비교 놀이 방, 2026-11-29) — 보기 그림과 똑같은 그림자를 골라요
   - 그림은 모두 art.js 의 과일·동물·탈것·곤충 그림과 그 그림자(Art.silhouette)만 써요. 새 그림 파일 없음.
   - 단계: 그림자 2개(다른 무리) → 3개 → 4개(같은 무리) → 4개(좌우 뒤집힌 그림자 섞임) → 6개(뒤집힘 + 두 개 그림자 섞임)
   - 벌 없음: 다른 그림자를 고르면 그 카드만 흐려지고 맞는 그림자에 연필 동그라미, 다음 문제로 넘어가요.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 맞는 그림자를 가리켜요. */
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
    hintHelp: { always: T("g.shadow.hh.always"), button: T("g.shadow.hh.button"), none: T("g.shadow.hh.none") },
    parentNote: T("g.shadow.parentNote"),
    chart: { key: "correct", label: T("g.shadow.chart"), unit: T("g.light.unit") },
    describe: (e) => T("g.shadow.describe", { total: e.total || DATA.questionsPerGame, n: e.correct || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.shadow.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board;
      board.classList.add("ss-board", "sw-board");
      const target = h("div", { class: "ss-card ss-target sw-target", "aria-label": T("g.shadow.target.aria") });
      const tip = h("div", { class: "ss-tip" });
      const cands = h("div", { class: "ss-cands sw-cands" });
      const left = h("div", { class: "ss-left" }, h("span", { class: "ss-tag", text: T("g.shadow.tag") }), target, tip);
      board.append(left, cands);
      let prob = null, qNo = 0, correct = 0, mistakes = 0, hints = 0, busy = true, hinted = false;
      const prog = h("span", { class: "qprog" });
      ctx.status(prog);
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
      function end() {
        const time = ctx.timer.stop();
        busy = true; nudge.stop();
        ctx.finish({ cleared: correct >= DATA.passScore, time, mistakes, hints, metrics: { correct, total: DATA.questionsPerGame },
          title: T("g.shadow.title", { n: correct }), line: T("g.shadow.line"),
          bestKey: st.id, bestValue: correct, higherBetter: true });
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
          state: () => ({ qNo, correct, answer: prob ? prob.answer : -1, n: prob ? prob.cands.length : 0, busy, mistakes, nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          makeProblem: (i) => { const p = makeProblem(DATA.stages[i]); return { t: key(p.target), c: p.cands.map(key), a: p.answer }; },
        },
      };
    },
  });
})();
