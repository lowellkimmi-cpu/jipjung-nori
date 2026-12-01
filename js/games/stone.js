/* 수 징검다리 (규칙 놀이 방, 2026-12-01) — 징검돌에 적힌 수의 규칙을 찾아 빈 돌에 올 수를 골라요
   - 기획: 나오 통합기획안 보충판 '수리·논리 — 숫자 마법사(다음 숫자 찾기)'를 아이 눈높이로. 새 캐릭터·새 그림 파일 없음(돌·점·숫자만 코드로 그려요).
   - 단계: 1~5 하나씩 늘기(점, 마지막 돌이 빈칸) → 1~10 하나씩 늘기(점, 빈칸이 가운데에도) → 하나씩 줄기(숫자) → 둘씩 뛰기(숫자, 20까지) → 점과 숫자 섞기
   - 한 판 = 8문제. 벌 없음: 다른 돌을 고르면 그 돌만 흐려지고 맞는 돌에 연필 동그라미, 빈 돌이 채워진 걸 보고 다음 문제로 넘어가요.
   - 6개 이상 찾으면 다음 판은 한 단계 위. 점수·순위·반응 시간 저장 없음(찾은 개수·걸린 시간만, 다른 놀이와 같게).
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 맞는 돌을 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, shuffle = U.shuffle, rnd = U.rnd, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  const DATA = {
    stages: [
      { id: "u5", name: T("g.stone.u5"), step: 1, lo: 1, hi: 5, len: [4, 5], form: "dot", blank: "last", choices: 3, tip: T("g.stone.tip.up") },
      { id: "u10", name: T("g.stone.u10"), step: 1, lo: 1, hi: 10, len: [5, 5], form: "dot", blank: "mid", choices: 3, tip: T("g.stone.tip.up") },
      { id: "d10", name: T("g.stone.d10"), step: -1, lo: 1, hi: 10, len: [5, 5], form: "num", blank: "any", choices: 4, tip: T("g.stone.tip.down") },
      { id: "s2", name: T("g.stone.s2"), step: 2, lo: 1, hi: 20, len: [5, 5], form: "num", blank: "any", choices: 4, tip: T("g.stone.tip.two") },
      { id: "mix", name: T("g.stone.mix"), step: 0, lo: 1, hi: 10, len: [5, 5], form: "mix", blank: "any", choices: 4, tip: T("g.stone.tip.mix") },
    ],
    questionsPerGame: 8, passScore: 6, timing: { okMs: 1200, showAnswerMs: 2300 },
  };
  /* 점 자리 (가로세로 100): 1~6은 주사위 모양 (7~10은 stoneSvg 에서 두 줄: 위 5 + 아래 나머지라 세기 쉬워요) */
  const DICE = {
    1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 24], [70, 24], [30, 50], [70, 50], [30, 76], [70, 76]],
  };
  const dotPos = (n) => DICE[n];
  /* 돌 하나 그림: 납작한 돌(물결 위) + 점 또는 숫자. 점은 색 하나(진한 잉크)라 색을 몰라도 셀 수 있어요 */
  const STONE_D = "M10 60 C8 40 22 24 50 22 C78 24 92 40 90 60 C88 76 72 84 50 84 C28 84 12 76 10 60 Z";
  function stoneSvg(v, form, opt) {
    const C = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    opt = opt || {};
    const fill = opt.blank ? (C.paper || "#FDF6E6") : (C.sand || "#DDBE8E");
    let b = `<path d="M6 82 Q28 92 50 86 Q72 92 94 82" fill="none" stroke="${C.sky || "#82ADD3"}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    b += `<path d="${STONE_D}" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"${opt.blank ? ' stroke-dasharray="5 5"' : ""}/>`;
    if (!opt.blank) b += `<path d="M26 40 C34 32 44 30 52 30" fill="none" stroke="#FFF9EE" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    if (opt.blank) b += `<text x="50" y="64" text-anchor="middle" font-size="30" font-weight="800" fill="${INK}" opacity=".55">?</text>`;
    else if (form === "dot") {
      /* 점은 돌 안쪽(가로 22~78, 세로 34~74)에 들어가게 줄여 그려요 */
      if (v > 6) {   // 7~10: 위 5개 + 아래 나머지, 점 사이를 넉넉히(가운데 간격 14) 띄워 하나씩 셀 수 있게
        for (let i = 0; i < v; i++) b += `<circle cx="${22 + (i % 5) * 14}" cy="${i < 5 ? 45 : 63}" r="4.4" fill="${INK}"/>`;
      } else for (const [x, y] of dotPos(v)) b += `<circle cx="${(22 + x * 0.56).toFixed(1)}" cy="${(33 + y * 0.42).toFixed(1)}" r="5.6" fill="${INK}"/>`;
    } else b += `<text x="50" y="${v >= 10 ? 66 : 67}" text-anchor="middle" font-size="${v >= 10 ? 30 : 34}" font-weight="800" fill="${INK}">${v}</text>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
  }

  /* 문제 만들기: seq = [{v, form}], 빈 돌 하나(bi), 보기 = 값이 서로 다른 돌 (답 하나만 맞아요) */
  function makeProblem(st) {
    for (let tries = 0; tries < 80; tries++) {
      const L = st.len[0] + rnd(st.len[1] - st.len[0] + 1);
      const step = st.step || pick([1, -1]);
      const span = Math.abs(step) * (L - 1);
      if (st.hi - st.lo < span) continue;
      let start;
      if (step > 0) start = st.lo + rnd(st.hi - st.lo - span + 1);
      else start = st.lo + span + rnd(st.hi - st.lo - span + 1);
      if (st.step === 2 && st.id === "s2" && tries < 40 && start > 12) continue;   // 둘씩 뛰기는 작은 수부터 시작할 때가 많게
      const vals = []; for (let i = 0; i < L; i++) vals.push(start + step * i);
      let bi;
      if (st.blank === "last") bi = L - 1;
      else if (st.blank === "mid") bi = 1 + rnd(L - 2);
      else bi = 1 + rnd(L - 1);                       // 첫 돌은 늘 보여요(어디서 시작하는지 알 수 있게)
      const ans = vals[bi];
      const forms = vals.map((v, i) => st.form === "mix" ? (i % 2 ? "num" : "dot") : st.form);
      /* 보기: 바로 옆 수(답±한 걸음), 걸음을 잘못 센 수(답±1, 둘씩 뛰기에서), 그다음(답±2걸음) */
      const pool = [ans + step, ans - step, ans + 1, ans - 1, ans + 2 * step, ans - 2 * step, ans + 2, ans - 2];
      const wrong = [];
      for (const w of pool) if (w >= Math.max(1, st.lo) && w <= st.hi && w !== ans && !wrong.includes(w) && wrong.length < st.choices - 1) wrong.push(w);
      if (wrong.length < st.choices - 1) continue;
      const choiceVals = shuffle([ans, ...wrong]);
      /* 섞기 단계: 보기도 점·숫자가 섞여요(빈 돌 자리 모양을 따라 하나, 나머지는 번갈아) */
      const cForm = (k) => st.form === "mix" ? (k % 2 ? "dot" : "num") : st.form;
      const choices = choiceVals.map((v, k) => ({ v, form: cForm(k) }));
      return { seq: vals.map((v, i) => ({ v, form: forms[i] })), bi, ans, step, choices, answerIdx: choiceVals.indexOf(ans) };
    }
    throw new Error("문제를 만들지 못했어요");
  }

  JN.registerGame({
    id: "수징검다리", stages: DATA.stages,
    hintHelp: { always: T("g.stone.hh.always"), button: T("g.stone.hh.button"), none: T("g.stone.hh.none") },
    parentNote: T("g.stone.parentNote"),
    chart: { key: "correct", label: T("g.stone.chart"), unit: T("g.light.unit") },
    describe: (e) => T("g.stone.describe", { total: e.total || DATA.questionsPerGame, n: e.correct || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.stone.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board;
      board.classList.add("pt-board", "sj-board");
      const row = h("div", { class: "pt-row sj-row", "aria-label": T("g.stone.row.aria") });
      const tip = h("div", { class: "pt-tip" }), choices = h("div", { class: "pt-choices sj-choices" });
      board.append(row, tip, choices);
      let prob = null, qNo = 0, correct = 0, mistakes = 0, hints = 0, busy = true, hinted = false, ended = false;
      const prog = h("span", { class: "qprog" });
      ctx.status(h("span", { class: "sj-stat" }, prog));
      const nudge = U.nudge(ctx, () => (!busy && prob ? choices.children[prob.answerIdx] || null : null));

      function layout() {
        if (!prob) return;
        const W = board.clientWidth - 24, H = board.clientHeight - 24, n = prob.seq.length, m = prob.choices.length;
        const cell = Math.max(48, Math.min(104, Math.floor((W - 6 * (n - 1)) / n), Math.floor(H * 0.3)));
        for (const c of row.children) { c.style.width = c.style.height = cell + "px"; c.style.padding = Math.round(cell * 0.04) + "px"; }
        const cs = Math.max(64, Math.min(132, Math.floor((W - 12 * (m - 1)) / m), Math.floor(H * 0.36)));
        for (const b of choices.children) { b.style.width = b.style.height = cs + "px"; b.style.padding = Math.round(cs * 0.05) + "px"; }
      }
      const label = (it) => it.form === "dot" ? T("g.stone.dots.aria", { n: it.v }) : String(it.v);
      function showHint() {
        tip.textContent = T("g.stone.tip", { tip: st.tip });
        /* 빈 돌 바로 앞(없으면 바로 뒤) 두 돌에 밑줄: 여기서 얼마나 바뀌는지 보면 돼요 */
        const k = prob.bi >= 2 ? [prob.bi - 2, prob.bi - 1] : [prob.bi + 1, prob.bi + 2].filter((x) => x < prob.seq.length);
        k.forEach((i) => row.children[i] && row.children[i].classList.add("unit"));
      }
      function next() {
        if (!ctx.alive()) return;
        if (qNo >= DATA.questionsPerGame) return end();
        prob = makeProblem(st); busy = false; hinted = false;
        prog.textContent = (qNo + 1) + " / " + DATA.questionsPerGame;
        row.textContent = "";
        prob.seq.forEach((it, i) => {
          if (i === prob.bi) row.appendChild(h("div", { class: "cell blank sj-blank", id: "sjBlank", "aria-label": T("g.stone.blank.aria"), svg: stoneSvg(0, "num", { blank: true }) }));
          else row.appendChild(h("div", { class: "cell", "aria-label": label(it), svg: stoneSvg(it.v, it.form) }));
        });
        choices.textContent = "";
        prob.choices.forEach((c, k) => {
          const b = h("button", { type: "button", class: "choice", "data-k": String(k), "data-v": String(c.v), "aria-label": T("g.stone.choice.aria", { l: label(c) }), svg: stoneSvg(c.v, c.form) });
          b.addEventListener("click", () => choose(k));
          choices.appendChild(b);
        });
        tip.textContent = "";
        if (mode === "always") showHint();
        layout();
        ctx.say(T(prob.step < 0 ? "g.stone.say.askDown" : "g.stone.say.ask"));
        nudge.arm();
      }
      function choose(k) {
        if (busy) return;
        busy = true; qNo++;
        const btns = choices.children;
        btns[prob.answerIdx].classList.add("right");
        JN.markRight(btns[prob.answerIdx]);   // 맞는 돌 = 연필 동그라미
        /* 빈 돌을 답으로 채워요 (줄의 모양 그대로: 섞기 단계면 그 자리 모양) */
        const blank = row.children[prob.bi], it = prob.seq[prob.bi];
        blank.className = "cell filled sj-filled"; blank.removeAttribute("id"); blank.setAttribute("aria-label", label(it)); blank.innerHTML = stoneSvg(it.v, it.form);
        layout();
        if (k === prob.answerIdx) { correct++; nudge.ok(); ctx.sound("ok"); ctx.say(pick(T("g.stone.say.ok"))); ctx.later(next, DATA.timing.okMs / JN.TIME_SCALE); }
        else { mistakes++; nudge.wrong(); btns[k].classList.add("dim"); ctx.say(T("g.stone.say.miss", { n: prob.ans })); ctx.later(next, DATA.timing.showAnswerMs / JN.TIME_SCALE); }
      }
      function end() {
        if (ended) return;
        ended = true;
        const time = ctx.timer.stop();
        busy = true; nudge.stop();
        ctx.finish({ cleared: correct >= DATA.passScore, time, mistakes, hints, metrics: { correct, total: DATA.questionsPerGame },
          title: T("g.stone.title", { n: correct }), line: T("g.stone.line"),
          bestKey: st.id, bestValue: correct, higherBetter: true });
      }
      ctx.hint(mode === "button", () => {
        if (busy || hinted) return;
        hinted = true; hints++;
        const w = shuffle([...choices.children].filter((b) => +b.dataset.k !== prob.answerIdx));
        w.slice(0, Math.max(1, Math.floor(w.length / 2))).forEach((b) => b.classList.add("faded"));
        showHint();
      });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        destroy() { busy = true; nudge.stop(); },
        test: {
          state: () => ({ qNo, correct, answer: prob ? prob.answerIdx : -1, ans: prob ? prob.ans : null, bi: prob ? prob.bi : -1, n: prob ? prob.seq.length : 0,
            m: prob ? prob.choices.length : 0, busy, mistakes, hints, nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(), phase: ended ? "end" : busy ? "wait" : "pick" }),
          makeProblem: (i) => { const p = makeProblem(DATA.stages[i]); return { seq: p.seq.map((x) => x.v), forms: p.seq.map((x) => x.form), bi: p.bi, ans: p.ans, step: p.step, c: p.choices.map((x) => x.v), cf: p.choices.map((x) => x.form), a: p.answerIdx }; },
        },
      };
    },
  });
})();
