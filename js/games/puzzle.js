/* 퍼즐 맞추기 — 그림 조각을 제자리에 놓아 그림을 완성해요 (생각·추리 방).
   원본 그림은 왼쪽 위에 늘 보이고, 조각은 4개 → 6개 → 9개로 단계마다 늘어요.
   그림은 spot.js 가 꺼내 둔 손그림풍 장면(JN.spotArt)을 그대로 다시 써요. 새 그림 파일·바깥 요청 없음.
   조각을 끌어다 놓거나, 조각을 누르고 빈 자리를 눌러도 돼요. 엉뚱한 자리에 놓아도 벌 없이 그냥 다시 해 볼 수 있어요.
   - 액자 벽(수집, 2026-11-29): 퍼즐을 하나 다 맞출 때마다 작은 액자가 정해진 순서대로 하나씩 벽에 걸려요(12개, 벌 없음).
   - 첫 판 손짓 도우미(2026-11-29): 이 놀이를 처음 하는 아이에게만, 다른 자리에 두 번 놓거나 한참 가만있으면
     손 그림이 놓을 조각(조각을 골랐으면 그 조각이 들어갈 자리)을 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, shuffle = U.shuffle, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  const A = JN.spotArt;
  if (!A) { console.warn("퍼즐 맞추기: spot.js 를 먼저 불러와야 해요"); return; }
  const NS = "http://www.w3.org/2000/svg";
  const HINT_MS = 3500, DRAG_PX = 10;
  const STAGES = [
    { id: "p1", name: T("g.puzzle.p1"), cols: 2, rows: 2 },
    { id: "p2", name: T("g.puzzle.p2"), cols: 3, rows: 2 },
    { id: "p3", name: T("g.puzzle.p3"), cols: 3, rows: 3 },
    { id: "p4", name: T("g.puzzle.p4"), cols: 4, rows: 3 },   // 2026-12-01: 9조각 뒤에도 더 어려워지게
    { id: "p5", name: T("g.puzzle.p5"), cols: 4, rows: 4 },
  ];
  /* 작은 걸음 (2026-12-01): 앞 두 걸음은 빈자리에 그림이 옅게 비쳐 보여요(길잡이) → 뒤 걸음은 길잡이 없이 원래 그림만 보고 */
  const tuneStage = (st, f) => Object.assign(st, { guide: (f || 0) < 0.4 });

  /* ---------- 액자 벽 12개 (수집, 2026-11-29, 정해진 순서) ----------
     퍼즐을 하나 다 맞출 때마다(벌 없음) 액자가 하나씩 걸려요. 12개면 '완성 카드'로 끝, 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '액자 벽 비우기'에서만. 아이별로 이 기기 안에만 저장(바깥으로 보내지 않아요). 점수·순위 없음.
     액자 모양 4가지(네모·동그라미·아치·물결) × 테 색 3가지(안 그림의 해·언덕 모양도 색마다 달라요) + 액자 번호.
     색만으로 구별하지 않게 모양과 번호가 함께 바뀌어요. 다른 놀이 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·열쇠·책…)과 겹치지 않아요. 얼굴 없음 */
  const FRAME_MAX = 12;
  const FK = Art.COLORS, FINK = Art.INK;
  const FRAME_OUT = [
    `<rect x="9" y="12" width="42" height="46" rx="3"/>`,                                                   // 네모
    `<ellipse cx="30" cy="35" rx="22" ry="23.5"/>`,                                                          // 동그라미
    `<path d="M8 58 V31 A22 22 0 0 1 52 31 V58 Z"/>`,                                                        // 아치
    `<path d="M9 16 Q14 10 19.5 16 Q25 10 30 16 Q35 10 40.5 16 Q46 10 51 16 V54 Q46 60 40.5 54 Q35 60 30 54 Q25 60 19.5 54 Q14 60 9 54 Z"/>`];   // 물결
  const FRAME_IN = [
    `<rect x="15" y="18" width="30" height="34" rx="1.5"/>`,
    `<ellipse cx="30" cy="35" rx="15.5" ry="17"/>`,
    `<path d="M14.5 52 V32 A15.5 15.5 0 0 1 45.5 32 V52 Z"/>`,
    `<rect x="15" y="19" width="30" height="32" rx="2"/>`];
  const FRAME_COLORS = [FK.sage || "#93C08A", FK.dustyblue || "#7FAAD0", FK.terracotta || "#DD7550"];
  const FRAME_HILLS = ["M12 52 Q22 40 32 46 Q40 40 48 46 V56 H12 Z", "M12 50 Q30 36 48 50 V56 H12 Z", "M12 47 L22 39 L30 45 L39 37 L48 46 V56 H12 Z"];
  let frameUid = 0;   // 같은 액자가 한 화면에 두 번 나와도 잘라 내기(clipPath) 이름이 겹치지 않게
  function frameBody(i) {
    const k = Math.floor(i / 4) % 3, sh = i % 4, clip = "pzfc" + i + "_" + (++frameUid);
    return `<path d="M30 3 L19 13 M30 3 L41 13" fill="none" stroke="${FINK}" stroke-width="1.4" stroke-linecap="round"/><circle cx="30" cy="3.2" r="2.2" fill="${FK.brown || "#A3734F"}" stroke="${FINK}" stroke-width="1"/>` +
      `<g fill="${FRAME_COLORS[k]}" stroke="${FINK}" stroke-width="2" stroke-linejoin="round">${FRAME_OUT[sh]}</g>` +
      `<defs><clipPath id="${clip}">${FRAME_IN[sh]}</clipPath></defs>` +
      `<g fill="#FFFCF5" stroke="none">${FRAME_IN[sh]}</g>` +
      `<g clip-path="url(#${clip})"><circle cx="${[38, 22, 39][k]}" cy="27" r="4.6" fill="${FK.honey || "#F0AE45"}"/><path d="${FRAME_HILLS[k]}" fill="${FK.sprout || "#A8C870"}" stroke="${FINK}" stroke-width="1.1" stroke-linejoin="round"/></g>` +
      `<g fill="none" stroke="${FINK}" stroke-width="1.4" stroke-linejoin="round">${FRAME_IN[sh]}</g>` +
      `<circle cx="30" cy="41" r="6.6" fill="${FK.white || "#FFFDF7"}" stroke="${FINK}" stroke-width="1.2"/>` +
      `<text x="30" y="44.4" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="700" fill="${FINK}">${i + 1}</text>`;
  }
  const frameSvg = (i) => `<svg viewBox="0 0 60 62" aria-hidden="true">${frameBody(i)}</svg>`;
  /* 완성 카드 그림: 벽지 위에 두 줄, 한 줄에 액자 6개씩 */
  function wallSvg() {
    let fr = "";
    for (let i = 0; i < FRAME_MAX; i++) {
      const r = i < 6 ? 0 : 1, k = r ? i - 6 : i, SC = 1.12, x = 50 + k * 68 - 30 * SC, y = 14 + r * 92;
      fr += `<g class="pf-frame" transform="translate(${x.toFixed(1)} ${y}) scale(${SC})">${frameBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 440 200" aria-hidden="true"><rect x="2" y="2" width="436" height="196" rx="10" fill="#F6EEDD" stroke="${FINK}" stroke-width="2"/>` +
      `<path d="M2 186 H438" stroke="${FK.sand || "#DDBE8E"}" stroke-width="6"/>${fr}</svg>`;
  }
  const FRAME_ICON = '<svg viewBox="0 0 60 62" aria-hidden="true"><path class="pf-s" d="M30 4 L18 15 M30 4 L42 15"/><rect class="pf-o" x="9" y="14" width="42" height="44" rx="3"/><rect class="pf-h" x="16" y="21" width="28" height="30" rx="1.5"/></svg>';
  JN.puzzleFrames = { max: FRAME_MAX, svg: (i) => frameSvg(i) };   // 그림 모아 보기(시험·캡처)용

  JN.registerGame({
    id: "퍼즐", stages: STAGES, stageLabel: (st) => st.name, tune: (st, f) => tuneStage(st, f),
    hintHelp: { always: T("g.puzzle.hh.always"), button: T("g.puzzle.hh.button"), none: T("g.puzzle.hh.none") },
    parentNote: T("g.puzzle.parentNote"),
    /* 보호자 설정의 '액자 벽 비우기': 지우는 것은 이 아이의 액자 수(mem.frames)뿐이에요. 놀이 기록·그림 순서는 그대로 */
    memReset: { key: "frames", max: FRAME_MAX, label: T("g.puzzle.reset.label"), sub: T("g.puzzle.reset.sub"), button: T("g.puzzle.reset.btn"), confirm: T("g.puzzle.reset.confirm"), done: T("g.puzzle.reset.done"), nowKey: "g.puzzle.reset.now" },
    chart: { key: "time", label: T("common.time"), unit: T("common.unit.sec") },
    describe: (e) => U.fmtTime(e.time) + T("g.puzzle.describe", { n: e.pieces || "" }) + (e.restarts ? T("g.puzzle.describe.restart", { n: e.restarts }) : "") + (e.hints ? T("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => T("g.puzzle.intro", { n: st.cols * st.rows }),
    mount(ctx) {
      const lv = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      const cols = lv.cols, rows = lv.rows, n = cols * rows;
      board.classList.add("pz-board");
      if (mode === "always" || lv.guide) board.classList.add("always");

      /* 그림 한 장 (spot.js 의 장면을 처음 모습 그대로) */
      const sceneIdx = (mem.pscene | 0) % A.SCENES.length, scene = A.SCENES[sceneIdx];
      mem.pscene = (sceneIdx + 1) % A.SCENES.length;
      const items = scene.items.map(([type, x, y, s, c], i) => ({ id: i, type, x, y, s, c, flip: false }));
      const full = document.createElementNS(NS, "svg"); full.id = "pzFull"; full.setAttribute("viewBox", "0 0 400 300");
      A.renderScene(full, scene, items, "flat");
      const inner = full.innerHTML;
      function svgFor(vb, label) {
        const s = document.createElementNS(NS, "svg");
        s.setAttribute("viewBox", vb); s.setAttribute("preserveAspectRatio", "xMidYMid slice");
        if (label) s.setAttribute("aria-label", label); else s.setAttribute("aria-hidden", "true");
        s.innerHTML = inner; return s;
      }
      const cw = 400 / cols, ch = 300 / rows;
      const vbOf = (i) => [(i % cols) * cw, Math.floor(i / cols) * ch, cw, ch].map((v) => +v.toFixed(2)).join(" ");

      /* 화면 만들기: 왼쪽 위 = 원래 그림 + 그 옆에 조각 상자, 그 옆(또는 아래) = 맞출 판 */
      const ref = h("div", { class: "pz-ref" }, h("span", { class: "pz-ref-label", text: T("g.puzzle.ref") }));
      ref.appendChild(svgFor("0 0 400 300", T("g.puzzle.ref")));
      const tray = h("div", { class: "pz-top" }, ref);
      const grid = h("div", { class: "pz-grid", "aria-label": T("g.puzzle.grid.aria") });
      grid.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)"; grid.style.gridTemplateRows = "repeat(" + rows + ", 1fr)";
      board.append(tray, grid);
      const cells = [], pieces = [];
      for (let i = 0; i < n; i++) {
        const c = h("div", { class: "pz-cell", "data-i": i, role: "button", "aria-label": T("g.puzzle.cell.aria", { n: i + 1 }) });
        c.appendChild(svgFor(vbOf(i)));
        grid.appendChild(c); cells.push(c);
      }
      for (let i = 0; i < n; i++) {
        const p = h("button", { type: "button", class: "pz-piece", "data-i": i, "aria-label": T("g.puzzle.piece.aria") });
        p.appendChild(svgFor(vbOf(i)));
        pieces.push(p);
      }
      const placed = new Array(n).fill(false);
      let sel = -1, wrong = 0, hints = 0, restarts = 0, done = false, active = false, hintTimer = 0, drag = null;

      function fillTray() {
        let order = shuffle([...Array(n).keys()]);
        if (order.every((v, k) => v === k)) order = order.reverse();   // 처음부터 맞춰진 순서로 나오지 않게
        pieces.forEach((p) => { if (p.parentNode) p.parentNode.removeChild(p); });
        order.forEach((i) => tray.appendChild(pieces[i]));
      }
      fillTray();

      const status = h("span", { class: "pz-count", text: "" });
      /* 액자 벽 (상태 칸): 액자 그림 + n/12 */
      const framesNow = () => Math.max(0, Math.min(FRAME_MAX, mem.frames | 0));
      const fTxt = h("span", { class: "pf-n" }), fIcon = h("i", { class: "pf-i", "aria-hidden": "true", svg: FRAME_ICON });
      const frameBox = h("span", { class: "pf-wall" }, fIcon, fTxt);
      const paintFrames = () => { fTxt.textContent = framesNow() + "/" + FRAME_MAX; frameBox.setAttribute("aria-label", T("g.puzzle.wall", { n: framesNow(), max: FRAME_MAX })); };
      paintFrames();
      ctx.status(h("span", { class: "pz-status" }, status, frameBox));
      let frameGot = 0, completed = false, doneCard = null;
      /* 첫 판 손짓: 조각을 골랐으면 그 조각이 들어갈 자리, 아니면 상자 맨 앞 조각을 가리켜요 */
      const nudgeTarget = () => {
        if (done || !active || drag) return null;
        if (sel >= 0 && !placed[sel]) return cells[sel];
        return tray.querySelector(".pz-piece:not(.placed)");
      };
      const nudge = U.nudge(ctx, nudgeTarget);
      const paintCount = () => { status.textContent = T("g.puzzle.count", { a: placed.filter(Boolean).length, n }); };
      paintCount();
      const againBtn = h("button", { type: "button", class: "jn-btn", id: "pzAgain", text: T("g.puzzle.again") });
      ctx.bottom.appendChild(againBtn);

      function clearHint() { clearTimeout(hintTimer); pieces.forEach((p) => p.classList.remove("hint")); cells.forEach((c) => c.classList.remove("hint")); }
      function select(i) {
        pieces.forEach((p) => p.classList.remove("sel"));
        sel = i;
        if (i >= 0) pieces[i].classList.add("sel");
      }
      function place(i, cellIdx) {   // 조각 i 를 cellIdx 번째 자리에 놓기 (맞으면 붙고, 아니면 그대로 남아요)
        if (done || !active || placed[i] || placed[cellIdx]) return false;
        if (i !== cellIdx) {
          wrong++; nudge.wrong();   // 벌 없음: 기록에 '다른 자리에 놓아 봄'으로만 남고, 조각은 그대로예요
          const c = cells[cellIdx]; c.classList.add("nope"); setTimeout(() => c.classList.remove("nope"), 700);
          ctx.say(T("g.puzzle.say.nope"));
          return false;
        }
        placed[i] = true; clearHint(); select(-1); nudge.ok();
        pieces[i].classList.add("placed"); cells[i].classList.add("done");
        ctx.sound("ok"); paintCount();
        if (placed.every(Boolean)) finish(); else ctx.say(placed.filter(Boolean).length === 1 ? T("g.puzzle.say.first") : T("g.puzzle.say.more"));
        return true;
      }
      function finish() {
        done = true; clearHint(); nudge.stop();
        const time = ctx.timer.stop();
        againBtn.disabled = true;
        const grew = addFrame(), nf = framesNow();   // addFrame 이 저장(ctx.saveMem)까지 해요
        ctx.say(T("g.puzzle.say.done"));
        const fin = () => ctx.finish({ cleared: true, time, mistakes: wrong, hints, metrics: { pieces: n, restarts }, title: T("g.puzzle.title"),
          line: T("g.puzzle.line", { n }) + " " + T(completed ? "g.puzzle.line.full" : grew ? "g.puzzle.line.frame" : "g.puzzle.line.again", { n: nf, max: FRAME_MAX }), bestKey: lv.id, bestValue: U.r1(time) });
        ctx.later(() => { if (completed) showDone(fin); else fin(); }, JN.ms(900));
      }
      function addFrame() {   // 벽에 액자 하나 (12개가 다 걸렸으면 그대로)
        const k = framesNow();
        if (k >= FRAME_MAX) { ctx.saveMem(); return false; }
        mem.frames = k + 1; ctx.saveMem(); frameGot++; if (k + 1 >= FRAME_MAX) completed = true;
        paintFrames(); fIcon.innerHTML = frameSvg(k); fIcon.classList.add("pop");
        ctx.later(() => { fIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 액자 벽 완성 카드: 액자 12개 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "pfDoneOk" }, T("g.puzzle.done.ok"));
        doneCard = h("div", { class: "dw-done pf-done", id: "pfDone", role: "group", "aria-label": T("g.puzzle.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.puzzle.done.title") }), h("div", { class: "pf-donewall", "aria-hidden": "true", svg: wallSvg() }), h("p", { text: T("g.puzzle.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(T("g.puzzle.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }

      /* 조각: 끌어다 놓기 · 누르면 고르기 */
      pieces.forEach((p, i) => {
        p.addEventListener("pointerdown", (e) => {
          if (!active || done || placed[i]) return;
          drag = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, moving: false, ghost: null };
          try { p.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
        });
        p.addEventListener("pointermove", (e) => {
          if (!drag || drag.i !== i || drag.id !== e.pointerId) return;
          if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) {
            drag.moving = true; select(i); p.classList.add("lifting");
            const r = p.getBoundingClientRect(), g = h("div", { class: "pz-drag" });
            g.style.width = r.width + "px"; g.style.height = r.height + "px"; g.appendChild(svgFor(vbOf(i)));
            document.body.appendChild(g); drag.ghost = g;
          }
          if (drag.moving && drag.ghost) { const g = drag.ghost; g.style.left = (e.clientX - parseFloat(g.style.width) / 2) + "px"; g.style.top = (e.clientY - parseFloat(g.style.height) / 2) + "px"; }
        });
        const end = (e, cancel) => {
          if (!drag || drag.i !== i || drag.id !== e.pointerId) return;
          const d = drag; drag = null;
          p.classList.remove("lifting");
          if (d.ghost) d.ghost.remove();
          if (cancel) return;
          if (d.moving) {
            const el = document.elementFromPoint(e.clientX, e.clientY), cell = el && el.closest ? el.closest(".pz-cell") : null;
            if (cell) place(i, +cell.dataset.i);
          } else select(sel === i ? -1 : i);   // 톡 누르면 고르기 / 한 번 더 누르면 풀기
        };
        p.addEventListener("pointerup", (e) => end(e, false));
        p.addEventListener("pointercancel", (e) => end(e, true));
        p.addEventListener("click", (e) => { if (e.detail === 0 && active && !done && !placed[i]) select(sel === i ? -1 : i); });   // 키보드(Enter·Space)
      });
      cells.forEach((c, k) => U.onTap(c, () => { if (sel >= 0) place(sel, k); else if (!placed[k] && active && !done) { ctx.say(T("g.puzzle.say.pickfirst")); nudge.wrong(); } }));

      U.onTap(againBtn, () => {   // 다시 섞기: 놓은 조각을 모두 거두고 새로 섞어요 (벌 없음)
        if (done || !active) return;
        restarts++; clearHint(); select(-1);
        placed.fill(false);
        pieces.forEach((p) => p.classList.remove("placed", "sel"));
        cells.forEach((c) => c.classList.remove("done"));
        fillTray(); paintCount(); layout();
        ctx.say(T("g.puzzle.say.reshuffled"));
      });
      ctx.hint(mode === "button", () => {
        if (done || !active) return;
        const pick = tray.querySelector(".pz-piece:not(.placed)");   // 상자 맨 앞 조각 → 그 조각이 들어갈 자리를 알려 줘요
        const idx = pick ? +pick.dataset.i : -1;
        if (idx < 0) return;
        hints++; clearHint(); select(idx);
        pieces[idx].classList.add("hint"); cells[idx].classList.add("hint");
        hintTimer = setTimeout(clearHint, JN.ms(HINT_MS));
      });

      function layout() {
        const W = board.clientWidth - 16, H = board.clientHeight - 16;
        if (W < 60 || H < 60) return;
        const wide = W / H > 1.3, r = ch / cw;   // r = 조각 세로/가로
        board.classList.toggle("wide", wide);
        const minPw = Math.ceil(Math.max(56, 56 / r));   // 어느 조각이든 가로·세로 56px 이상
        let gw, left;
        if (wide) { gw = Math.floor(Math.min(H * 4 / 3, W * 0.6, 640)); left = W - gw - 12; }
        else { gw = Math.floor(Math.min(W, 640)); left = W; }
        /* 좁은 폰 세로(조각 상자 너비 360px 미만): 간격을 좁히고 원래 그림을 조금 줄여 조각이 한 줄에 4개 들어가게 → 맞출 판의 칸이 커져요 */
        const compact = !wide && left < 360;
        tray.style.gap = compact ? "4px" : "";
        const refW = compact ? (n >= 12 ? 96 : 76) : Math.round(U.clamp(left * (wide ? 0.24 : n >= 12 ? 0.36 : 0.28), 84, 170));   // 조각이 많을수록 원래 그림을 크게
        ref.style.width = refW + "px";
        let pw = Math.round(U.clamp(gw / cols * 0.65, minPw, 100));
        const setPieces = () => pieces.forEach((p) => { p.style.width = pw + "px"; p.style.height = Math.ceil(pw * r) + "px"; });
        setPieces();
        tray.style.width = Math.floor(left) + "px";
        const needH = Math.ceil(44 * rows + 8 + 3 * (rows - 1)), needW = Math.ceil(44 * cols + 8 + 3 * (cols - 1));
        if (wide) {
          /* 가로 폰(2026-12-02 끝까지 해 보기): 조각이 많으면(12·16) 조각 상자가 화면 아래로 넘쳐 화면 전체가 밀렸어요.
             넘치면 ① 조각을 56px 까지 ② 맞출 판을 칸 44px 까지 줄여 상자를 넓히고 ③ 그래도 넘치면 조각을 48px 까지 줄여요 */
          const needG = Math.max(needW, needH * 4 / 3), minP = Math.ceil(Math.max(48, 48 / r));
          for (let guard = 0; tray.offsetHeight > H && guard < 80; guard++) {
            if (pw > minPw) pw = Math.max(minPw, pw - 4);
            else if (gw - 8 >= needG) gw -= 8;
            else if (pw > minP) pw = Math.max(minP, pw - 4);
            else break;
            left = W - gw - 12; setPieces(); tray.style.width = Math.floor(left) + "px";
            ref.style.width = Math.round(U.clamp(left * 0.24, 76, 170)) + "px";
          }
        }
        if (!wide) {
          let topH = tray.offsetHeight;
          /* 좁은 폰 세로: 맞출 판의 칸이 44px 보다 작아지면 조각을 (56px 까지) 줄여서 판에 자리를 내줘요 */
          while (pw > minPw && Math.min(gw, (H - topH - 10) * 4 / 3) < Math.max(needW, needH * 4 / 3)) {
            pw = Math.max(minPw, pw - 4); setPieces(); topH = tray.offsetHeight;
          }
          gw = Math.floor(Math.max(120, Math.min(gw, (H - topH - 10) * 4 / 3)));
        }
        grid.style.width = gw + "px"; grid.style.height = Math.round(gw * 0.75) + "px";
      }
      layout();
      return {
        start() { active = true; ctx.timer.start(); ctx.say(T("g.puzzle.say.begin")); nudge.arm(); },
        resize: layout,
        destroy() { active = false; done = true; clearHint(); nudge.stop(); if (drag && drag.ghost) drag.ghost.remove(); drag = null; },
        test: {
          state: () => ({ n, placed: placed.filter(Boolean).length, sel, done, wrong }),
          frames: () => ({ frames: framesNow(), frameGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(), done, wrong }),
          pieces: () => [...tray.querySelectorAll(".pz-piece:not(.placed)")].map((p) => +p.dataset.i),
        },
      };
    },
  });
})();
