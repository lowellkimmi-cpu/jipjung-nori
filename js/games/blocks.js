/* 모양 조각 맞추기 (비교 놀이 방, 2026-12-01) — 그림 테두리 안 빈자리에 맞는 도형 조각을 골라 채워요
   - 보충 기획 '공간 지각: 도형 조립'의 키즈판. 그림은 모두 코드로 그린 단순 도형(네모·긴 네모·세모·동그라미·반달)뿐이에요. 새 그림 파일 없음.
   - 단계: 조각 2~3개 딱 맞게 → 다른 모양 섞기 → 크기만 다른 조각 섞기 → 방향만 다른 조각 섞기 → 안쪽 선 없이 테두리만 → 칠교. 걸음마다 조각 수가 늘어요(2026-12-03)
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
    { id: "pencil", name: "연필", parts: [P("rect", 44, 50, 52, 24), P("tri", 80, 50, 24, 20, 90), P("rect", 14, 50, 8, 24)] },
    { id: "car", name: "자동차", parts: [P("rect", 50, 56, 64, 20), P("semi", 48, 38, 36, 16), P("circ", 30, 70, 16), P("circ", 70, 70, 16)] },
    { id: "train", name: "기차", parts: [P("rect", 38, 56, 44, 28), P("rect", 71, 52, 22, 36), P("circ", 28, 78, 16), P("circ", 62, 78, 16)] },
    { id: "castle", name: "성", parts: [P("sq", 50, 64, 40), P("rect", 20, 58, 20, 52), P("rect", 80, 58, 20, 52), P("tri", 20, 24, 24, 16), P("tri", 80, 24, 24, 16)] },
    /* 2026-12-01 더한 그림 (한 단계 안에서 같은 그림만 되풀이되지 않게, 조각 많은 그림도) */
    { id: "umbrella", name: "우산", parts: [P("semi", 50, 36, 66, 30), P("rect", 50, 68, 8, 34)] },
    { id: "lollipop", name: "막대사탕", parts: [P("circ", 50, 34, 42), P("rect", 50, 74, 8, 36)] },
    { id: "apple", name: "사과", parts: [P("circ", 50, 60, 50), P("rect", 50, 26, 8, 14)] },
    { id: "flower", name: "꽃", parts: [P("circ", 50, 26, 30), P("rect", 50, 58, 8, 32), P("semi", 50, 82, 40, 16, 180)] },
    { id: "steps", name: "계단 탑", parts: [P("tri", 50, 26, 28, 20), P("rect", 50, 46, 44, 18), P("rect", 50, 70, 66, 22)] },
    { id: "sunhouse", name: "해와 집", parts: [P("tri", 40, 42, 52, 28), P("sq", 40, 73, 34), P("circ", 80, 20, 20)] },
    { id: "bus", name: "버스", parts: [P("rect", 50, 50, 78, 30), P("circ", 27, 74, 16), P("circ", 73, 74, 16)] },
    { id: "tower", name: "탑", parts: [P("tri", 50, 14, 22, 14), P("rect", 50, 32, 22, 18), P("rect", 50, 54, 36, 20), P("rect", 50, 79, 54, 24)] },
    { id: "turtle", name: "거북이", parts: [P("semi", 46, 52, 52, 26), P("circ", 78, 56, 14), P("circ", 30, 72, 12), P("circ", 62, 72, 12)] },
    { id: "truck", name: "트럭", parts: [P("rect", 36, 52, 44, 28), P("sq", 72, 56, 20), P("circ", 26, 75, 14), P("circ", 70, 75, 14)] },
    { id: "lighthouse", name: "등대", parts: [P("tri", 50, 14, 26, 14), P("rect", 50, 30, 18, 14), P("rect", 50, 58, 26, 36), P("rect", 50, 85, 46, 12)] },
    { id: "plane", name: "비행기", parts: [P("rect", 48, 50, 56, 14), P("tri", 83, 50, 14, 14, 90), P("tri", 46, 34, 28, 16), P("tri", 46, 66, 28, 16, 180), P("tri", 23, 36, 12, 14)] },
    { id: "robot", name: "로봇", parts: [P("sq", 50, 20, 22), P("rect", 50, 50, 34, 30), P("rect", 26, 49, 9, 24), P("rect", 74, 49, 9, 24), P("rect", 42, 79, 10, 22), P("rect", 58, 79, 10, 22)] },
    /* 2026-12-03 더한 그림 (같은 그림만 되풀이되지 않게, 단계가 오를수록 복잡한 그림으로): 조각 3~8개짜리 그림을 늘려요 */
    { id: "sailboat", name: "돛단배", parts: [P("semi", 50, 76, 70, 20, 180), P("tri", 40, 46, 30, 40), P("tri", 66, 50, 20, 30)] },
    { id: "duck", name: "오리", parts: [P("semi", 46, 66, 56, 28, 180), P("circ", 70, 41, 22), P("tri", 86, 41, 10, 8, 90)] },
    { id: "rabbit", name: "토끼", parts: [P("circ", 50, 48, 32), P("rect", 42, 20, 8, 22), P("rect", 58, 20, 8, 22), P("circ", 50, 80, 30, 22)] },
    { id: "cake", name: "케이크", parts: [P("rect", 50, 76, 64, 24), P("rect", 50, 52, 44, 20), P("rect", 50, 31, 6, 18), P("tri", 50, 16, 8, 10)] },
    { id: "chimneyhouse", name: "굴뚝 집", parts: [P("tri", 46, 32, 56, 28), P("sq", 46, 66, 36), P("rect", 70, 22, 8, 14), P("rect", 82, 74, 16, 20)] },
    { id: "bird", name: "새", parts: [P("circ", 46, 58, 40, 32), P("circ", 68, 40, 20), P("tri", 83, 40, 8, 10, 90), P("tri", 18, 52, 14, 16, 270)] },
    { id: "pot", name: "화분", parts: [P("circ", 50, 24, 26), P("rect", 50, 47, 6, 20), P("rect", 50, 61, 44, 6), P("rect", 50, 77, 36, 24)] },
    { id: "ship", name: "큰 배", parts: [P("semi", 50, 74, 80, 20, 180), P("rect", 44, 54, 36, 16), P("rect", 62, 37, 10, 16), P("tri", 32, 40, 12, 12)] },
    { id: "tractor", name: "트랙터", parts: [P("rect", 38, 56, 36, 20), P("sq", 66, 46, 20), P("circ", 34, 78, 24), P("circ", 70, 80, 16)] },
    { id: "cat", name: "고양이", parts: [P("circ", 50, 40, 36), P("tri", 38, 18, 12, 12), P("tri", 62, 18, 12, 12), P("semi", 50, 78, 48, 24), P("rect", 84, 86, 20, 6)] },
    { id: "caterpillar", name: "애벌레", parts: [P("circ", 14, 62, 18), P("circ", 32, 62, 18), P("circ", 50, 62, 18), P("circ", 68, 62, 18), P("circ", 88, 56, 20)] },
    { id: "rocket2", name: "날개 로켓", parts: [P("tri", 50, 16, 24, 16), P("rect", 50, 46, 24, 44), P("tri", 32, 62, 12, 16), P("tri", 68, 62, 12, 16), P("tri", 50, 76, 12, 14, 180)] },
    { id: "garden", name: "꽃밭", parts: [P("circ", 30, 28, 22), P("circ", 70, 34, 22), P("rect", 30, 54, 6, 30), P("rect", 70, 58, 6, 26), P("rect", 50, 82, 84, 14)] },
    { id: "butterfly", name: "나비", parts: [P("circ", 32, 36, 26), P("circ", 68, 36, 26), P("circ", 37, 62, 18), P("circ", 63, 62, 18), P("rect", 50, 50, 8, 44)] },
    { id: "village", name: "마을", parts: [P("tri", 28, 36, 36, 20), P("sq", 28, 62, 28), P("tri", 70, 30, 40, 24), P("sq", 70, 60, 32), P("circ", 12, 12, 12), P("rect", 50, 86, 84, 8)] },
    { id: "sunnyday", name: "맑은 날", parts: [P("tri", 36, 40, 48, 24), P("sq", 36, 70, 32), P("circ", 84, 16, 18), P("tri", 78, 48, 24, 28), P("rect", 78, 74, 8, 22), P("circ", 18, 14, 16), P("rect", 50, 92, 90, 6)] },
    { id: "snowfriend", name: "눈사람 친구", parts: [P("circ", 50, 72, 36), P("circ", 50, 40, 26), P("rect", 50, 25, 30, 4), P("rect", 50, 16, 18, 14), P("rect", 25, 64, 16, 4), P("rect", 75, 64, 16, 4)] },
    { id: "forest", name: "숲", parts: [P("tri", 20, 40, 28, 36), P("rect", 20, 70, 8, 22), P("tri", 50, 32, 30, 40), P("rect", 50, 66, 8, 26), P("tri", 80, 40, 28, 36), P("rect", 80, 70, 8, 22)] },
    { id: "flowers3", name: "꽃 세 송이", parts: [P("circ", 20, 30, 20), P("circ", 50, 24, 20), P("circ", 80, 30, 20), P("rect", 20, 56, 6, 32), P("rect", 50, 52, 6, 36), P("rect", 80, 56, 6, 32), P("rect", 50, 82, 88, 12)] },
    { id: "longtrain", name: "긴 기차", parts: [P("rect", 24, 56, 26, 22), P("rect", 52, 56, 26, 22), P("rect", 80, 52, 22, 30), P("rect", 86, 30, 6, 12), P("circ", 18, 74, 10), P("circ", 32, 74, 10), P("circ", 52, 74, 10), P("circ", 80, 74, 12)] },
    /* 2026-12-03 "계속 같은 모양 반복" 지적: 조각이 늘 네모·세모·동그라미·반달뿐이던 것 → 하트·별·마름모·사다리꼴·육각형 조각과 그 그림을 더해요 */
    { id: "heartballoon", name: "하트 풍선", parts: [P("heart", 50, 36, 46, 42), P("rect", 50, 74, 6, 30)] },
    { id: "kite", name: "연", parts: [P("dia", 50, 34, 40, 54), P("rect", 50, 77, 6, 28)] },
    { id: "wand", name: "요술봉", parts: [P("star", 50, 28, 42, 40), P("rect", 50, 68, 8, 40)] },
    { id: "bucket", name: "양동이", parts: [P("semi", 50, 30, 40, 16), P("trap", 50, 62, 52, 40, 180)] },
    { id: "lamp", name: "스탠드", parts: [P("trap", 50, 26, 44, 26), P("rect", 50, 56, 6, 34), P("rect", 50, 79, 38, 10)] },
    { id: "xmastree", name: "별 나무", parts: [P("star", 50, 13, 20, 18), P("tri", 50, 46, 56, 46), P("rect", 50, 80, 12, 20)] },
    { id: "hotair", name: "열기구", parts: [P("circ", 50, 30, 50), P("trap", 50, 64, 28, 14, 180), P("sq", 50, 82, 18)] },
    { id: "diafish", name: "마름모 물고기", parts: [P("dia", 42, 52, 52, 36), P("tri", 80, 52, 20, 24, 270), P("circ", 16, 22, 10)] },
    { id: "hives", name: "벌집", parts: [P("hex", 35, 38, 30, 26), P("hex", 65, 38, 30, 26), P("hex", 50, 64, 30, 26)] },
    { id: "nightsky", name: "밤하늘", parts: [P("circ", 30, 64, 32), P("star", 24, 22, 18, 17), P("star", 70, 20, 14, 13), P("star", 76, 54, 22, 21)] },
    { id: "hearttree", name: "하트 나무", parts: [P("heart", 50, 34, 58, 50), P("rect", 50, 72, 12, 24), P("rect", 50, 88, 50, 6), P("heart", 88, 14, 14, 13)] },
    { id: "crown", name: "왕관", parts: [P("rect", 50, 72, 60, 18), P("tri", 28, 52, 18, 22), P("tri", 50, 52, 18, 22), P("tri", 72, 52, 18, 22), P("star", 50, 30, 16, 15)] },
    { id: "jewelbox", name: "보석 상자", parts: [P("trap", 50, 36, 60, 18), P("rect", 50, 62, 60, 32), P("dia", 30, 14, 14, 18), P("dia", 50, 12, 14, 18), P("dia", 70, 14, 14, 18)] },
    { id: "beehive", name: "큰 벌집", parts: [P("hex", 26, 36, 24, 20), P("hex", 50, 36, 24, 20), P("hex", 74, 36, 24, 20), P("hex", 38, 58, 24, 20), P("hex", 62, 58, 24, 20), P("star", 84, 82, 16, 15)] },
    { id: "nighttown", name: "밤 마을", parts: [P("tri", 28, 50, 36, 20), P("sq", 28, 74, 28), P("trap", 70, 52, 30, 16), P("sq", 70, 74, 28), P("star", 46, 14, 14, 13), P("circ", 82, 18, 18), P("rect", 50, 93, 90, 6)] },
    { id: "kites", name: "연 날리기", parts: [P("dia", 24, 30, 26, 36), P("dia", 70, 22, 22, 30), P("rect", 24, 60, 5, 22), P("rect", 70, 48, 5, 20), P("heart", 50, 74, 18, 16), P("rect", 50, 92, 88, 6)] },
  ];
  /* 칠교 그림 (2026-12-01, 칠교놀이와 합침): 꼭짓점을 칸 좌표로 적으면 tanParts 가 조각(P)으로 바꿔요.
     조각: 세모 3점(직각 세모 rt — 큰·중간·작은), 네모 4점(칠교 네모 sqr, 45도로 돌 수 있음), 기울어진 네모 4점(par) */
  const TAN_SRC = [
    { id: "t-tree", name: "칠교 나무", polys: [[[1,1],[3,1],[2,0]], [[0,3],[4,3],[2,1]], [[2,3],[3,4],[2,5],[1,4]]] },
    { id: "t-mountain", name: "칠교 산", polys: [[[0,2],[4,2],[2,0]], [[2,2],[3,3],[2,4],[1,3]], [[1,3],[0,4],[2,4]], [[3,3],[2,4],[4,4]]] },
    { id: "t-house", name: "칠교 집", polys: [[[0,2],[4,2],[2,0]], [[1,2],[3,2],[1,4]], [[3,2],[3,4],[2,3]], [[3,4],[1,4],[2,3]]] },
    { id: "t-boat", name: "칠교 배", polys: [[[2,-1],[2,3],[0,1]], [[2,1],[2,3],[4,3]], [[0,3],[2,3],[3,4],[1,4]], [[2,3],[4,3],[3,4]]] },
    { id: "t-fish", name: "칠교 물고기", polys: [[[0,2],[4,2],[2,0]], [[0,2],[4,2],[2,4]], [[4,2],[5,1],[5,3]], [[2,0],[1,-1],[3,-1]], [[2,4],[1,5],[3,5]]] },
    /* 2026-12-03 더한 칠교 그림 */
    { id: "t-bird", name: "칠교 새", polys: [[[1,1],[3,1],[3,3]], [[1,1],[1,3],[3,3]], [[3,1],[4,0],[4,2]], [[4,0],[5,1],[4,2]], [[1,1],[0,0],[0,2]]] },
    { id: "t-rocket", name: "칠교 로켓", polys: [[[1,1],[3,1],[2,0]], [[1,1],[3,1],[3,3],[1,3]], [[1,3],[3,3],[3,5],[1,5]], [[1,4],[1,5],[0,5]], [[3,4],[3,5],[4,5]], [[1,5],[3,5],[2,6]]] },
    { id: "t-cat", name: "칠교 고양이", polys: [[[1,1],[3,1],[1,3]], [[3,1],[3,3],[1,3]], [[1,1],[2,1],[1,0]], [[2,1],[3,1],[3,0]], [[1,3],[5,3],[3,5]], [[5,3],[6,2],[6,4]]] },
    { id: "t-hometree", name: "칠교 집과 나무", polys: [[[0,2],[2,0],[4,2]], [[0,2],[2,2],[2,4],[0,4]], [[2,2],[4,2],[4,4],[2,4]], [[5,1],[7,1],[6,0]], [[5,2],[7,2],[6,1]], [[5.5,2],[6.5,2],[6.5,3],[5.5,3]], [[5.5,3],[6.5,3],[6.5,4],[5.5,4]]] },
    { id: "t-sailboat", name: "칠교 돛배", polys: [[[2,0],[2,2],[0,2]], [[2,0],[4,2],[2,2]], [[1,2],[2,2],[2,3],[1,3]], [[2,2],[3,2],[3,3],[2,3]], [[0,2],[1,2],[1,3]], [[3,2],[4,2],[3,3]]] },
    { id: "t-butterfly", name: "칠교 나비", polys: [[[2,2],[0,0],[0,4]], [[2,2],[4,0],[4,4]], [[2,2],[1,3],[3,3]], [[2,2],[1,1],[3,1]]] },
    { id: "t-arrow", name: "칠교 화살표", polys: [[[0,2],[4,2],[2,0]], [[1,2],[3,2],[3,4],[1,4]], [[1,4],[2,4],[1,5]], [[3,4],[2,4],[3,5]]] },
    { id: "t-icecream", name: "칠교 아이스크림", polys: [[[0,0],[4,0],[2,2]], [[2,-2],[3,-1],[2,0],[1,-1]], [[1.5,-2.5],[2.5,-2.5],[2,-2]]] },
    { id: "t-square", name: "칠교 네모", polys: [[[0,0],[4,0],[2,2]], [[0,0],[2,2],[0,4]], [[4,2],[4,4],[2,4]], [[3,1],[4,0],[4,2]], [[2,2],[3,1],[4,2],[3,3]], [[2,2],[3,3],[1,3]], [[1,3],[3,3],[2,4],[0,4]]] },
  ];
  function tanParts(polys) {
    const all = polys.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), span = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
    const sc = 80 / span, ox = 50 - (Math.max(...xs) - x0) * sc / 2, oy = 50 - (Math.max(...ys) - y0) * sc / 2;
    const r1 = (v) => Math.round(v * 10) / 10, deg = (a) => a * 180 / Math.PI;
    const snap = (a, m) => ((Math.round(a / 45) * 45) % m + m) % m;
    return polys.map((poly) => {
      const q = poly.map(([x, y]) => [ox + (x - x0) * sc, oy + (y - y0) * sc]);
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (q.length === 3) {
        let ri = 0;
        for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3], c = q[(i + 2) % 3]; if (Math.abs((b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])) < 1e-6 * sc * sc) ri = i; }
        const R = q[ri], B = q[(ri + 1) % 3], C = q[(ri + 2) % 3], M = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], L = r1(d(R, B));
        return P("rt", r1(M[0]), r1(M[1]), L, L, snap(deg(Math.atan2(R[1] - M[1], R[0] - M[0])) - 135, 360));
      }
      const c = [q.reduce((a, v) => a + v[0], 0) / 4, q.reduce((a, v) => a + v[1], 0) / 4];
      const e = [0, 1, 2, 3].map((i) => d(q[i], q[(i + 1) % 4]));
      if (Math.abs(e[0] - e[1]) < 0.01 * sc) { const L = r1(e[0]); return P("sqr", r1(c[0]), r1(c[1]), L, L, snap(deg(Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])), 90)); }
      const li = e[0] > e[1] ? 0 : 1, a = q[li], b = q[(li + 1) % 4], u = r1(Math.max(e[0], e[1]) / 2);
      const r = snap(deg(Math.atan2(b[1] - a[1], b[0] - a[0])), 180), rad = -r * Math.PI / 180;
      const back = q.map(([x, y]) => [(x - c[0]) * Math.cos(rad) - (y - c[1]) * Math.sin(rad), (x - c[0]) * Math.sin(rad) + (y - c[1]) * Math.cos(rad)]);
      const right = back.reduce((m, v) => (v[0] > m[0] ? v : m));
      return Object.assign(P("par", r1(c[0]), r1(c[1]), 2 * u, u, r), { m: right[1] > 0 ? 1 : 0 });
    });
  }
  const TANS = TAN_SRC.map((f) => ({ id: f.id, name: f.name, tan: true, parts: tanParts(f.polys) }));
  const COLORS = () => { const C = Art.COLORS || {}; return [C.honey || "#F0AE45", C.sky || "#82ADD3", C.apricot || "#EB9468", C.lilac || "#BC93CC", C.mint || "#7DC0A8", C.pink || "#EF9D8D", C.sprout || "#A8C870"]; };
  const DATA = {
    stages: [
      { id: "b2", name: T("g.blocks.s1"), min: 2, max: 3, decoys: [], outline: false, tip: T("g.blocks.tip.shape") },
      { id: "b3", name: T("g.blocks.s2"), min: 2, max: 4, decoys: ["shape"], outline: false, tip: T("g.blocks.tip.shape") },
      { id: "bs", name: T("g.blocks.s3"), min: 3, max: 5, decoys: ["size", "size"], outline: false, tip: T("g.blocks.tip.size") },
      { id: "br", name: T("g.blocks.s4"), min: 3, max: 6, decoys: ["turn", "turn", "size"], outline: false, tip: T("g.blocks.tip.turn") },
      { id: "bo", name: T("g.blocks.s5"), min: 4, max: 8, decoys: ["turn", "size", "shape"], outline: true, tip: T("g.blocks.tip.outline") },
      { id: "bt", name: T("g.blocks.s6"), min: 3, max: 7, decoys: ["turn", "size"], outline: false, tan: true, tip: T("g.blocks.tip.tan") },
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
    if (p.s === "sqr") { r %= 90; return r ? { s: "sqr", w, h: w, r } : { s: "sq", w, h: w, r: 0 }; }   // 안 돌린 칠교 네모 = 네모
    if (p.s === "par") return { s: "par", w, h: hh, r: r % 180, m: p.m ? 1 : 0 };
    if (p.s === "rt") return { s: "rt", w, h: hh, r };
    if (p.s === "dia" || p.s === "hex") { r %= 180; if (p.s === "dia" && r === 90) { const t = w; w = hh; hh = t; r = 0; } return { s: p.s, w, h: hh, r }; }
    if (p.s === "rect" && w === hh) return { s: "sq", w, h: w, r: 0 };   // 정사각형인 긴 네모 = 네모
    if (p.s === "sq" || p.s === "circ") { r = 0; if (p.s === "sq") hh = w; }
    if (p.s === "rect" && r % 180 === 90) { const t = w; w = hh; hh = t; r = 0; }
    if (p.s === "rect") r = 0;
    if (p.s === "circ" && w !== hh) r = 0;
    return { s: p.s, w, h: hh, r };
  }
  const key = (p) => { const n = norm(p); return n.s + ":" + n.w + "x" + n.h + "@" + n.r + (n.m ? "m" : ""); };
  /* 조각 모양 (가운데가 0,0) */
  function shapeD(p) {
    const w = p.w / 2, hh = p.h / 2;
    if (p.s === "tri") return `M0 ${-hh} L${w} ${hh} L${-w} ${hh} Z`;
    if (p.s === "rt") return `M${-w} ${-hh} L${-w} ${hh} L${w} ${hh} Z`;   // 직각이 왼쪽 아래 (가운데 = 긴 변 가운데)
    if (p.s === "par") { const u = p.h, f = p.m ? -1 : 1; return `M${-1.5 * u * f} ${0.5 * u} L${0.5 * u * f} ${0.5 * u} L${1.5 * u * f} ${-0.5 * u} L${-0.5 * u * f} ${-0.5 * u} Z`; }
    if (p.s === "semi") return `M${-w} ${hh} A${w} ${p.h} 0 0 1 ${w} ${hh} Z`;
    if (p.s === "dia") return `M0 ${-hh} L${w} 0 L0 ${hh} L${-w} 0 Z`;
    if (p.s === "trap") return `M${-w * 0.5} ${-hh} L${w * 0.5} ${-hh} L${w} ${hh} L${-w} ${hh} Z`;   // 0도는 좁은 쪽이 위
    if (p.s === "hex") return `M${-w} 0 L${-w / 2} ${-hh} L${w / 2} ${-hh} L${w} 0 L${w / 2} ${hh} L${-w / 2} ${hh} Z`;
    if (p.s === "heart") { const y0 = (-hh * 0.5).toFixed(2), f = (v) => v.toFixed(2); return `M0 ${hh} C${f(-w * 0.15)} ${f(hh * 0.7)} ${-w} ${f(hh * 0.2)} ${-w} ${y0} A${w / 2} ${f(hh * 0.5)} 0 0 1 0 ${y0} A${w / 2} ${f(hh * 0.5)} 0 0 1 ${w} ${y0} C${w} ${f(hh * 0.2)} ${f(w * 0.15)} ${f(hh * 0.7)} 0 ${hh} Z`; }   // 0도는 뾰족한 쪽이 아래, 칸이 정확히 w×h
    if (p.s === "star") { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 0.45 : 1, x = Math.cos(a) * R / 0.951 * w, y = ((Math.sin(a) * R + 1) / 1.809 * 2 - 1) * hh; d += (i ? " L" : "M") + x.toFixed(2) + " " + y.toFixed(2); } return d + " Z"; }   // 별 칸이 정확히 w×h
    if (p.s === "circ") return `M${-w} 0 A${w} ${hh} 0 1 0 ${w} 0 A${w} ${hh} 0 1 0 ${-w} 0 Z`;
    const rr = Math.min(2.5, w / 3);
    return `M${-w + rr} ${-hh} H${w - rr} Q${w} ${-hh} ${w} ${-hh + rr} V${hh - rr} Q${w} ${hh} ${w - rr} ${hh} H${-w + rr} Q${-w} ${hh} ${-w} ${hh - rr} V${-hh + rr} Q${-w} ${-hh} ${-w + rr} ${-hh} Z`;
  }
  /* 돌린 조각이 차지하는 칸 [왼, 위, 오른, 아래] (가운데 0,0 기준). 칠교 세모는 긴 변 가운데가 0,0 이라 한쪽으로 치우쳐요 → 실제 꼭짓점으로 재요 */
  function box(p) {
    const r = ((p.r % 180) + 180) % 180;
    if (p.s !== "par" && p.s !== "rt") { const [w, hh] = r === 90 ? [p.h, p.w] : [p.w, p.h]; return [-w / 2, -hh / 2, w / 2, hh / 2]; }
    const nums = shapeD(p).match(/-?\d+(\.\d+)?/g).map(Number), a = p.r * Math.PI / 180, xs = [], ys = [];
    for (let i = 0; i + 1 < nums.length; i += 2) { const x = nums[i], y = nums[i + 1]; xs.push(x * Math.cos(a) - y * Math.sin(a)); ys.push(x * Math.sin(a) + y * Math.cos(a)); }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const bbox = (p) => { const b = box(p); return [b[2] - b[0], b[3] - b[1]]; };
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
        d = P(b.s, 0, 0, Math.round(b.w * f), Math.round(b.h * f), b.r); if (b.m) d.m = b.m;
        if (Math.max(d.w, d.h) > 66) d = null;
      } else if (kind === "turn") {
        const turnable = parts.filter((p) => p.s === "tri" || p.s === "semi" || p.s === "trap" || p.s === "heart" || p.s === "rt" || p.s === "par" || p.s === "sqr" || (p.s === "rect" && Math.abs(p.w - p.h) >= 8));
        const b = turnable.length ? pick(turnable) : null;
        if (!b) return decoyFrom("shape", parts, used, picked);
        d = P(b.s, 0, 0, b.w, b.h, b.r + (b.s === "rect" ? 90 : b.s === "sqr" ? 45 : b.s === "par" ? pick([45, 90, 135]) : pick([90, 180, 270])));
        if (b.s === "par") d.m = Math.random() < 0.5 ? 1 - (b.m || 0) : b.m || 0;
      } else {
        const KINDS = ["sq", "tri", "semi", "circ", "dia", "heart", "star", "trap", "hex"];   // 2026-12-03 새 모양도 섞어요
        const others = KINDS.filter((s) => !parts.some((p) => p.s === s));
        const s = others.length ? pick(others) : pick(KINDS);
        const sz = Math.max(18, Math.min(40, Math.round((base.w + base.h) / 2)));
        d = P(s, 0, 0, sz, s === "semi" ? Math.round(sz / 2) : sz, 0);
      }
      if (d && !used.has(key(d)) && !tooClose(d, parts.concat(picked || []))) { used.add(key(d)); return d; }
    }
    return null;
  }
  /* 작은 걸음마다 조금씩 어렵게 (2026-12-01): 뒤 걸음일수록 조각 많은 그림 쪽 + 섞는 조각 하나·둘 더 (조각 카드는 많아야 9장) */
  /* 2026-12-03: 걸음이 오를수록 '조각 수 창'이 위로 옮겨 가요 (1걸음은 그 단계에서 조각 적은 그림, 5걸음은 조각 많은 그림).
     창 안 그림이 4개보다 적으면 아래로 넓혀서 같은 그림만 되풀이되지 않게 해요 */
  function tuneStage(stage, f) {
    f = Math.max(0, Math.min(1, f || 0));
    const span = stage.max - stage.min, all = stage.tan ? TANS : FIGS, cnt = (a, b) => all.filter((g) => g.parts.length >= a && g.parts.length <= b).length;
    let min = stage.min + Math.round(f * span * 0.75);
    const max = Math.min(stage.max, Math.max(min, stage.min + Math.round((0.25 + 0.75 * f) * span)));
    while (min > stage.min && cnt(min, max) < 6) min--;   // 한 판 5문제 안에서 같은 그림이 두 번 안 나오게 그림 6개 이상 (2026-12-03)
    const extra = f >= 0.75 ? 2 : f >= 0.4 ? 1 : 0;
    const more = ["shape", stage.decoys.includes("turn") ? "turn" : "size"].slice(0, extra);
    return Object.assign(stage, { min, max, decoys: stage.decoys.concat(more), outline: stage.outline || (stage.tan && f >= 0.9) });
  }
  function makeProblem(st, avoid) {
    const pool = (st.tan ? TANS : FIGS).filter((f) => f.parts.length >= st.min && f.parts.length <= st.max);
    const av = Array.isArray(avoid) ? avoid : [avoid];
    const fresh = pool.filter((f) => !av.includes(f.id));
    /* 다 최근에 나왔으면 가장 오래전에 나온 그림부터 (바로 앞 그림은 빼고) */
    const old = () => { const c = pool.filter((f) => f.id !== av[av.length - 1]); if (!c.length) return pool; const oi = Math.min(...c.map((f) => av.indexOf(f.id))); return c.filter((f) => av.indexOf(f.id) === oi); };
    const fig = pick(fresh.length ? fresh : old());
    const cols = shuffle(COLORS());
    const slots = fig.parts.map((p, i) => ({ p, col: cols[i % cols.length], filled: false }));
    const used = new Set(fig.parts.map(key));
    const tray = fig.parts.map((p, i) => ({ p, col: cols[i % cols.length], real: true }));
    const picked = [];
    st.decoys.slice(0, Math.max(0, 9 - fig.parts.length)).forEach((kind, i) => { const d = decoyFrom(kind, fig.parts, used, picked); if (d) picked.push(d); if (d) tray.push({ p: d, col: cols[(fig.parts.length + i) % cols.length], real: false }); });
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
    const b = box(it.p), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;   // 조각 모양 한가운데가 카드 한가운데
    return `<svg viewBox="${(cx - vw / 2).toFixed(2)} ${(cy - vh / 2).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}" aria-hidden="true"><path d="${shapeD(it.p)}" ${at(it.p, 0, 0)} fill="${it.col}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
  }
  const shapeName = (p) => T("g.blocks.shape." + p.s);
  JN.blocksArt = { pool: (st) => (st.tan ? TANS : FIGS).filter((f) => f.parts.length >= st.min && f.parts.length <= st.max).length, ids: () => FIGS.map((f) => f.id), svg: (id) => { const f = FIGS.concat(TANS).find((g) => g.id === id), cols = COLORS(); return figSvg({ slots: f.parts.map((p, i) => ({ p, col: cols[i % cols.length], filled: true })) }, false); } };   // 그림 모아 보기(시험·캡처)용
  /* 모양 조각 아이콘 (방 카드·새 소식에 쓰는 GAME_ICON 은 art.js 에 있어요) */

  JN.registerGame({
    id: "모양조각", stages: DATA.stages, tune: (st, f) => tuneStage(st, f),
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
          const fcs = getComputedStyle(fig), fw = fig.clientWidth - (parseFloat(fcs.paddingLeft) || 0) - (parseFloat(fcs.paddingRight) || 0);
          const k = (fw > 10 ? fw : fSize * 0.9) / 100;   // 그림판 1칸 = k px (2026-12-03: 그림판 안쪽 실제 너비로 재요 — 기기마다 여백이 달라도, 다 채운 뒤 살짝 커지는 움직임 중에도 조각과 빈자리가 똑같은 크기)
          const leftH = left.offsetHeight || fSize + 30;
          const cw = side ? W - fSize - 30 : W, ch = side ? H : H - leftH - 12;
          tray.style.maxWidth = cw + "px";
          prob.tray.forEach((it, i) => {
            const b = tray.children[i]; if (!b) return;
            const [pw, ph] = bbox(it.p);
            const bw = Math.max(60, pw * k + 18), bh = Math.max(60, ph * k + 18);
            b.style.width = bw + "px"; b.style.height = bh + "px";
            b.innerHTML = pieceSvg(it, bw / k, bh / k);
            const cw2 = b.clientWidth, ch2 = b.clientHeight;   // 단추 안쪽이 정한 크기와 다르면(테두리·최소 크기) 안쪽 크기로 다시 맞춰요
            if (cw2 > 10 && ch2 > 10 && (Math.abs(cw2 - bw) > 0.5 || Math.abs(ch2 - bh) > 0.5)) b.innerHTML = pieceSvg(it, cw2 / k, ch2 / k);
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
        /* 지난 판들에 나온 그림(mem.bkRecent, 최근 12개)은 뒤로 미뤄요 — 같은 그림만 되풀이되지 않게 */
        const recent = Array.isArray(mem.bkRecent) ? mem.bkRecent.filter((x) => typeof x === "string") : [];
        prob = makeProblem(st, recent.concat(lastFig ? [lastFig] : [])); lastFig = prob.fig.id; busy = false;
        mem.bkRecent = recent.filter((x) => x !== lastFig).concat(lastFig).slice(-12); ctx.saveMem(); hinted = false; figMiss = 0;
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
          allFigs: () => FIGS.concat(TANS).map((f) => ({ id: f.id, n: f.parts.length, svg: figSvg({ slots: f.parts.map((p, i) => ({ p, col: COLORS()[i % 7], filled: true })) }, false) })),
          makeProblem: (i) => { const p = makeProblem(DATA.stages[i]); return { fig: p.fig.id, slots: p.slots.map((s) => key(s.p)), tray: p.tray.map((t) => key(t.p)), real: p.tray.map((t) => t.real) }; },
        },
      };
    },
  });
})();
