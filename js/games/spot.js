/* 다른 그림 찾기 — 두 그림에서 다른 곳 찾기.
   단계가 오를수록 그림이 복잡해지고 그림체가 바뀌어요 (굵은 선 → 색면 → 색면+그림자 → 수채화 → 연필 스케치 → 사진).
   장면 그림은 원래 놀이의 데이터를 그대로 옮겼고, 1~2단계 '굵은 선'은 먹색 테두리를 더했어요.
   - 풍선 다발(수집, 보충 기획 3-2, 2026-11-29): 한 판을 끝낼 때마다 풍선이 정해진 순서대로 하나씩 늘어요(무작위 아님, 12개).
     다른 곳 아닌 데를 몇 번 눌렀든 한 판을 끝까지 하면 1개(벌 없음). 12개가 다 모이면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '풍선 다발 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요 (바깥으로 보내지 않아요). 점수·순위 없음.
   - 첫 판 손짓 도우미(2026-11-29): 이 놀이를 처음 하는 아이에게만, 다른 곳 아닌 데를 두 번 누르거나 한참 가만있으면
     손 그림이 아직 못 찾은 다른 곳 하나를 가리켜요. */
"use strict";
(function () {
  const U = JN.util, h = U.h, rnd = U.rnd, shuffle = U.shuffle, T = JN.t;   // T: 화면 글자는 lang/ko.js 에서
  const CONF = {
    levels: [
      { style: "line", items: [3, 5], props: 0, diffs: 3, kinds: ["remove", "color"] },
      { style: "line", items: [6, 8], props: 0, diffs: 3, kinds: ["remove", "color"] },
      { style: "flat", items: [8, 12], props: 0, diffs: 4, kinds: ["remove", "color", "scale", "move"] },
      { style: "flat2", items: null, props: 0, diffs: 5, kinds: ["color", "scale", "move", "remove", "flip"] },
      { style: "water", items: null, props: 6, diffs: 5, kinds: ["scale", "move", "flip", "pattern", "prop", "color"] },
      { style: "sketch", items: null, props: 8, diffs: 6, kinds: ["move", "flip", "pattern", "prop", "scale", "color"] },
      { style: "photo", diffs: 5, kinds: ["color", "erase", "flip", "scale"] },
      { style: "photo", diffs: 7, kinds: ["color", "erase", "flip", "scale"] },
    ],
    styleNames: { line: T("g.spot.style.line"), flat: T("g.spot.style.flat"), flat2: T("g.spot.style.flat2"), water: T("g.spot.style.water"), sketch: T("g.spot.style.sketch"), photo: T("g.spot.style.photo") },
    photoFolder: "photos/", photoAnswerFile: "photos/정답.json",
  };
  const STAGES = CONF.levels.map((l, i) => Object.assign({ id: "s" + (i + 1), name: T("g.spot.stage", { style: CONF.styleNames[l.style], n: l.diffs }) }, l));
  // 그림 색 (art.js 색 이름에서 가져와요)
  const K = Art.COLORS;
  /* 2026-11-29 맑고 진한 색: 다른 그림 찾기·퍼즐·달라진 그림 장면에만 써요.
     색끼리 RGB 거리 95 이상(색 바꾸기 차이가 눈에 잘 띄게) */
  const G = "#49B649", S = "#3A8EE0", Y = "#FFC72C", A = "#F2603C", P = "#A35FD6", I = Art.INK, W = "#FFFFFF";
  const LINE = I;                // 윤곽선 = 디자인 가이드 연필 선색 #4A3F37 (모든 그림 단계 공통)
  const LINE_DARK = K.paper;     // 어두운 장면(우주)에서는 밝은 윤곽선
  const LINE_W = 3.6;            // 윤곽선 굵기 (그림 400칸 기준 ≈ 화면 3~4px)
  const PALETTE = [G, S, Y, A, P];

  /* ---------- 장면 데이터 (원래 놀이에서 그대로) ---------- */
  const star5 = (ro, ri) => { let p=[]; for (let i=0;i<10;i++){ const r = i%2?ri:ro, a = -Math.PI/2 + i*Math.PI/5; p.push((r*Math.cos(a)).toFixed(1)+','+(r*Math.sin(a)).toFixed(1)); } return p.join(' '); };
  /* ---------- 물건 그림 (2026-11-29 '선명한 그림책 스티커' 그림체) ----------
     굵고 또렷한 먹선 + 맑고 진한 색 + 큰 덩어리. 살아 있는 것(해·구름·새·물고기·게·토끼·불가사리·별·달)엔 작은 웃는 얼굴. 버섯은 유명 게임 버섯과 닮지 않게 얼굴 없음(법률 점검 🟡 반영).
     얼굴은 늘 눈 → 코(있으면) → 입 순서로 위에서 아래(겹치지 않게). 새 캐릭터 아님(이름·설정 없는 흔한 사물·동물). */
  const BLUSH = "#FF9DA8", LITE = "rgba(255,255,255,.55)";
  const eye = (x, y, r = 2.3) => `<ellipse cx="${x}" cy="${y}" rx="${(r * 0.85).toFixed(2)}" ry="${r}" fill="${I}"/><circle cx="${(x + r * 0.35).toFixed(2)}" cy="${(y - r * 0.4).toFixed(2)}" r="${(r * 0.38).toFixed(2)}" fill="#fff"/>`;
  const smile = (x, y, w = 4, open) => open
    ? `<path d="M${x - w} ${y} Q${x} ${y + w * 1.3} ${x + w} ${y} Z" fill="#C8463A" stroke="${I}" stroke-width="1.3" stroke-linejoin="round"/>`
    : `<path d="M${x - w} ${y} Q${x} ${y + w * 0.95} ${x + w} ${y}" fill="none" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>`;
  const cheeks = (x1, x2, y, r = 2.6) => `<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${(r * 0.62).toFixed(2)}" fill="${BLUSH}" opacity=".85"/><ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${(r * 0.62).toFixed(2)}" fill="${BLUSH}" opacity=".85"/>`;
  const face = (y, gap = 5, r = 2.3, open) => eye(-gap, y, r) + eye(gap, y, r) + cheeks(-gap - 3.2, gap + 3.2, y + r + 2.4) + smile(0, y + r + 2.2, gap * 0.62, open);
  const alt = (c) => (c === Y ? A : Y);
  const DRAW = {
    sun: c => `<g fill="${c === Y ? "#FFA62B" : c}">${[0,1,2,3,4,5,6,7,8,9].map(i=>{const a=i*Math.PI/5, r1=17, r2=26, w=.22;return `<path d="M${(r1*Math.cos(a-w)).toFixed(1)} ${(r1*Math.sin(a-w)).toFixed(1)} L${(r2*Math.cos(a)).toFixed(1)} ${(r2*Math.sin(a)).toFixed(1)} L${(r1*Math.cos(a+w)).toFixed(1)} ${(r1*Math.sin(a+w)).toFixed(1)} Z"/>`}).join('')}</g><circle r="16" fill="${c}"/>${face(-2, 5.5, 2.4, true)}`,
    cloud: c => `<path d="M-20 9 Q-27 9 -26 2 Q-25 -5 -17 -4 Q-16 -14 -6 -14 Q1 -20 9 -14 Q18 -15 19 -6 Q27 -5 26 3 Q25 9 19 9 Z" fill="${c}"/>${eye(-5, -1, 1.7)}${eye(5, -1, 1.7)}${smile(0, 2.6, 2.6)}${cheeks(-9.5, 9.5, 3.4, 2.1)}`,
    tree: c => `<path d="M-5 11 Q-4 17 -7 24 H7 Q4 17 5 11 Z" fill="${K.bark || "#7A5A44"}"/><path d="M0 -26 Q11 -27 14 -17 Q24 -15 22 -4 Q27 6 17 11 Q11 18 0 13 Q-11 18 -17 11 Q-27 6 -22 -4 Q-24 -15 -14 -17 Q-11 -27 0 -26 Z" fill="${c}"/><circle cx="10" cy="-14" r="3.3" fill="#E8463A"/><circle cx="-14" cy="0" r="3.3" fill="#E8463A"/><circle cx="12" cy="6" r="3.3" fill="#E8463A"/>`,
    flower: c => `<path d="M0 2 V24" stroke="#3E8E3A" stroke-width="3.2" stroke-linecap="round"/><path d="M0 16 Q-11 10 -13 17 Q-6 21 0 16 Z M0 19 Q10 12 13 19 Q6 23 0 19 Z" fill="#5DBB4A"/><g fill="${c}">${[0,1,2,3,4,5].map(i=>{const a=-Math.PI/2+i*Math.PI/3;return `<ellipse cx="${(9*Math.cos(a)).toFixed(1)}" cy="${(-6+9*Math.sin(a)).toFixed(1)}" rx="6.4" ry="5.4" transform="rotate(${(i*60+90)} ${(9*Math.cos(a)).toFixed(1)} ${(-6+9*Math.sin(a)).toFixed(1)})"/>`}).join('')}</g><circle cy="-6" r="5.6" fill="${alt(c)}"/><circle cx="-1.8" cy="-7.8" r="1.6" fill="#fff" opacity=".7"/>`,
    ball: c => `<circle r="16" fill="${c}"/><path d="M-16 0 A16 16 0 0 0 16 0 A16 7 0 0 1 -16 0 Z" fill="#fff"/><path d="M-6 -15 Q-12 0 -6 15 L6 15 Q12 0 6 -15 Z" fill="${alt(c)}" opacity=".95"/><circle cx="-6" cy="-7" r="3.4" fill="#fff" opacity=".6"/>`,
    bird: c => `<path d="M-12 -2 L-25 -11 L-23 6 Z" fill="${c}"/><ellipse cx="-1" cy="1" rx="15" ry="12" fill="${c}"/><ellipse cx="0" cy="5" rx="9" ry="6.5" fill="#fff" opacity=".75"/><circle cx="10" cy="-7" r="9" fill="${c}"/><path d="M-9 -1 Q-3 -12 5 -1 Q-2 4 -9 -1 Z" fill="${alt(c)}" opacity=".9"/><path d="M18 -9 L27 -6 L18 -3 Z" fill="#FF9F1C"/>${eye(12, -9, 2.2)}<ellipse cx="13" cy="-3.5" rx="2.3" ry="1.4" fill="${BLUSH}"/>`,
    slide: c => `<path d="M-18 -20 V24 M-8 -20 V24" stroke="#8A5A3C" stroke-width="3.4" stroke-linecap="round"/><path d="M-18 -10 H-8 M-18 0 H-8 M-18 10 H-8" stroke="#8A5A3C" stroke-width="2.6"/><path d="M-12 -24 H-4 Q4 -24 9 -6 Q14 14 27 18 L25 25 Q8 22 3 -4 Q0 -16 -12 -16 Z" fill="${c}"/><path d="M-10 -20 H-5 Q1 -20 5 -6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
    bench: c => `<rect x="-23" y="-13" width="46" height="7" rx="3" fill="${c}"/><rect x="-23" y="-2" width="46" height="7" rx="3" fill="${c}"/><rect x="-18" y="5" width="5" height="15" rx="1.5" fill="#6B4A35"/><rect x="13" y="5" width="5" height="15" rx="1.5" fill="#6B4A35"/><path d="M-19 -11 H10 M-19 0 H6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`,
    kite: c => `<path d="M0 -24 L16 -4 L0 14 L-16 -4 Z" fill="${c}"/><path d="M0 -24 L16 -4 L0 -4 Z M0 -4 L-16 -4 L0 14 Z" fill="#fff" opacity=".45"/><path d="M0 14 q9 5 6 12 q-3 6 10 9" stroke="${I}" stroke-width="1.6" fill="none"/><path d="M3 24 l5 -3 l-1 6 Z M12 33 l5 -2 l-2 5 Z" fill="${alt(c)}"/>`,
    boat: c => `<path d="M0 7 V-26" stroke="#6B4A35" stroke-width="2.6"/><path d="M3 -24 Q18 -8 20 3 H3 Z" fill="#fff"/><path d="M-3 -20 Q-14 -8 -15 1 H-3 Z" fill="${alt(c)}"/><path d="M0 -26 L-10 -23 L0 -20 Z" fill="#E8463A"/><path d="M-25 5 H25 L16 19 H-16 Z" fill="${c}"/><path d="M-21 10 H21" stroke="#fff" stroke-width="2.4"/><circle cx="-9" cy="14" r="2" fill="#fff"/><circle cx="0" cy="14" r="2" fill="#fff"/><circle cx="9" cy="14" r="2" fill="#fff"/>`,
    umbrella: c => `<path d="M0 -1 V24 Q0 28 -4 28" stroke="#6B4A35" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M-26 0 Q-24 -20 0 -21 Q24 -20 26 0 Q20 -4 13 0 Q6 -4 0 0 Q-6 -4 -13 0 Q-20 -4 -26 0 Z" fill="${c}"/><path d="M-13 0 Q-11 -18 0 -21 Q-5 -10 -6 -1 Z M13 0 Q11 -18 0 -21 Q5 -10 6 -1 Z" fill="#fff" opacity=".8"/>`,
    crab: c => `<path d="M-13 9 L-23 16 M13 9 L23 16 M-14 5 L-25 8 M14 5 L25 8" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/><path d="M-20 -6 Q-28 -14 -21 -19 Q-18 -12 -14 -14 Q-12 -6 -20 -6 Z M20 -6 Q28 -14 21 -19 Q18 -12 14 -14 Q12 -6 20 -6 Z" fill="${c}"/><ellipse cy="5" rx="16" ry="11" fill="${c}"/><path d="M-5 -3 V-11 M5 -3 V-11" stroke="${I}" stroke-width="1.8"/><circle cx="-5" cy="-12.5" r="4" fill="#fff"/><circle cx="5" cy="-12.5" r="4" fill="#fff"/>${eye(-5, -12.5, 2)}${eye(5, -12.5, 2)}${cheeks(-9, 9, 4.5, 2.4)}${smile(0, 4.5, 4, true)}`,
    shell: c => `<path d="M0 14 L-17 -2 Q-16 -18 0 -18 Q16 -18 17 -2 Z" fill="${c}"/><path d="M0 14 L-10 -14 M0 14 L0 -17 M0 14 L10 -14 M0 14 L-15 -6 M0 14 L15 -6" stroke="#fff" stroke-width="1.6" opacity=".8"/><path d="M-6 14 H6 L4 18 H-4 Z" fill="${c}"/>`,
    starfish: c => `<polygon points="${star5(19,8.5)}" fill="${c}"/><g fill="#fff" opacity=".6"><circle cx="0" cy="-12" r="1.4"/><circle cx="-12" cy="-3" r="1.4"/><circle cx="12" cy="-3" r="1.4"/><circle cx="-7" cy="10" r="1.4"/><circle cx="7" cy="10" r="1.4"/></g>${eye(-3.3, -1.5, 1.8)}${eye(3.3, -1.5, 1.8)}${smile(0, 2.2, 2.5)}`,
    bucket: c => `<path d="M-13 -8 Q0 -26 13 -8" stroke="${I}" stroke-width="2.2" fill="none"/><path d="M-15 -8 H15 L11 16 H-11 Z" fill="${c}"/><ellipse cy="-8" rx="15" ry="4" fill="#FFD98A"/><path d="M-13 1 H13" stroke="#fff" stroke-width="2.6" opacity=".8"/><path d="M16 -20 L9 -6" stroke="#E8463A" stroke-width="3" stroke-linecap="round"/>`,
    cup: c => `<path d="M9 -5 Q20 -5 18 4 Q16 10 9 9" stroke="${c}" stroke-width="4" fill="none"/><path d="M-13 -11 H9 V8 Q9 15 2 15 H-6 Q-13 15 -13 8 Z" fill="${c}"/><path d="M-2 -1 q-3 -4 -5.5 -1 q-2 3 5.5 8 q7.5 -5 5.5 -8 q-2.5 -3 -5.5 1 Z" fill="#fff" opacity=".85"/><path d="M-6 -15 q-2 -3 0 -6 M0 -15 q-2 -3 0 -6" stroke="${I}" stroke-width="1.3" fill="none" opacity=".5"/>`,
    pot: c => `<rect x="-26" y="-5" width="9" height="5" rx="2.5" fill="#6B4A35"/><rect x="17" y="-5" width="9" height="5" rx="2.5" fill="#6B4A35"/><rect x="-18" y="-9" width="36" height="23" rx="5" fill="${c}"/><path d="M-20 -14 Q0 -22 20 -14 L20 -10 H-20 Z" fill="${c}"/><circle cy="-19" r="3.4" fill="#6B4A35"/><path d="M-12 -2 H12" stroke="#fff" stroke-width="2.4" opacity=".6"/>`,
    apple: c => `<path d="M0 -9 Q-6 -15 -13 -11 Q-22 -4 -17 9 Q-12 19 -4 17 Q0 15 4 17 Q12 19 17 9 Q22 -4 13 -11 Q6 -15 0 -9 Z" fill="${c}"/><path d="M0 -9 Q1 -15 3 -19" stroke="#6B4A35" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M3 -16 Q11 -22 15 -16 Q9 -11 3 -16 Z" fill="${c === G ? Y : "#5DBB4A"}"/><ellipse cx="-9" cy="-3" rx="3.2" ry="5" fill="#fff" opacity=".55" transform="rotate(20 -9 -3)"/>`,
    clock: c => `<circle r="19" fill="${c}"/><circle r="14" fill="#fff"/>${[0,1,2,3].map(i=>{const a=i*Math.PI/2;return `<circle cx="${(10.5*Math.cos(a)).toFixed(1)}" cy="${(10.5*Math.sin(a)).toFixed(1)}" r="1.5" fill="${I}"/>`}).join('')}<path d="M0 0 V-9 M0 0 H7" stroke="${I}" stroke-width="2.6" stroke-linecap="round"/><circle r="2" fill="#E8463A"/><path d="M-13 -16 L-18 -21 M13 -16 L18 -21" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
    plate: c => `<ellipse cy="5" rx="24" ry="8.5" fill="${c}"/><ellipse cy="4" rx="18" ry="5.6" fill="#fff"/><path d="M-11 2 Q-12 -6 -3 -7 Q4 -10 9 -4 Q14 0 8 4 Q0 7 -11 2 Z" fill="#fff"/><circle cx="0" cy="-2" r="4.4" fill="#FFB31A"/>`,
    kettle: c => `<path d="M13 3 L25 -9" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/><path d="M-9 -12 Q0 -25 9 -12" stroke="${I}" stroke-width="2.6" fill="none"/><path d="M-16 13 Q-18 -11 0 -11 Q18 -11 16 13 Z" fill="${c}"/><ellipse cy="-11" rx="7" ry="2.5" fill="${c}"/><path d="M-10 3 H10" stroke="#fff" stroke-width="2.4" opacity=".6"/>`,
    mushroom: c => `<path d="M-8 -1 Q-10 16 -6 17 H6 Q10 16 8 -1 Z" fill="#FFF3DC"/><path d="M-21 1 Q-22 -21 0 -21 Q22 -21 21 1 Q0 6 -21 1 Z" fill="${c}"/><circle cx="-10" cy="-10" r="3.6" fill="#fff"/><circle cx="6" cy="-14" r="3" fill="#fff"/><circle cx="13" cy="-5" r="2.4" fill="#fff"/><path d="M-5 4 Q-6 12 -4 14" stroke="#E8D3B0" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    rabbit: c => `<ellipse cx="-3" cy="10" rx="14" ry="12" fill="${c}"/><circle cx="-17" cy="11" r="4.4" fill="${c === W ? "#FFD6E0" : W}"/><ellipse cx="3" cy="-22" rx="4.3" ry="11" fill="${c}"/><ellipse cx="13" cy="-21" rx="4.3" ry="11" fill="${c}" transform="rotate(18 13 -21)"/><ellipse cx="3" cy="-21" rx="1.9" ry="7" fill="#FFB3C4"/><ellipse cx="13" cy="-20" rx="1.9" ry="7" fill="#FFB3C4" transform="rotate(18 13 -20)"/><circle cx="7" cy="-5" r="11" fill="${c}"/>${eye(3.5, -7, 1.9)}${eye(11, -7, 1.9)}<ellipse cx="7.3" cy="-2.6" rx="1.7" ry="1.2" fill="#F07890"/><path d="M5 -0.4 Q7.3 1.8 9.6 -0.4" fill="none" stroke="${I}" stroke-width="1.3" stroke-linecap="round"/>${cheeks(0.3, 14.3, -1.6, 2)}`,
    butterfly: c => `<g fill="${c}"><path d="M-1 -2 Q-12 -22 -22 -12 Q-24 -2 -2 0 Z"/><path d="M1 -2 Q12 -22 22 -12 Q24 -2 2 0 Z"/><path d="M-1 1 Q-18 2 -14 13 Q-6 17 -1 3 Z"/><path d="M1 1 Q18 2 14 13 Q6 17 1 3 Z"/></g><g fill="#fff" opacity=".8"><circle cx="-13" cy="-9" r="3"/><circle cx="13" cy="-9" r="3"/><circle cx="-9" cy="8" r="2"/><circle cx="9" cy="8" r="2"/></g><rect x="-2" y="-12" width="4" height="24" rx="2" fill="${I}"/><path d="M-1 -12 Q-4 -19 -8 -20 M1 -12 Q4 -19 8 -20" stroke="${I}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    rock: c => `<path d="M-20 11 Q-23 -5 -8 -11 Q6 -18 17 -6 Q24 6 15 12 Z" fill="${c}"/><path d="M-10 -6 Q-2 -11 6 -9" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/><path d="M-4 4 l3 2 M8 0 l2 3" stroke="${I}" stroke-width="1.3" opacity=".5"/>`,
    planet: c => `<ellipse rx="27" ry="7" fill="none" stroke="${alt(c)}" stroke-width="4" transform="rotate(-20)"/><circle r="16" fill="${c}"/><path d="M-15 -4 Q0 -8 15 -4 M-14 6 Q0 2 14 6" stroke="#fff" stroke-width="2.4" fill="none" opacity=".5"/><path d="M-27 0 A27 7 0 0 0 27 0" fill="none" stroke="${alt(c)}" stroke-width="4" transform="rotate(-20)"/>`,
    star: c => `<polygon points="${star5(18,8.5)}" fill="${c}"/>${eye(-3, -1, 1.6)}${eye(3, -1, 1.6)}${smile(0, 2.4, 2.2)}`,
    rocket: c => `<g transform="rotate(30)"><path d="M-9 4 L-18 18 L-9 13 Z M9 4 L18 18 L9 13 Z" fill="#E8463A"/><path d="M-6 12 Q0 30 6 12 Z" fill="#FFB31A"/><path d="M-3 12 Q0 22 3 12 Z" fill="#FFE66B"/><path d="M0 -27 Q11 -13 10 12 H-10 Q-11 -13 0 -27 Z" fill="${c}"/><path d="M0 -27 Q6 -20 8 -14 H-8 Q-6 -20 0 -27 Z" fill="#E8463A"/><circle cy="-3" r="5.4" fill="#7FD3FF"/><circle cx="-1.6" cy="-4.6" r="1.6" fill="#fff"/></g>`,
    moon: c => `<path d="M8 -16 A18 18 0 1 0 8 16 A17 17 0 0 1 8 -16 Z" fill="${c}"/><path d="M-9 -4 q2.5 2.4 5 0" fill="none" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>${smile(-6, 4, 2.2)}<ellipse cx="-10.5" cy="1.5" rx="2" ry="1.3" fill="${BLUSH}"/>`,
    satellite: c => `<path d="M0 -7 V-16" stroke="#fff" stroke-width="2"/><circle cy="-17" r="2.6" fill="#FFB31A"/><rect x="-27" y="-5" width="17" height="10" rx="1.5" fill="#3D8FD6" stroke="#fff" stroke-width="1.2"/><rect x="10" y="-5" width="17" height="10" rx="1.5" fill="#3D8FD6" stroke="#fff" stroke-width="1.2"/><path d="M-21 -5 V5 M-15 -5 V5 M16 -5 V5 M22 -5 V5" stroke="#fff" stroke-width="1" opacity=".7"/><rect x="-8" y="-8" width="16" height="16" rx="3" fill="${c}"/><circle r="3.2" fill="#fff" opacity=".8"/>`,
    comet: c => `<path d="M-3 -7 L-30 -20 L-20 -9 L-32 -6 L-6 4 Z" fill="${c}" opacity=".6"/><circle r="9" fill="${c}"/><circle cx="-2.5" cy="-2.5" r="2.6" fill="#fff" opacity=".7"/>`,
    fish: c => `<path d="M-12 0 L-25 -11 Q-21 0 -25 11 Z" fill="${c}"/><path d="M-2 -10 Q4 -18 10 -9 Z" fill="${c}"/><ellipse rx="16" ry="11" fill="${c}"/><path d="M-6 -9 Q-1 0 -6 9 M-1 -10 Q4 0 -1 10" stroke="#fff" stroke-width="2.2" fill="none" opacity=".6"/>${eye(8, -2.5, 2.4)}<path d="M10 4.5 Q12.5 6.5 15 4.5" fill="none" stroke="${I}" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="6.5" cy="3.5" rx="2" ry="1.3" fill="${BLUSH}"/>`,
  };
  // 좌우가 다르게 생긴 물건만 '방향 뒤집기'가 가능해요
  const ASYM = new Set(['bird','slide','boat','cup','apple','clock','kettle','rabbit','rock','planet','rocket','moon','comet','fish']);
  
  // ---------- 장면 ----------
  function spaceDots(){ let s='', seed=7; const r=()=>{ seed=(seed*9301+49297)%233280; return seed/233280; };
    for (let i=0;i<40;i++) s += `<circle cx="${(r()*400).toFixed(0)}" cy="${(r()*300).toFixed(0)}" r="${(0.8+r()*1.2).toFixed(1)}" fill="${['#fff','#FFE66B','#9FE3FF','#FFB3D9'][i%4]}" opacity=".75"/>`; return s; }
  const TUFTS = `<path d="M14 296 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/><path d="M112 222 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/><path d="M199 294 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/><path d="M262 224 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/><path d="M324 296 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/><path d="M384 230 q2 -10 4 -1 q2 -12 4 0 q2 -9 4 1" fill="none" stroke="#5FA83F" stroke-width="2.2" stroke-linecap="round"/>`;
  const SCENES = [
    {name:'놀이터', bg:`<rect width="400" height="190" fill="__SKY__"/><path d="M0 170 Q60 140 130 160 Q200 132 270 156 Q340 138 400 152 V200 H0Z" fill="#A9DD86"/><g fill="#7CC35A"><circle cx="40" cy="166" r="14"/><circle cx="60" cy="168" r="10"/><circle cx="300" cy="158" r="13"/><circle cx="318" cy="161" r="9"/></g><rect y="186" width="400" height="114" fill="#B8E58F"/><path d="M0 186 Q100 178 200 188 T400 184" fill="none" stroke="#93D16B" stroke-width="4"/><path d="M0 238 Q100 230 200 240 T400 236 M0 280 Q100 272 200 282 T400 278" fill="none" stroke="#A7DC80" stroke-width="10" opacity=".7"/>`, deco: TUFTS,
     items:[['sun',48,45,1.15,Y],['cloud',150,42,1.1,W],['kite',252,58,1.15,A],['cloud',345,40,1,W],['bird',170,118,1,P],['tree',345,150,1.75,G],
            ['slide',85,175,1.7,A],['bench',225,205,1.4,S],['ball',155,262,1.05,P],['flower',40,258,1.05,P],['flower',290,258,1.05,A],['butterfly',365,262,.95,Y]]},
    {name:'바닷가', bg:`<rect width="400" height="130" fill="__SKY__"/><rect y="128" width="400" height="80" fill="#4FB8EC"/><path d="M0 130 Q25 122 50 130 T100 130 T150 130 T200 130 T250 130 T300 130 T350 130 T400 130" stroke="#fff" stroke-width="3.5" fill="none"/><path d="M20 160 q10 -5 20 0 M120 185 q10 -5 20 0 M300 190 q10 -5 20 0 M340 150 q10 -5 20 0" stroke="#BDE9FF" stroke-width="3" fill="none" stroke-linecap="round"/><rect y="204" width="400" height="96" fill="#FFE2A0"/><path d="M0 206 Q50 196 100 207 T200 205 T300 207 T400 204" fill="none" stroke="#fff" stroke-width="5"/><g fill="#F0C46E"><circle cx="40" cy="290" r="2.4"/><circle cx="120" cy="246" r="2"/><circle cx="228" cy="292" r="2.4"/><circle cx="330" cy="262" r="2"/><circle cx="385" cy="292" r="2.4"/></g>`,
     items:[['sun',350,45,1.15,Y],['cloud',90,42,1.1,W],['cloud',225,36,.95,W],['bird',160,92,.9,P],['boat',280,150,1.5,A],['fish',95,172,1.05,Y],
            ['umbrella',60,232,1.6,G],['crab',200,262,1.15,A],['shell',305,272,.95,P],['starfish',362,236,1,Y],['bucket',135,272,1,S],['ball',255,226,.95,P]]},
    {name:'부엌', bg:`<rect width="400" height="300" fill="#FFF0D4"/><g fill="#FFD9A8" opacity=".8">${[...Array(6).keys()].map(r=>[...Array(10).keys()].map(c=>`<circle cx="${20+c*40+(r%2)*20}" cy="${16+r*32}" r="3"/>`).join('')).join('')}</g><rect x="28" y="18" width="124" height="88" rx="8" fill="#BDE6FA" stroke="#fff" stroke-width="7"/><path d="M90 18 V106 M28 62 H152" stroke="#fff" stroke-width="5"/><rect x="168" y="102" width="224" height="9" rx="4" fill="#C8875A"/><rect y="196" width="400" height="14" fill="#E8875F"/><rect y="210" width="400" height="90" fill="#FFD3B8"/><path d="M100 214 V300 M200 214 V300 M300 214 V300" stroke="#fff" stroke-width="4"/><g fill="#C8875A"><circle cx="88" cy="232" r="3.5"/><circle cx="112" cy="232" r="3.5"/><circle cx="288" cy="232" r="3.5"/><circle cx="312" cy="232" r="3.5"/></g>`,
     items:[['clock',340,48,1.15,S],['flower',90,84,.85,A],['cup',198,84,.95,S],['apple',252,86,.85,A],['cup',305,84,.95,Y],
            ['pot',65,176,1.35,G],['kettle',170,174,1.3,P],['plate',262,188,1.2,S],['apple',338,178,.95,G],['ball',125,262,.9,Y],['fish',290,262,.95,S]]},
    {name:'숲', bg:`<rect width="400" height="150" fill="__SKY__"/><g fill="#8FCB76"><path d="M0 140 Q60 96 130 124 Q210 88 290 118 Q350 98 400 114 V160 H0Z"/></g><g fill="#6DB654"><path d="M20 140 l14 -34 l14 34 Z M250 128 l12 -30 l12 30 Z M372 126 l12 -30 l12 30 Z"/></g><rect y="146" width="400" height="154" fill="#B3DF8E"/><path d="M0 146 Q100 138 200 148 T400 144" fill="none" stroke="#93CF6E" stroke-width="4"/><path d="M60 300 Q120 230 200 210 Q260 196 300 160" fill="none" stroke="#E9D3A1" stroke-width="22" stroke-linecap="round" opacity=".8"/>`, deco: TUFTS,
     items:[['sun',60,45,1.1,Y],['cloud',200,40,1.1,W],['bird',320,58,.95,S],['tree',42,148,1.7,G],['tree',335,138,1.8,G],['tree',190,126,1.35,G],
            ['butterfly',122,180,.95,P],['mushroom',100,248,1.15,A],['rabbit',250,230,1.3,W],['flower',42,275,.9,Y],['flower',365,262,.9,P],['rock',300,282,1,'#A9A9B8'],['mushroom',185,278,.85,S]]},
    {name:'우주', dark:true, bg:`<defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E2A66"/><stop offset="1" stop-color="#4A2C7A"/></linearGradient></defs><rect width="400" height="300" fill="url(#spg)"/><ellipse cx="300" cy="120" rx="160" ry="60" fill="#6A4FB8" opacity=".25"/>${spaceDots()}`,
     items:[['planet',80,72,1.35,A],['star',165,48,.9,Y],['moon',330,60,1.25,Y],['star',262,108,.8,W],['rocket',200,165,1.55,W],['star',48,205,.9,S],
            ['comet',335,195,1.15,S],['satellite',100,255,1.15,P],['planet',272,255,1.05,G],['star',372,282,.75,Y],['star',185,275,.8,P]]},
  ];
  
  // 바닥에 놓인 물건 (색면+그림자 그림체에서 그림자를 그려요)
  const GROUNDED = new Set(['tree','flower','slide','bench','umbrella','crab','shell','starfish','bucket','pot','kettle','mushroom','rabbit','rock','ball','cup','apple','plate']);
  const PROP_TYPES = ['star','flower','shell','ball','butterfly','apple'];
  // 동그란 몸통이 있는 물건 (밝은 터치를 얹어요)
  const SHINY = new Set(['ball','apple','planet','mushroom','pot','kettle','bucket','tree','fish','rabbit']);

  /* ---------- 풍선 다발 12개 (정해진 순서) ----------
     풍선 모양 4가지(둥근·하트·길쭉한·네모난) × 색 3가지 + 가운데 번호. 색만으로 구별하지 않게 모양과 번호가 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불 조각·별·양말·기차 칸·꿀단지…)과 겹치지 않게 '풍선'이에요. 얼굴 없음(새 캐릭터 아님) */
  const BAL_MAX = 12;
  const BAL_SHAPES = [
    `<ellipse cx="30" cy="22" rx="15" ry="17"/>`,                                                         // 둥근 풍선
    `<path d="M30 39 C22 32 13 26 13 16 C13 9 18 5 23 5 C26.5 5 29 7 30 10 C31 7 33.5 5 37 5 C42 5 47 9 47 16 C47 26 38 32 30 39Z"/>`,   // 하트 풍선
    `<ellipse cx="30" cy="21" rx="10.5" ry="18"/>`,                                                        // 길쭉한 풍선
    `<path d="M19 6 H41 Q46 6 46 11 V30 Q46 37 37 38 H23 Q14 37 14 30 V11 Q14 6 19 6Z"/>`];                // 네모난 풍선
  const BAL_COLORS = [K.sky || "#82ADD3", K.apricot || "#EB9468", K.leaf || "#76A03E"];
  function balloonBody(i, noString) {
    const k = i % 4, c = BAL_COLORS[Math.floor(i / 4) % 3];
    return (noString ? "" : `<path d="M30 42 Q25 49 31 53 Q36 57 30 60" fill="none" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>`) +
      `<path d="M27.5 43.5 L30 38.5 L32.5 43.5Z" fill="${c}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<g fill="${c}" stroke="${I}" stroke-width="2" stroke-linejoin="round">${BAL_SHAPES[k]}</g>` +
      `<circle cx="30" cy="21" r="7.5" fill="${W}" stroke="${I}" stroke-width="1.4"/>` +
      `<text x="30" y="24.6" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="${I}">${i + 1}</text>`;
  }
  const balloonSvg = (i) => `<svg viewBox="0 0 60 62" aria-hidden="true">${balloonBody(i)}</svg>`;
  /* 완성 카드 그림: 풍선 12개가 두 줄로 떠 있고 줄이 아래 한 점(리본)으로 모여요 */
  function bunchSvg() {
    const SC = 1.15;
    let strings = "", tops = "";
    for (let i = 0; i < BAL_MAX; i++) {
      const row = i < 6 ? 0 : 1, k = row ? i - 6 : i, x = 13 + k * 70, y = row ? 66 : 6;
      const sx = x + 30 * SC, sy = y + 43 * SC;
      strings += `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${((sx + 220) / 2).toFixed(1)} ${(sy + 70).toFixed(1)} 220 186" fill="none" stroke="${I}" stroke-width="1.3" opacity=".7"/>`;
      tops += `<g class="sb-bal" transform="translate(${x} ${y}) scale(${SC})">${balloonBody(i, true)}</g>`;
    }
    return `<svg viewBox="0 0 440 206" aria-hidden="true"><rect x="2" y="2" width="436" height="202" rx="10" fill="${K.paper || "#FDF6E6"}" stroke="${I}" stroke-width="2"/>${strings}${tops}` +
      `<path d="M206 180 L220 189 L234 180 L230 198 L220 191 L210 198Z" fill="${A}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  }
  const BAL_ICON = '<svg viewBox="0 0 60 62" aria-hidden="true"><path class="sb-s" d="M30 42 Q25 49 31 53 Q36 57 30 60"/><ellipse class="sb-o" cx="30" cy="22" rx="15" ry="17"/></svg>';

  /* ---------- 사진 단계: photos/사진목록.js (index.html 이 미리 읽음) → 이미지 크기 확인 → (http 일 때) 정답.json ---------- */
  let PHOTOS = [];
  function probe(entry) {
    return new Promise((resolve) => {
      const im = new Image(); let ok = false;
      im.onload = () => { ok = true; resolve(Object.assign({}, entry, { w: im.naturalWidth, h: im.naturalHeight })); };
      im.onerror = () => resolve(null);
      setTimeout(() => { if (!ok) resolve(null); }, 4000);
      im.src = encodeURI(CONF.photoFolder + entry.file);
    });
  }
  (async function loadPhotos() {
    try {
      const list = (Array.isArray(window.PHOTO_LIST) ? window.PHOTO_LIST : []).map((e) => (typeof e === "string" ? { file: e } : e))
        .filter((e) => e && typeof e.file === "string" && !/^[a-z]+:|^\/\//i.test(e.file));
      if (!list.length) return;
      if (/^https?:$/.test(location.protocol)) {
        try { const r = await fetch(CONF.photoAnswerFile); if (r.ok) { const ans = await r.json(); list.forEach((e) => { if (!e.answers && ans[e.file]) e.answers = ans[e.file]; }); } } catch (e) { /* 없어도 돼요 */ }
      }
      PHOTOS = (await Promise.all(list.map(probe))).filter(Boolean);
    } catch (e) { PHOTOS = []; }
  })();
  const isPhoto = (i) => CONF.levels[i].style === "photo";
  /* 달라진 그림 찾기(js/games/changed.js)가 같은 장면 그림을 다시 쓰려고 꺼내 두는 것 (읽기만 해요) */
  JN.spotArt = { SCENES, ASYM, renderScene, applyKind, okKind, hitR, COLORS: { yellow: Y, white: W } };

  function hitR(it) { return Math.max(22 * it.s, 18) + 12; }
  /* 그림체 원칙:
     - 모든 그림 단계에서 물건마다 굵고 진한 윤곽선(LINE_W, 먹색). 우주처럼 어두운 장면은 밝은 선.
     - 수채화·연필 느낌은 '바탕'에만 번짐/종이결을 주고, 물건은 선이 또렷하게(아주 약한 손떨림만).
     - 단계가 오르면 '흐려서'가 아니라 '물건이 많고 차이가 작아서' 어려워져요. */
  const SEPIA = "#3B2F2A";   // 윤곽선: 진한 먹색 대신 따뜻한 세피아 (그림책 원화 느낌)
  let sid = "", maskNo = 0;
  function itemSvg(it, style, dark) {
    const sx = it.flip ? -it.s : it.s;
    let out = "";
    if ((style === "flat2" || style === "water") && GROUNDED.has(it.type)) out += `<ellipse cx="${it.x}" cy="${(it.y + 21 * it.s).toFixed(1)}" rx="${(19 * it.s).toFixed(1)}" ry="${(4 * it.s).toFixed(1)}" fill="${I}" opacity=".16"/>`;
    let body = DRAW[it.type](it.c);
    if (it.pattern) {
      const pc = (it.c === W || it.type === "clock" || it.type === "plate") ? I : W;
      body += `<g fill="${pc}" stroke="none"><circle cx="-6" cy="1" r="4.5"/><circle cx="6" cy="-6" r="4.2"/><circle cx="6" cy="7" r="4.2"/></g>`;
    }
    // 윤곽선: 그림 크기와 상관없이 화면에서 같은 굵기 (작은 물건은 조금 가늘게, 최소 2.4)
    const lw = Math.max(1.5, LINE_W * 0.62 * Math.min(1, 0.5 + it.s * 0.45));
    /* 그림책 붓 느낌 (2026-11-29 그림 다듬기): 물건마다 바깥 윤곽 하나만(겹친 동그라미 안쪽 선 없음) +
       살짝 비낀 물감 그림자 + 왼쪽 위 밝은 터치. 그림 판별(색·크기·모양)은 그대로예요. */
    const ink = dark ? LINE_DARK : SEPIA, w = (2 * lw / it.s).toFixed(2);
    const solid = (col) => body.replace(/fill="(?!none)[^"]*"/g, `fill="${col}"`);
    const soft = it.type === "cloud";   // 구름은 선 없이 폭신하게
    const outline = soft ? "" : `<g stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${solid(ink)}</g>`;
    const wash = dark ? "" : `<g transform="translate(${(1.4 / it.s).toFixed(2)} ${(2.2 / it.s).toFixed(2)})" opacity="${soft ? .1 : .16}" stroke="none">${solid(I)}</g>`;
    // 위는 밝고 아래는 살짝 어두운 물감 결 → 납작한 스티커가 아니라 도톰한 그림책 그림
    /* 물감 결은 물건 하나에 한 장(가린 부분이 비쳐 보이지 않게): 물건 모양 마스크 위에 세로 그라데이션 사각형 */
    const mid = `mk-${sid}-${++maskNo}`;
    const white = body.replace(/fill="(?!none)[^"]*"/g, `fill="#fff"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="#fff"`);
    const fill = `<g stroke="none">${body}</g><mask id="${mid}" maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="80">${white}</mask>` +
      `<rect x="-36" y="-34" width="72" height="68" fill="url(#shade-${sid})" opacity="${soft ? .35 : .5}" mask="url(#${mid})"/>`;
    const shine = `<ellipse cx="-6" cy="-8" rx="5.5" ry="3.2" fill="#FFFDF4" opacity=".42" transform="rotate(-25 -6 -8)" stroke="none"/>`;
    const hasShine = !dark && SHINY.has(it.type) && it.c !== W;
    return out + `<g transform="translate(${it.x} ${it.y}) scale(${sx} ${it.s})">${outline}${wash}${fill}${hasShine && false ? shine : ""}</g>`;   // 흰 광택 뺌: 다른 놀이의 크레용 그림체와 맞춤 (2026-12-03 디자인 점검)
  }
  /* 모든 그림 단계 공통: 붓 가장자리(아주 살짝 흔들림) + 크레용 종이결 */
  function brushDefs(id) {
    return `<filter id="br-${id}" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.3 1.12" result="ga"/><feComposite in="d" in2="ga" operator="in"/></filter>` +
      `<linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9CDE3"/><stop offset="1" stop-color="#EAF2F2"/></linearGradient>` +
      `<linearGradient id="shade-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFBF0" stop-opacity=".55"/><stop offset=".45" stop-color="#FFFBF0" stop-opacity="0"/><stop offset="1" stop-color="#4A3428" stop-opacity=".16"/></linearGradient>`;
  }
  function styleDefs(id, style) {
    // 바탕(bg)만 번지게 하는 필터
    if (style === "water") return `<filter id="bgfx-${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.4"/></filter>`
      + `<filter id="fx-${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>`
      + `<filter id="paper-${id}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2"/><feColorMatrix values="0 0 0 0 0.95  0 0 0 0 0.9  0 0 0 0 0.8  0 0 0 0.18 0"/></filter>`;
    // 연필: 물건 선은 진하게, 손떨림만 살짝. 바탕은 종이결
    if (style === "sketch") return `<filter id="fx-${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency="0.06" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="saturate" values="0.85"/></filter>`
      + `<filter id="paper-${id}"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="1" seed="5"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.10 0"/></filter>`;
    if (style === "flat2") return `<pattern id="pt-${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="${W}"/><circle cx="10" cy="10" r="1.4" fill="${W}"/></pattern>`;
    return "";
  }
  function renderScene(svg, scene, items, style) {
    const id = svg.id, fx = style === "water" || style === "sketch";
    svg.style.filter = scene.dark ? "" : "saturate(.74)";   // 쨍한 색을 다른 놀이처럼 맑고 차분하게 (2026-12-03 디자인 점검)
    const bgExtra = (style === "flat2" ? `<rect width="400" height="300" fill="url(#pt-${id})" opacity=".35"/>` : "")
      + (fx ? `<rect width="400" height="300" filter="url(#paper-${id})"/>` : "");
    sid = id;
    const bg = (scene.bg + (scene.deco || "")).replace(/__SKY__/g, `url(#sky-${id})`);
    svg.innerHTML = `<defs>${brushDefs(id)}${styleDefs(id, style)}</defs><g class="scene st-${style}"><g class="bg" filter="url(#${style === "water" ? "bgfx" : "br"}-${id})">${bg}</g><g class="bgx" pointer-events="none">${bgExtra}</g><g filter="url(#br-${id})"><g class="items" ${fx ? `filter="url(#fx-${id})"` : ""}>${items.filter((o) => !o.removed).map((o) => itemSvg(o, style, scene.dark)).join("")}</g></g></g><g class="hintLayer"></g><g class="marks"></g>`;
  }
  function addProps(base, count) {
    const out = [];
    for (let k = 0, tries = 0; k < count && tries < 400; tries++) {
      const p = { type: PROP_TYPES[rnd(PROP_TYPES.length)], x: 25 + Math.random() * 350, y: 30 + Math.random() * 245, s: 0.52 + Math.random() * 0.1, c: PALETTE[rnd(5)], flip: false, small: true };
      if (GROUNDED.has(p.type) && p.y < 200) p.y = 200 + Math.random() * 75;
      if (base.concat(out).every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 22 * o.s + 22 * p.s + 14)) { out.push(p); k++; }
    }
    return out;
  }
  /* ---------- 차이 크기 최소 기준 ----------
     - 색 바꾸기: 원래 색과 충분히 다른 색만 (RGB 거리 MIN_COLOR_DIST 이상)
     - 크기 바꾸기: 1.5배 또는 0.6배, 그리고 지름 차이가 화면 MIN_SIZE_DIFF 칸 이상
     - 무늬·뒤집기·옮기기: 작은 물건(s < MIN_S_DETAIL)에는 안 씀 (작으면 눈으로 구분이 어려움) */
  const WHITE_OK = new Set(['cloud','rabbit','star','moon','shell','plate','clock','boat','satellite','rocket']);
  const MIN_COLOR_DIST = 95, MIN_SIZE_DIFF = 12, MIN_S_DETAIL = 0.75, MIN_S_PATTERN = 1.0;
  const rgb = (hx) => [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16));
  const colorDist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  function okKind(kind, o) {
    if (kind === "pattern") return o.s >= MIN_S_PATTERN;   // 무늬 점이 화면 지름 ~9px 이상
    if (kind === "color") return o.type !== "plate";        // 접시는 얇은 테두리만 바뀌어서 안 씀
    if (kind === "flip" || kind === "move") return o.s >= MIN_S_DETAIL;
    if (kind === "scale") return o.s >= 0.6;
    return true;
  }
  function applyKind(kind, o, m) {
    if (kind === "color") {
      const opts = (WHITE_OK.has(o.type) ? PALETTE.concat(W) : PALETTE).filter((c) => c !== o.c).map((c) => [c, colorDist(c, o.c)]).sort((a, b) => b[1] - a[1]);
      const far = opts.filter(([, d]) => d >= MIN_COLOR_DIST);
      m.c = far.length ? far[rnd(far.length)][0] : opts[0][0];
    }
    else if (kind === "remove") m.removed = true;
    else if (kind === "scale") {
      let f = Math.random() < 0.5 ? 1.5 : 0.6;
      if (Math.abs(f - 1) * 44 * o.s < MIN_SIZE_DIFF) f = 1 + MIN_SIZE_DIFF / (44 * o.s);   // 44 = 물건 기본 지름
      m.s = o.s * f;
    }
    else if (kind === "flip") m.flip = true;
    else if (kind === "pattern") m.pattern = true;
    else if (kind === "move") {
      const opts = (GROUNDED.has(o.type) ? [[40, 0], [-40, 0]] : [[36, 0], [-36, 0], [0, 30], [0, -30]]).filter(([dx, dy]) => o.x + dx > 25 && o.x + dx < 375 && o.y + dy > 25 && o.y + dy < 280);
      const [dx, dy] = opts.length ? opts[rnd(opts.length)] : [0, 0]; m.x = o.x + dx; m.y = o.y + dy;
    }
  }

  JN.registerGame({
    id: "다른그림", stages: STAGES,
    /* 작은 걸음 (2026-12-01): 찾을 개수(단계 이름)는 그대로, 뒤 걸음일수록 그림 속 물건이 많아지고 '없어진 것'처럼 쉬운 차이 대신 작은 차이가 섞여요 */
    tune: (st, f) => { f = Math.max(0, Math.min(1, f || 0)); const o = {};
      if (st.items && f >= 0.5) o.items = [st.items[1], st.items[1] + (f >= 0.75 ? 3 : 1)];
      if (f >= 0.6 && st.kinds.length > 3) o.kinds = st.kinds.filter((k) => k !== "remove");
      return Object.assign(st, o); },
    isStageOpen: (i) => !isPhoto(i) || PHOTOS.length > 0,
    stageLabel: (st) => st.name,
    hintHelp: { always: T("g.spot.hh.always"), button: T("g.spot.hh.button"), none: T("g.spot.hh.none") },
    extraSettings: [{ key: "hintAfterSec", type: "select", label: T("g.spot.x.after"), def: 30, options: [15, 30, 45, 60].map((n) => [n, T("common.sec", { n })]) }],
    parentNote: T("g.spot.parentNote"),
    /* 보호자 설정의 '풍선 다발 비우기': 지우는 것은 이 아이의 풍선 수(mem.balloons)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "balloons", max: BAL_MAX, label: T("g.spot.reset.label"), sub: T("g.spot.reset.sub"), button: T("g.spot.reset.btn"), confirm: T("g.spot.reset.confirm"), done: T("g.spot.reset.done"), nowKey: "g.spot.reset.now" },
    chart: { key: "time", label: T("common.time"), unit: T("common.unit.sec") },
    describe: (e) => U.fmtTime(e.time) + T("g.spot.describe", { m: e.mistakes || 0 }) + (e.hints ? T("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => T("g.spot.intro", { n: st.diffs }),
    mount(ctx) {
      const lv = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("sd-board");
      const NS = "http://www.w3.org/2000/svg";
      const mk = (id, tag) => { const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 400 300"); svg.id = id; svg.setAttribute("aria-label", T("g.spot.pic", { tag })); return svg; };
      const left = mk("sdL", T("g.spot.tag.a")), right = mk("sdR", T("g.spot.tag.b"));
      const wrapL = h("div", { class: "sd-pic" }, h("span", { class: "tag", text: T("g.spot.tag.a") })), wrapR = h("div", { class: "sd-pic" }, h("span", { class: "tag", text: T("g.spot.tag.b") }));
      wrapL.appendChild(left); wrapR.appendChild(right);
      const pics = h("div", { class: "sd-pics" }, wrapL, wrapR); board.appendChild(pics);
      let diffs = [], found = 0, done = true, hintShown = false, hints = 0, autoHints = 0, wrong = 0, lastFind = 0, iv = 0;
      const dotsBox = h("span", { class: "sd-dots", "aria-label": T("g.spot.count.aria") });
      /* 풍선 다발 (상태 칸, 찾은 개수 옆): 풍선 그림 + n/12 */
      const balNow = () => Math.max(0, Math.min(BAL_MAX, mem.balloons | 0));
      const bTxt = h("span", { class: "sb-n" }), bIcon = h("i", { class: "sb-i", "aria-hidden": "true", svg: BAL_ICON });
      const bunch = h("span", { class: "sb-bunch" }, bIcon, bTxt);
      const paintBunch = () => { bTxt.textContent = balNow() + "/" + BAL_MAX; bunch.setAttribute("aria-label", T("g.spot.bunch", { n: balNow(), max: BAL_MAX })); };
      paintBunch(); ctx.status(h("span", { class: "sd-status" }, dotsBox, bunch));
      let balGot = 0, completed = false, doneCard = null;
      /* 첫 판 손짓 도우미: 아직 못 찾은 다른 곳 하나를 '가' 그림 위 화면 좌표로 알려 줘요 */
      const diffTarget = () => {
        if (done) return null;
        const d = diffs.find((x) => !x.found), m = d && left.getScreenCTM(); if (!m) return null;
        const r = hitR(d.left) * Math.abs(m.a);
        return { getBoundingClientRect: () => ({ left: m.a * d.left.x + m.e - r, top: m.d * d.left.y + m.f - r, width: r * 2, height: r * 2 }) };
      };
      const nudge = U.nudge(ctx, diffTarget, { idleMs: 15000 });

      function makeDrawing() {
        const sceneIdx = (mem.scene | 0) % SCENES.length, scene = SCENES[sceneIdx], style = scene.style || lv.style;
        let all = scene.items.map(([type, x, y, s, c], i) => ({ id: i, type, x, y, s, c, flip: false }));
        if (lv.items) { const k = Math.min(all.length, lv.items[0] + rnd(lv.items[1] - lv.items[0] + 1)); all = shuffle(all.slice()).slice(0, Math.max(k, lv.diffs)).sort((a, b) => a.id - b.id); }
        const base = all.concat(addProps(all, lv.props || 0)); base.forEach((o, i) => (o.id = i));
        const mod = base.map((o) => Object.assign({}, o)), used = new Set(), list = [], kinds = shuffle(lv.kinds.slice());
        for (let i = 0; i < lv.diffs; i++) {
          let kind = kinds[i % kinds.length], pool = base.filter((o) => !used.has(o.id) && !o.small);
          if (kind === "prop") { pool = base.filter((o) => !used.has(o.id) && o.small); kind = Math.random() < 0.5 ? "remove" : "color"; }
          if (kind === "flip") pool = pool.filter((o) => ASYM.has(o.type));
          pool = pool.filter((o) => okKind(kind, o));
          if (!pool.length) { pool = base.filter((o) => !used.has(o.id)); kind = Math.random() < 0.5 ? "color" : "remove"; }
          if (!pool.length) break;
          const o = pool[rnd(pool.length)]; used.add(o.id); applyKind(kind, o, mod[o.id]);
          list.push({ kind, a: o, b: mod[o.id], found: false });
        }
        const swap = Math.random() < 0.5;
        renderScene(swap ? right : left, scene, base, style); renderScene(swap ? left : right, scene, mod, style);
        list.forEach((d) => { d.left = swap ? d.b : d.a; d.right = swap ? d.a : d.b; });
        mem.scene = (sceneIdx + 1) % SCENES.length;
        return list;
      }
      function makePhoto() {
        const ph = PHOTOS[(mem.photo | 0) % PHOTOS.length];
        mem.photo = (mem.photo | 0) + 1;
        const sc = Math.max(400 / ph.w, 300 / ph.h), offX = (400 - ph.w * sc) / 2, offY = (300 - ph.h * sc) / 2, spots = [];
        shuffle((ph.answers || []).slice()).forEach((a) => {
          if (spots.length >= lv.diffs) return;
          const s = { x: offX + a.x * ph.w * sc, y: offY + a.y * ph.h * sc, r: Math.max(18, (a.r || 0.06) * ph.w * sc), kind: a.kind };
          if (s.x > 0 && s.x < 400 && s.y > 0 && s.y < 300) spots.push(s);
        });
        for (let t = 0; spots.length < lv.diffs && t < 500; t++) {
          const r = 24 + Math.random() * 10, s = { x: r + 12 + Math.random() * (400 - 2 * r - 24), y: r + 12 + Math.random() * (300 - 2 * r - 24), r };
          if (spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > o.r + s.r + 14)) spots.push(s);
        }
        const href = encodeURI(CONF.photoFolder + ph.file).replace(/"/g, "");
        const img = (t) => `<image href="${href}" x="0" y="0" width="400" height="300" preserveAspectRatio="xMidYMid slice" ${t ? `transform="${t}"` : ""}/>`;
        const swap = Math.random() < 0.5, modSvg = swap ? left : right, baseSvg = swap ? right : left;
        let defs = `<filter id="hue-${modSvg.id}"><feColorMatrix type="hueRotate" values="140"/><feColorMatrix type="saturate" values="1.5"/></filter><radialGradient id="fg-${modSvg.id}"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>`, mods = "";
        const list = spots.map((s, i) => {
          const kind = s.kind && lv.kinds.includes(s.kind) ? s.kind : lv.kinds[i % lv.kinds.length];
          defs += `<mask id="cp-${modSvg.id}-${i}" maskUnits="userSpaceOnUse"><circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${s.r.toFixed(1)}" fill="url(#fg-${modSvg.id})"/></mask>`;
          let inner;
          if (kind === "color") inner = `<g filter="url(#hue-${modSvg.id})">${img()}</g>`;
          else if (kind === "flip") inner = img(`translate(${(2 * s.x).toFixed(1)} 0) scale(-1 1)`);
          else if (kind === "scale") inner = img(`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(1.4) translate(${(-s.x).toFixed(1)} ${(-s.y).toFixed(1)})`);
          else { const dx = (s.x > 200 ? -1 : 1) * s.r * 2.4; inner = img(`translate(${(-dx).toFixed(1)} 0)`); }
          mods += `<g mask="url(#cp-${modSvg.id}-${i})">${inner}</g>`;
          const o = { x: s.x, y: s.y, s: s.r / 22 };
          return { kind, a: o, b: o, left: o, right: o, found: false };
        });
        baseSvg.innerHTML = `${img()}<g class="hintLayer"></g><g class="marks"></g>`;
        modSvg.innerHTML = `<defs>${defs}</defs>${img()}${mods}<g class="hintLayer"></g><g class="marks"></g>`;
        return list;
      }
      function paintDots() {
        dotsBox.textContent = "";
        diffs.forEach((d) => dotsBox.appendChild(h("i", { class: d.found ? "on" : null, svg: d.found ? Art.icon("확인") : "" })));
      }
      function layout() {
        const W = board.clientWidth - 16, H = board.clientHeight - 16;
        if (W < 40 || H < 40) return;
        const side = W / H > 1.2;   // 넓으면 좌우, 좁으면 위아래
        pics.classList.toggle("side", side);
        const gap = side ? 24 : 12;
        let w = side ? Math.min((W - gap) / 2, H * 4 / 3) : Math.min(W, (H - gap) / 2 * 4 / 3);
        w = Math.max(100, Math.min(w, side ? 560 : 640));
        for (const p of [wrapL, wrapR]) { p.style.width = Math.floor(w) + "px"; p.style.height = Math.floor(w * 0.75) + "px"; }
      }
      function svgPoint(svg, e) {
        const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const m = svg.getScreenCTM(); if (!m) return null;
        const p = pt.matrixTransform(m.inverse()); return [p.x, p.y];
      }
      function circle(svg, cls, x, y, r, layer) {
        if (cls === "mark" && window.rough) {   // 찾은 곳 = 연필 동그라미
          const g = document.createElementNS(NS, "g"); g.setAttribute("class", "mark");
          g.innerHTML = JN.rough.paths("ellipse", [+x, +y, r * 2.1, r * 1.95], { stroke: JN.cssVar("--c-olive-deep", "#5E6B2C"), strokeWidth: 3.6, roughness: 1.5, seed: 1 + Math.floor(x + y) });
          svg.querySelector(layer || ".marks").appendChild(g); return g;
        }
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", r); c.setAttribute("class", cls);
        svg.querySelector(layer || ".marks").appendChild(c); return c;
      }
      function onTap(svg, e) {
        if (done) return;
        const p = svgPoint(svg, e); if (!p) return;
        let best = null, bd = Infinity;
        diffs.forEach((d) => { if (d.found) return; [d.a, d.b].forEach((o) => { const dist = Math.hypot(p[0] - o.x, p[1] - o.y); if (dist <= hitR(o) && dist < bd) { best = d; bd = dist; } }); });
        if (best) {
          best.found = true; found++; lastFind = Date.now(); clearHint();
          circle(left, "mark", best.left.x, best.left.y, hitR(best.left) - 4); circle(right, "mark", best.right.x, best.right.y, hitR(best.right) - 4);
          ctx.sound("ok"); paintDots(); nudge.ok();
          if (found === diffs.length) finish(); else ctx.say(found === 1 ? T("g.spot.say.first") : T("g.spot.say.more"));
        } else {
          wrong++; nudge.wrong();   // 벌은 없어요. 물결만 살짝 (처음 하는 아이는 두 번째부터 손이 도와줘요)
          const r = circle(svg, "ripple", p[0], p[1], 22); setTimeout(() => r.remove(), 800);
        }
      }
      [left, right].forEach((svg) => svg.addEventListener("pointerdown", (e) => { e.preventDefault(); onTap(svg, e); }));
      function clearHint() { hintShown = false; [left, right].forEach((s) => { const l = s.querySelector(".hintLayer"); if (l) l.innerHTML = ""; }); }
      function showHint() {
        const d = diffs.find((x) => !x.found); if (!d) return;
        hintShown = true;
        const ang = Math.random() * Math.PI * 2, off = hitR(d.a) * 0.5;
        [[left, d.left], [right, d.right]].forEach(([svg, o]) => {
          const layer = svg.querySelector(".hintLayer");
          layer.innerHTML = `<defs><radialGradient id="hg${svg.id}"><stop offset="0" stop-color="${Y}" stop-opacity=".75"/><stop offset="1" stop-color="${Y}" stop-opacity="0"/></radialGradient></defs>`;
          const c = circle(svg, "hintglow", (o.x + Math.cos(ang) * off).toFixed(1), (o.y + Math.sin(ang) * off).toFixed(1), (hitR(o) * 2).toFixed(1), ".hintLayer");
          c.setAttribute("fill", `url(#hg${svg.id})`); c.setAttribute("pointer-events", "none");
        });
      }
      function finish() {
        done = true; clearHint(); clearInterval(iv); nudge.stop();
        const time = ctx.timer.stop();
        const grew = addBalloon(), n = balNow();
        const fin = () => ctx.finish({ cleared: true, time, mistakes: wrong, hints, metrics: { autoHints }, title: T("g.spot.title"),
          line: T("g.spot.line", { n: diffs.length }) + " " + T(completed ? "g.spot.line.full" : grew ? "g.spot.line.bal" : "g.spot.line.again", { n, max: BAL_MAX }),
          bestKey: lv.id, bestValue: U.r1(time) });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      function addBalloon() {   // 풍선 다발에 풍선 하나 (12개가 다 모였으면 그대로)
        const n = balNow();
        if (n >= BAL_MAX) return false;
        mem.balloons = n + 1; ctx.saveMem(); balGot++; if (n + 1 >= BAL_MAX) completed = true;
        paintBunch(); bIcon.innerHTML = balloonSvg(n); bIcon.classList.add("pop");
        ctx.later(() => { bIcon.classList.remove("pop"); }, 900);
        return true;
      }
      /* 풍선 다발 완성 카드: 풍선 12개 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "sbDoneOk" }, T("g.spot.done.ok"));
        doneCard = h("div", { class: "dw-done sb-done", id: "sbDone", role: "group", "aria-label": T("g.spot.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.spot.done.title") }), h("div", { class: "sb-donebunch", "aria-hidden": "true", svg: bunchSvg() }), h("p", { text: T("g.spot.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(T("g.spot.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => { if (!done && !hintShown) { hints++; showHint(); } });
      diffs = lv.style === "photo" && PHOTOS.length ? makePhoto() : makeDrawing();
      paintDots(); layout();
      return {
        start() {
          done = false; lastFind = Date.now(); ctx.timer.start(); ctx.say(T("g.spot.say.begin")); nudge.arm();
          iv = setInterval(() => {
            if (!done && mode === "always" && !hintShown && Date.now() - lastFind >= (Number(set.hintAfterSec) || 30) * 1000 / JN.TIME_SCALE) { autoHints++; showHint(); }
          }, 500);
        },
        resize: layout,
        destroy() { done = true; clearInterval(iv); nudge.stop(); },
        test: { state: () => ({ found, wrong, done, balloons: balNow(), balGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          diffs: () => diffs.map((d) => ({ x: d.left.x, y: d.left.y, found: d.found })), toClient: (x, y) => { const r = left.getBoundingClientRect(); return [r.left + x * r.width / 400, r.top + y * r.height / 300]; } },
      };
    },
  });
})();
