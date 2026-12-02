/* 짝꿍 카드 — 카드를 두 장씩 뒤집어 짝 찾기. 그림은 art.js 에 값만 바꿔 넣는 방식
   - 빨랫줄 양말(수집, 보충 기획 3-2, 2026-11-29): 한 판(짝을 다 찾기)을 끝낼 때마다 빨랫줄에 양말 한 켤레가 정해진 순서대로 걸려요(무작위 아님, 12켤레).
     몇 번 뒤집었든 끝까지 하면 1켤레(벌 없음). 12켤레가 다 걸리면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '빨랫줄 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요 (바깥으로 보내지 않아요). 점수·순위 없음.
   - 첫 판 손짓 도우미(2026-11-29): 이 놀이를 처음 하는 아이에게만, 두 번 짝이 아닌 카드를 뒤집으면 손 그림이 이미 본 카드를 가리키고,
     그 카드를 뒤집으면 짝꿍 카드를 가리켜요. 글자 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  /* [1] 단계 데이터 — 원래 놀이 + 정해 둔 단계 표 그대로 */
  const STAGES = [
    { id: "m1", name: T("g.memory.m1"), cards: 4, preview: 3, pools: ["fruit"] },
    { id: "m2", name: T("g.memory.m2"), cards: 6, preview: 2, pools: ["fruit", "animal"] },
    { id: "m3", name: T("g.memory.m3"), cards: 8, preview: 1, pools: ["animal", "vehicle"] },
    { id: "m4", name: T("g.memory.m4"), cards: 12, preview: 0, pools: ["fruit", "animal", "vehicle"] },
    { id: "m5", name: T("g.memory.m5"), cards: 12, preview: 0, pools: ["fruit", "animal", "vehicle"], similar: ["color", "count"], note: T("g.memory.m5.note") },
    { id: "m6", name: T("g.memory.m6"), cards: 16, preview: 0, pools: ["fruit", "animal", "vehicle"], similar: ["expr", "dir", "pattern", "color"], note: T("g.memory.m6.note") },
    { id: "m7", name: T("g.memory.m7"), cards: 16, preview: 0, rules: ["shadow", "momBaby", "numDots"], oneRulePerRound: true },
    { id: "m8", name: T("g.memory.m8"), cards: 20, preview: 0, rules: ["shadow", "momBaby", "numDots"], note: T("g.memory.m8.note") },
  ];
  const RULE_NOTES = { shadow: T("g.memory.rule.shadow"), momBaby: T("g.memory.rule.momBaby"), numDots: T("g.memory.rule.numDots") };
  const CONF = { alwaysExtraPreviewSec: 2, hintPeekMs: 1200, wrongFlipBackMs: 1000 };
  const C = Art.COLORS;
  const F = (t, k, o) => ({ t, k, o: o || {} });
  const POOLS = {
    fruit: Art.FRUITS.map((k) => F("fruit", k)),
    animal: Art.ANIMALS.map((k) => F("animal", k)),
    vehicle: Art.VEHICLES.map((k) => F("vehicle", k)),
  };
  /* 비슷한 카드: 같은 그림 함수에 색·개수·표정·방향·무늬 값만 바꿔요 */
  const SIMILAR = {
    color: [[F("animal", "고양이", { color: C.apricot }), F("animal", "고양이", { color: C.lilac })], [F("vehicle", "자동차", { color: C.sky }), F("vehicle", "자동차", { color: C.apricot })],
            [F("animal", "곰", { color: C.brown }), F("animal", "곰", { color: C.honey })], [F("vehicle", "버스", { color: C.honey }), F("vehicle", "버스", { color: C.mint })]],
    count: [[F("fruit", "사과", { count: 1 }), F("fruit", "사과", { count: 2 })], [F("fruit", "딸기", { count: 1 }), F("fruit", "딸기", { count: 3 })], [F("fruit", "귤", { count: 2 }), F("fruit", "귤", { count: 4 })]],
    expr: [[F("animal", "고양이", { face: "기본" }), F("animal", "고양이", { face: "놀람" })], [F("animal", "강아지", { face: "웃음" }), F("animal", "강아지", { face: "쉬어요" })], [F("fruit", "딸기", { face: "웃음" }), F("fruit", "딸기", { face: "쉬어요" })]],
    dir: [[F("animal", "강아지", { dir: "left" }), F("animal", "강아지", { dir: "right" })], [F("animal", "오리", { dir: "left" }), F("animal", "오리", { dir: "right" })], [F("vehicle", "자동차", { dir: "right" }), F("vehicle", "자동차", { dir: "left" })]],
    pattern: [[F("animal", "토끼", { pattern: "점", color: C.pink }), F("animal", "토끼", { pattern: "하트", color: C.pink })], [F("animal", "곰", { pattern: "줄" }), F("animal", "곰", { pattern: "별" })]],
  };
  const NAMES = (f) => f.t === "num" ? T("g.memory.name.num", { n: f.n }) : f.t === "dots" ? T("g.memory.name.dots", { n: f.n }) : (f.o.baby ? T("g.memory.name.baby") : "") + f.k + (f.o.shadow ? T("g.memory.name.shadow") : "") + (f.o.count > 1 ? T("g.memory.name.count", { n: f.o.count }) : "");
  function draw(f) {
    if (f.t === "num") return Art.numberCard(f.n, { color: C.forest });
    if (f.t === "dots") return Art.dotsCard(f.n);
    return Art[f.t](f.k, f.o);
  }
  const keyOf = (f) => JSON.stringify(f);
  /* 빨랫줄 양말 12켤레 (정해진 순서): 무늬 4가지 × 색 3가지. 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불 조각·별…)과 겹치지 않게 '짝꿍이 둘인 양말'이에요 */
  const INK = Art.INK || "#4A3F37";
  const SOCK_MAX = 12;
  const SOCK_COLORS = [C.sky || "#8DA9BF", C.apricot || "#D98B65", C.mint || "#86AE9F"];
  function oneSock(dx, c, pat) {
    const X = (v) => v + dx;
    let b = `<path d="M${X(8)} 8 H${X(22)} V36 Q${X(22)} 40 ${X(26)} 41 L${X(28)} 42 Q${X(32)} 44 ${X(31)} 49 Q${X(29)} 53 ${X(23)} 52 L${X(14)} 51 Q${X(8)} 50 ${X(8)} 44 Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    b += `<rect x="${X(8)}" y="8" width="14" height="6" fill="${C.cream || "#F5EDDC"}" stroke="${INK}" stroke-width="2"/>`;
    if (pat === 1) b += `<path d="M${X(9)} 20 H${X(21)} M${X(9)} 26 H${X(21)} M${X(9)} 32 H${X(21)}" stroke="${C.white || "#FFFCF5"}" stroke-width="2.6" stroke-linecap="round"/>`;
    else if (pat === 2) b += `<circle cx="${X(13)}" cy="20" r="2" fill="${C.white || "#FFFCF5"}"/><circle cx="${X(18)}" cy="27" r="2" fill="${C.white || "#FFFCF5"}"/><circle cx="${X(13)}" cy="34" r="2" fill="${C.white || "#FFFCF5"}"/>`;
    else if (pat === 3) b += `<path d="M${X(26)} 41 L${X(28)} 42 Q${X(32)} 44 ${X(31)} 49 Q${X(29)} 53 ${X(23)} 52 Q${X(26)} 47 ${X(26)} 41 Z" fill="${C.cream || "#F5EDDC"}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
    return b;
  }
  const sockBody = (i) => { const c = SOCK_COLORS[Math.floor(i / 4) % 3], pat = i % 4; return oneSock(0, c, pat) + oneSock(24, c, pat); };
  const sockSvg = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true">${sockBody(i)}</svg>`;
  /* 빨랫줄 그림 (가로 260 × 세로 200): 줄 두 개에 6켤레씩, 집게로 정해진 자리에 걸어요 */
  function lineSvg() {
    let b = `<rect x="4" y="4" width="252" height="192" rx="12" fill="${C.paper || "#FBF2DD"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<path d="M10 30 Q130 44 250 30 M10 116 Q130 130 250 116" fill="none" stroke="${INK}" stroke-width="2"/>`;
    for (let i = 0; i < SOCK_MAX; i++) {
      const row = Math.floor(i / 6), col = i % 6, x = 14 + col * 40, y = (row ? 116 : 30) + 6;
      b += `<g transform="translate(${x} ${y}) scale(.6)">${sockBody(i)}<rect x="12" y="0" width="5" height="12" rx="1.5" fill="${C.sand || "#D6B88E"}" stroke="${INK}" stroke-width="1.6"/><rect x="36" y="0" width="5" height="12" rx="1.5" fill="${C.sand || "#D6B88E"}" stroke="${INK}" stroke-width="1.6"/></g>`;
    }
    return `<svg viewBox="0 0 260 200" aria-hidden="true">${b}</svg>`;
  }
  const LINE_ICON = '<svg viewBox="0 0 60 60" aria-hidden="true"><path class="sl-o" d="M8 8 H22 V36 Q22 40 26 41 L28 42 Q32 44 31 49 Q29 53 23 52 L14 51 Q8 50 8 44 Z M32 8 H46 V36 Q46 40 50 41 L52 42 Q56 44 55 49 Q53 53 47 52 L38 51 Q32 50 32 44 Z"/></svg>';

  JN.registerGame({
    id: "짝꿍카드", stages: STAGES,
    /* 작은 걸음: 미리 보여 주는 시간이 걸음마다 조금씩 줄어요 (최소 1초 — 0초 단계는 그대로) */
    tune: (lv, f) => Object.assign(lv, { preview: lv.preview > 0 ? Math.max(1, Math.round(lv.preview * (1 - 0.45 * f))) : 0 }),
    hintHelp: { always: T("g.memory.hh.always"), button: T("g.memory.hh.button"), none: T("g.memory.hh.none") },
    extraSettings: [{ key: "compareHelp", type: "bool", label: T("g.memory.x.compare"), def: true }],
    /* 보호자 설정의 '빨랫줄 비우기': 지우는 것은 이 아이의 양말 수(mem.socks)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "socks", max: SOCK_MAX, label: T("g.memory.reset.label"), sub: T("g.memory.reset.sub"), button: T("g.memory.reset.btn"), confirm: T("g.memory.reset.confirm"), done: T("g.memory.reset.done"), nowKey: "g.memory.reset.now" },
    chart: { key: "time", label: T("common.time"), unit: T("common.unit.sec") },
    describe: (e) => U.fmtTime(e.time) + T("g.memory.describe", { tries: e.tries || 0, m: e.mistakes || 0 }) + (e.hints ? T("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => st.note || T("g.memory.intro"),
    mount(ctx) {
      const lv = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("mc-board");
      const grid = h("div", { class: "mc-grid", role: "group", "aria-label": T("g.memory.aria.board") });
      board.appendChild(grid);
      let cards = [], open = [], lock = true, matched = 0, tries = 0, wrong = 0, hints = 0, note = lv.note || T("g.memory.intro");
      let miss = 0, ended = false, alive = true;            // miss: 짝을 찾은 뒤로 짝이 아니었던 횟수 (손짓 도우미용)
      const seen = new Set();                               // 한 번이라도 앞면을 본 카드
      /* 빨랫줄 양말 (상태 칸): 양말 그림 + n/12 */
      const socksNow = () => Math.max(0, Math.min(SOCK_MAX, mem.socks | 0));
      const slTxt = h("span", { class: "mc-sln" }), slIcon = h("i", { class: "sl-i", "aria-hidden": "true", svg: LINE_ICON });
      const line = h("span", { class: "mc-line" }, slIcon, slTxt);
      const paintLine = () => { slTxt.textContent = socksNow() + "/" + SOCK_MAX; line.setAttribute("aria-label", T("g.memory.line.aria", { n: socksNow(), max: SOCK_MAX })); };
      paintLine(); ctx.status(line);
      let sockGot = 0, completed = false, doneCard = null;
      /* 첫 판 손짓 도우미: 한 장이 열려 있으면 그 짝꿍을, 아니면 이미 본 카드(짝 둘 다 봤으면 그쪽 먼저)를 가리켜요 */
      function nudgeTarget() {
        if (lock || ended || !alive) return null;
        const live = (c) => !c.done;
        if (open.length === 1) { const a = cards[open[0]], b = cards.find((c, k) => k !== open[0] && c.pair === a.pair && live(c)); return b ? b.el : null; }
        const both = cards.find((c, k) => live(c) && seen.has(k) && cards.some((d, j) => j !== k && d.pair === c.pair && seen.has(j)));
        if (both) return both.el;
        const one = cards.find((c, k) => live(c) && seen.has(k));
        return one ? one.el : null;
      }
      const nudge = U.nudge(ctx, nudgeTarget);

      function buildPairs() {
        const need = lv.cards / 2, pairs = [], used = new Set();
        const addSame = (f, sim) => { const k = keyOf(f); if (used.has(k)) return; used.add(k); pairs.push({ a: f, b: f, sim }); };
        if (lv.rules) {
          let rules = lv.rules.slice();
          if (lv.oneRulePerRound) { const r = rules[(mem.ruleTurn | 0) % rules.length]; mem.ruleTurn = (mem.ruleTurn | 0) + 1; rules = [r]; note = RULE_NOTES[r]; }
          const animals = U.shuffle(Art.ANIMALS.slice()), nums = U.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
          const shadowPool = U.shuffle(POOLS.fruit.concat(POOLS.animal, POOLS.vehicle)), usedK = new Set();
          for (let i = 0; pairs.length < need && i < 300; i++) {
            const r = rules[i % rules.length];
            if (r === "momBaby") { const k = animals.find((a) => !usedK.has(a)); if (!k) continue; usedK.add(k); pairs.push({ a: F("animal", k), b: F("animal", k, { baby: true }) }); }
            else if (r === "numDots" && nums.length) { const n = nums.pop(); pairs.push({ a: { t: "num", n }, b: { t: "dots", n } }); }
            else if (r === "shadow") { const f = shadowPool.find((x) => !usedK.has(x.k)); if (!f) continue; usedK.add(f.k); pairs.push({ a: f, b: F(f.t, f.k, { shadow: true }) }); }
          }
        } else {
          (lv.similar || []).forEach((kind) => {
            for (const s of U.shuffle(SIMILAR[kind].slice())) {
              if (pairs.length + s.length > need) break;
              if (s.every((f) => !used.has(keyOf(f)))) { s.forEach((f) => addSame(f, kind)); break; }
            }
          });
          const pool = U.shuffle(lv.pools.flatMap((p) => POOLS[p])), simK = new Set(pairs.map((p) => p.a.k));
          for (const f of pool) { if (pairs.length >= need) break; if (!simK.has(f.k)) addSame(f, null); }
          for (const f of pool) { if (pairs.length >= need) break; addSame(f, null); }
        }
        return pairs;
      }
      function layout() {
        const n = cards.length; if (!n) return;
        const W = board.clientWidth - 28, H = board.clientHeight - 28, gap = 12;
        let best = null;
        for (let cols = 2; cols <= Math.min(n, 10); cols++) {   // 가로 화면 20장도 2줄·10칸까지 봐서 카드가 너무 작아지지 않게
          const rows = Math.ceil(n / cols);
          const w = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows / 1.4, 170)   // 카드 뒷면 그림 비율(100:140)과 맞춰요;
          if (!best || w > best.w) best = { cols, w };
        }
        const w = Math.max(48, Math.floor(best.w)), ht = Math.floor(w * 1.4);
        grid.style.gridTemplateColumns = "repeat(" + best.cols + ", " + w + "px)";
        const rem = n % best.cols, shift = rem ? (best.cols - rem) * (w + gap) / 2 : 0;   // 마지막 줄이 덜 차면 가운데로 (8장 → 3·3·2 줄의 빈자리가 한쪽에 몰리지 않게)
        cards.forEach((c, i) => { c.el.style.width = w + "px"; c.el.style.height = ht + "px"; c.el.style.left = (shift && i >= n - rem ? shift : 0) + "px"; });
      }
      function flip(i) {
        const c = cards[i];
        if (lock || c.done || open.includes(i)) return;
        c.el.classList.add("open"); c.el.setAttribute("aria-label", T("g.memory.aria.card", { name: NAMES(c.face) }));
        ctx.sound("tap");
        open.push(i); seen.add(i);
        if (open.length < 2) { if (miss >= 2) nudge.wrong(); return; }   // 도움을 받는 중이면 곧 짝꿍 카드를 가리켜요 (안쪽 횟수만 올라가요)
        tries++;
        const [x, y] = open; open = [];
        const a = cards[x], b = cards[y];
        if (a.pair === b.pair) {
          a.done = b.done = true; matched++; miss = 0; nudge.ok();
          ctx.sound("ok");
          ctx.later(() => { a.el.classList.add("gone"); b.el.classList.add("gone"); }, 450);
          if (matched === cards.length / 2) ctx.later(finish, 900);
          else ctx.say(matched === 1 ? T("g.memory.say.first") : T("g.memory.say.good"));
        } else {
          wrong++; miss++; lock = true; nudge.wrong();
          const similar = a.sim && a.sim === b.sim && set.compareHelp;
          ctx.later(() => {
            const back = () => { a.el.classList.remove("open"); b.el.classList.remove("open"); a.el.setAttribute("aria-label", T("g.memory.aria.back")); b.el.setAttribute("aria-label", T("g.memory.aria.back")); lock = false; };
            if (similar) compare(a, b, back); else back();     // 조용히 다시 뒤집기
          }, CONF.wrongFlipBackMs / JN.TIME_SCALE);
        }
      }
      function compare(a, b, done) {
        const ov = h("div", { class: "mc-compare", role: "dialog", "aria-label": T("g.memory.cmp.title") },
          h("div", { class: "box" }, h("h2", { text: T("g.memory.cmp.title") }),
            h("div", { class: "pair" }, h("div", { svg: draw(a.face) }), h("div", { svg: draw(b.face) })),
            h("p", { text: T("g.memory.cmp.text") }),
            h("button", { class: "jn-btn jn-btn--primary", type: "button", onclick: () => { ov.remove(); done(); } }, T("soon.ok"))));
        board.appendChild(ov);
      }
      function addSock() {   // 빨랫줄에 양말 한 켤레 (12켤레가 다 걸렸으면 그대로)
        const n = socksNow();
        if (n >= SOCK_MAX) return false;
        mem.socks = n + 1; ctx.saveMem(); sockGot++; if (n + 1 >= SOCK_MAX) completed = true;
        paintLine(); slIcon.innerHTML = sockSvg(n); slIcon.classList.add("pop");
        ctx.later(() => { slIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function finish() {
        if (ended) return;
        ended = true; nudge.stop();
        const time = ctx.timer.stop();
        const grew = addSock(), n = socksNow();
        const fin = () => ctx.finish({ cleared: true, time, mistakes: wrong, hints, metrics: { tries }, title: T("g.memory.title"),
          line: T("g.memory.line", { n: tries }) + T(completed ? "g.memory.line.full" : grew ? "g.memory.line.sock" : "g.memory.line.again", { n, max: SOCK_MAX }),
          bestKey: lv.id, bestValue: tries });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 빨랫줄 완성 카드: 12켤레를 정해진 자리에 건 빨랫줄 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "mcDoneOk" }, T("g.memory.done.ok"));
        doneCard = h("div", { class: "dw-done mc-done", id: "mcDone", role: "group", "aria-label": T("g.memory.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.memory.done.title") }), h("div", { class: "mc-doneline", "aria-hidden": "true", svg: lineSvg() }), h("p", { text: T("g.memory.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(T("g.memory.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      function beginPlay() {
        lock = false; ctx.timer.start(); ctx.say(T("g.memory.say.begin")); nudge.arm();
      }
      ctx.hint(mode === "button", () => {
        if (lock) return;
        const left = cards.map((c, i) => i).filter((i) => !cards[i].done && !open.includes(i));
        if (!left.length) return;
        const p = cards[U.pick(left)].pair, two = cards.filter((c) => c.pair === p && !c.done);
        lock = true; hints++;
        open.forEach((i) => cards[i].el.classList.remove("open")); open = [];
        two.forEach((c) => c.el.classList.add("open"));
        ctx.later(() => { two.forEach((c) => c.el.classList.remove("open")); lock = false; }, CONF.hintPeekMs / JN.TIME_SCALE);
      });

      const pairs = buildPairs();
      pairs.forEach((p, i) => { cards.push({ pair: i, face: p.a, sim: p.sim }); cards.push({ pair: i, face: p.b, sim: p.sim }); });
      U.shuffle(cards);
      cards.forEach((c, i) => {
        c.el = h("button", { class: "card", type: "button", "aria-label": T("g.memory.aria.back"), "data-i": String(i), "data-pair": String(c.pair) },
          h("span", { class: "inner" }, h("span", { class: "face back", svg: JN.Assets.cardBack() }), h("span", { class: "face front", svg: draw(c.face) }),
            h("span", { class: "check-mark", svg: Art.icon("확인") })));
        c.el.addEventListener("click", () => flip(i));
        grid.appendChild(c.el);
      });
      layout();
      return {
        start() {
          ctx.say(note);
          let pv = lv.preview;
          if (mode === "always") pv = Math.max(pv, 2) + CONF.alwaysExtraPreviewSec;
          if (pv > 0) {
            cards.forEach((c) => c.el.classList.add("open"));
            ctx.say(T("g.memory.say.watch", { n: pv }));
            ctx.later(() => { cards.forEach((c) => c.el.classList.remove("open")); beginPlay(); }, pv * 1000 / JN.TIME_SCALE);
          } else beginPlay();
        },
        resize: layout,
        destroy() { lock = true; alive = false; nudge.stop(); },
        test: { pairs: () => cards.map((c) => c.pair), locked: () => lock, matched: () => matched,
          state: () => ({ matched, tries, mistakes: wrong, miss, open: open.slice(), locked: lock, n: cards.length, pairs: cards.map((c) => c.pair), done: cards.map((c) => !!c.done),
            socks: socksNow(), sockGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }) },
      };
    },
  });
})();
