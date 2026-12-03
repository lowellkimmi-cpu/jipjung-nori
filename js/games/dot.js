/* 점 잇기 (그리기 놀이 방, 2026-11-30) — 숫자(높은 단계는 가나다) 순서대로 점을 톡톡 이으면 그림이 나와요
   - 그림은 이 파일 안의 점 좌표(가로·세로 0~100)로만 그려요. 새 그림 파일·새 캐릭터 없음.
   - 단계: 점 4~6개 → 7~9개 → 10~12개 → 14~16개 → 가나다 순서(점 7~12개). 그림 27장, 다 이으면 꾸밈(눈·창문·바퀴…)이 나타나요
   - 한 판 = 그림 3장. 벌 없음: 순서가 아닌 점을 누르면 그 점만 살짝 흔들리고, 다시 고르면 돼요.
   - 이미 이은 점을 다시 누르는 건 틀린 것으로 세지 않아요. 마지막 점을 이으면 첫 점으로 저절로 닫히고 그림에 색이 칠해져요.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 다음 점을 가리켜요.
   - 크레용 상자(수집, 2026-12-01): 한 판(그림 3장)을 끝까지 하면 잘못 누른 점이 있어도 크레용이 정해진 순서대로 하나씩 상자에 들어가요(무작위 아님, 12개).
     12개가 다 모이면 완성 카드. 새로 시작은 보호자 설정의 '크레용 상자 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.crayons). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, shuffle = U.shuffle, T = JN.t;
  const C = Art.COLORS || {};
  const r1 = (a) => a.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  function starPts() { const o = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 19 : 43; o.push([50 + r * Math.cos(a), 54 + r * Math.sin(a)]); } return r1(o); }
  function heartPts(n) { const o = []; for (let i = 0; i < n; i++) { const t = Math.PI * 2 * i / n; const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); o.push([50 + x * 2.5, 46 - y * 2.5]); } return r1(o); }
  /* 그림 27장 (2026-12-01 '그림이 단순하고 반복' 요청): 단계마다 6~9장에서 골라요.
     점끼리 가장 가까운 거리가 12 이상이라(가로세로 100 기준) 아이 손가락으로 골라 누를 수 있어요.
     deco: 다 이으면 색과 함께 나타나는 꾸밈(눈·창문·바퀴·무늬…). 코드로만 그린 그림이고 새 캐릭터 없음 */
  const INK = Art.INK || "#4A3F37";
  const PICS = {
    집: { pts: [[50,12],[86,44],[86,88],[14,88],[14,44]], fill: C.apricot || "#EB9468",
      deco: `<rect x="42" y="62" width="16" height="26" rx="2" fill="#B98A63" stroke="${INK}" stroke-width="1.4"/><rect x="22" y="52" width="14" height="12" fill="#CFE4F2" stroke="${INK}" stroke-width="1.4"/><path d="M29 52 V64 M22 58 H36" stroke="${INK}" stroke-width="1"/><rect x="66" y="22" width="8" height="14" fill="#B98A63" stroke="${INK}" stroke-width="1.2"/><circle cx="55" cy="76" r="1.2" fill="${INK}"/>` },
    연: { pts: [[50,8],[82,40],[50,92],[18,40]], fill: C.sky || "#82ADD3",
      deco: `<path d="M50 8 V92 M18 40 H82" stroke="${INK}" stroke-width="1.2"/><path d="M50 92 C42 96 46 99 38 99" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M50 8 L82 40 L50 40 Z" fill="#F0B23A" opacity=".8"/><path d="M50 40 L18 40 L50 92 Z" fill="#F0B23A" opacity=".8"/>` },
    텐트: { pts: [[50,12],[90,86],[62,86],[50,62],[38,86],[10,86]], fill: C.sage || "#93C08A",
      deco: `<path d="M50 12 V4 L60 7 L50 10" fill="#E9827A" stroke="${INK}" stroke-width="1.2"/><path d="M50 62 L62 86 L38 86 Z" fill="#6B5D52" opacity=".75"/><path d="M50 16 L50 62" stroke="${INK}" stroke-width="1" stroke-dasharray="2 2"/>` },
    아이스크림: { pts: [[50,94],[74,46],[64,16],[36,16],[26,46]], fill: C.apricot || "#EB9468",
      deco: `<path d="M26 46 C24 24 38 12 50 12 C62 12 76 24 74 46 Z" fill="#F4B6C2" stroke="${INK}" stroke-width="1.4"/><path d="M32 54 L66 76 M68 54 L36 78 M40 50 L60 88 M60 50 L42 86" stroke="#B98A63" stroke-width="1.2"/><circle cx="50" cy="10" r="5" fill="#E9827A" stroke="${INK}" stroke-width="1.2"/><circle cx="40" cy="30" r="1.5" fill="#7FAAD0"/><circle cx="58" cy="26" r="1.5" fill="#9CC97A"/><circle cx="62" cy="38" r="1.5" fill="#F0B23A"/>` },
    보석: { pts: [[30,20],[70,20],[90,42],[50,90],[10,42]], fill: C.lilac || "#BC93CC",
      deco: `<path d="M10 42 H90 M30 20 L40 42 L50 20 L60 42 L70 20 M40 42 L50 90 L60 42" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M34 26 L38 34" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>` },
    돛단배: { pts: [[50,8],[84,62],[76,88],[24,88],[12,62],[50,62]], fill: C.dustyblue || "#7FAAD0",
      deco: `<path d="M50 8 L84 62 L50 62 Z" fill="#FFFDF7" stroke="${INK}" stroke-width="1.4"/><path d="M12 62 H84 L76 88 H24 Z" fill="#B98A63" stroke="${INK}" stroke-width="1.4"/><circle cx="36" cy="74" r="3" fill="#FFFDF7" stroke="${INK}" stroke-width="1"/><circle cx="62" cy="74" r="3" fill="#FFFDF7" stroke="${INK}" stroke-width="1"/><path d="M4 95 Q12 90 20 95 T36 95 T52 95 T68 95 T84 95 T96 95" fill="none" stroke="#7FAAD0" stroke-width="1.6"/>` },
    물고기: { pts: [[10,50],[32,26],[62,30],[88,14],[76,50],[88,86],[62,70],[32,74]], fill: C.dustyblue || "#7FAAD0",
      deco: `<circle cx="26" cy="46" r="4" fill="#FFFDF7" stroke="${INK}" stroke-width="1.2"/><circle cx="27" cy="46" r="2" fill="${INK}"/><path d="M40 38 Q46 50 40 62 M50 36 Q56 50 50 64 M60 38 Q66 50 60 62" fill="none" stroke="${INK}" stroke-width="1.1"/><path d="M14 56 Q18 58 20 56" fill="none" stroke="${INK}" stroke-width="1.1"/><circle cx="6" cy="34" r="2" fill="none" stroke="#7FAAD0"/><circle cx="10" cy="24" r="3" fill="none" stroke="#7FAAD0"/>` },
    로켓: { pts: [[50,8],[66,32],[66,68],[84,88],[50,78],[16,88],[34,68],[34,32]], fill: C.rose || "#EE9A8A",
      deco: `<circle cx="50" cy="40" r="8" fill="#CFE4F2" stroke="${INK}" stroke-width="1.4"/><path d="M38 24 H62" stroke="${INK}" stroke-width="1.2"/><path d="M42 80 L50 98 L58 80 Z" fill="#F0B23A" stroke="${INK}" stroke-width="1.2"/><path d="M46 82 L50 92 L54 82 Z" fill="#E9827A"/><path d="M34 58 H66" stroke="${INK}" stroke-width="1.2"/>` },
    왕관: { pts: [[12,28],[31,52],[50,16],[69,52],[88,28],[80,84],[20,84]], fill: C.mustard || "#F0B23A",
      deco: `<circle cx="12" cy="24" r="3.4" fill="#E9827A" stroke="${INK}" stroke-width="1"/><circle cx="50" cy="12" r="3.4" fill="#7FAAD0" stroke="${INK}" stroke-width="1"/><circle cx="88" cy="24" r="3.4" fill="#9CC97A" stroke="${INK}" stroke-width="1"/><path d="M22 70 H78" stroke="${INK}" stroke-width="1.2"/><circle cx="35" cy="77" r="3" fill="#E9827A"/><circle cx="50" cy="77" r="3" fill="#7FAAD0"/><circle cx="65" cy="77" r="3" fill="#9CC97A"/>` },
    버섯: { pts: [[50,10],[82,24],[92,48],[62,50],[62,88],[38,88],[38,50],[8,48],[18,24]], fill: C.rose || "#EE9A8A",
      deco: `<path d="M38 50 H62 V88 H38 Z" fill="#FDF6E6" stroke="${INK}" stroke-width="1.4"/><circle cx="34" cy="30" r="6" fill="#FFFDF7"/><circle cx="62" cy="24" r="5" fill="#FFFDF7"/><circle cx="76" cy="40" r="4" fill="#FFFDF7"/><circle cx="50" cy="40" r="3.4" fill="#FFFDF7"/><circle cx="20" cy="42" r="3" fill="#FFFDF7"/><path d="M28 92 Q34 86 40 92 M60 92 Q66 86 72 92" fill="none" stroke="#76A03E" stroke-width="1.6"/>` },
    자동차: { pts: [[8,72],[8,52],[24,48],[36,28],[66,28],[78,48],[92,52],[92,72],[50,72]], fill: C.sky || "#82ADD3",
      deco: `<path d="M40 34 H50 V48 H30 Z M56 34 H64 L72 48 H56 Z" fill="#CFE4F2" stroke="${INK}" stroke-width="1.2"/><circle cx="28" cy="74" r="9" fill="#6B5D52" stroke="${INK}" stroke-width="1.4"/><circle cx="28" cy="74" r="3.5" fill="#DDD3C4"/><circle cx="72" cy="74" r="9" fill="#6B5D52" stroke="${INK}" stroke-width="1.4"/><circle cx="72" cy="74" r="3.5" fill="#DDD3C4"/><circle cx="88" cy="58" r="2.6" fill="#F2CF5B" stroke="${INK}" stroke-width="1"/><path d="M52 56 H58" stroke="${INK}" stroke-width="1.4"/>` },
    컵케이크: { pts: [[30,92],[22,56],[10,48],[28,24],[50,12],[72,24],[90,48],[78,56],[70,92]], fill: C.pink || "#EF9D8D",
      deco: `<path d="M22 56 H78 L70 92 H30 Z" fill="#B98A63" stroke="${INK}" stroke-width="1.4"/><path d="M34 58 L38 90 M46 58 L48 90 M54 58 L52 90 M66 58 L62 90" stroke="${INK}" stroke-width="1"/><circle cx="50" cy="8" r="5" fill="#E9827A" stroke="${INK}" stroke-width="1.2"/><path d="M34 34 l3 -2 M46 26 l3 2 M60 34 l-3 -2 M40 44 l3 1 M64 44 l-3 2" stroke="#7FAAD0" stroke-width="2" stroke-linecap="round"/>` },
    새: { pts: [[10,50],[24,38],[44,34],[60,14],[66,36],[88,30],[76,52],[56,72],[28,70]], fill: C.honey || "#F0AE45",
      deco: `<path d="M10 50 L2 47 L10 44" fill="#F2A65E" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="46" r="2.4" fill="${INK}"/><path d="M44 44 Q56 40 64 50 Q54 58 44 54" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M40 72 V82 M50 70 V82 M36 82 H44 M46 82 H54" stroke="#F2A65E" stroke-width="1.8" stroke-linecap="round"/>` },
    별: { pts: [[50.0,11.0],[61.2,38.6],[90.9,40.7],[68.1,59.9],[75.3,88.8],[50.0,73.0],[24.7,88.8],[31.9,59.9],[9.1,40.7],[38.8,38.6]], fill: C.honey || "#F0AE45",
      deco: `<circle cx="43" cy="54" r="2.2" fill="${INK}"/><circle cx="57" cy="54" r="2.2" fill="${INK}"/><path d="M45 61 Q50 65 55 61" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><circle cx="39" cy="60" r="2.4" fill="#E9827A" opacity=".6"/><circle cx="61" cy="60" r="2.4" fill="#E9827A" opacity=".6"/>` },
    하트: { pts: [[50,30],[66,14],[84,16],[94,32],[88,54],[70,72],[50,90],[30,72],[12,54],[6,32],[16,16],[34,14]], fill: C.pink || "#EF9D8D",
      deco: `<path d="M30 30 Q34 24 40 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><path d="M8 14 l3 3 M8 17 l3 -3 M88 12 l3 3 M88 15 l3 -3" stroke="#F0B23A" stroke-width="1.4"/>` },
    고양이: { pts: [[20,12],[38,32],[62,32],[80,12],[86,44],[82,66],[66,84],[50,88],[34,84],[18,66],[14,44]], fill: C.sand || "#DDBE8E",
      deco: `<path d="M22 20 L32 32 L24 36 Z M78 20 L68 32 L76 36 Z" fill="#F4B6C2"/><circle cx="38" cy="54" r="3" fill="${INK}"/><circle cx="62" cy="54" r="3" fill="${INK}"/><path d="M47 62 H53 L50 66 Z" fill="#E9827A" stroke="${INK}" stroke-width=".8"/><path d="M50 66 Q46 72 42 70 M50 66 Q54 72 58 70" fill="none" stroke="${INK}" stroke-width="1.1"/><path d="M28 62 H12 M28 66 L14 72 M72 62 H88 M72 66 L86 72" stroke="${INK}" stroke-width=".9"/>` },
    사과: { pts: [[50,28],[66,18],[84,26],[90,48],[82,74],[64,90],[50,84],[36,90],[18,74],[10,48],[16,26],[34,18]], fill: C.terracotta || "#DD7550",
      deco: `<path d="M50 28 Q50 16 56 8" fill="none" stroke="#6B5D52" stroke-width="2.4" stroke-linecap="round"/><path d="M54 14 Q66 4 74 12 Q64 20 54 14 Z" fill="#76A03E" stroke="${INK}" stroke-width="1.1"/><path d="M24 40 Q22 50 26 58" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>` },
    해: { pts: [[50.0,6.0],[62.0,29.2],[88.1,28.0],[74.0,50.0],[88.1,72.0],[62.0,70.8],[50.0,94.0],[38.0,70.8],[11.9,72.0],[26.0,50.0],[11.9,28.0],[38.0,29.2]], fill: C.honey || "#F0AE45",
      deco: `<circle cx="50" cy="50" r="20" fill="#F2CF5B" stroke="${INK}" stroke-width="1.4"/><circle cx="43" cy="47" r="2.2" fill="${INK}"/><circle cx="57" cy="47" r="2.2" fill="${INK}"/><path d="M43 55 Q50 61 57 55" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>` },
    거북이: { pts: [[10,66],[22,40],[44,26],[66,30],[80,46],[94,46],[90,62],[78,66],[74,80],[60,72],[38,72],[26,82]], fill: C.sage || "#93C08A",
      deco: `<path d="M14 64 Q22 34 46 30 Q70 32 78 62 Z" fill="#76A03E" opacity=".55"/><path d="M34 46 L46 38 L58 46 L54 58 L38 58 Z M46 38 L44 30 M58 46 L72 44 M54 58 L60 66 M38 58 L30 64 M34 46 L22 48" fill="none" stroke="${INK}" stroke-width="1.2"/><circle cx="88" cy="52" r="2" fill="${INK}"/>` },
    튤립: { pts: [[50,64],[30,58],[18,36],[22,12],[36,26],[50,10],[64,26],[78,12],[82,36],[70,58]], fill: C.rose || "#EE9A8A",
      deco: `<path d="M50 64 V98" stroke="#76A03E" stroke-width="3" stroke-linecap="round"/><path d="M50 88 Q34 86 28 72 Q44 72 50 86 Z M50 82 Q64 76 72 66 Q66 82 50 86 Z" fill="#9CC97A" stroke="${INK}" stroke-width="1.1"/><path d="M36 26 Q42 46 50 64 Q58 46 64 26" fill="none" stroke="${INK}" stroke-width="1.1"/>` },
    기차: { pts: [[8,82],[8,50],[20,50],[20,28],[34,28],[34,50],[56,50],[56,22],[90,22],[90,82],[50,82]], fill: C.terracotta || "#DD7550",
      deco: `<rect x="62" y="30" width="20" height="16" rx="2" fill="#CFE4F2" stroke="${INK}" stroke-width="1.2"/><circle cx="24" cy="84" r="8" fill="#6B5D52" stroke="${INK}" stroke-width="1.3"/><circle cx="48" cy="84" r="8" fill="#6B5D52" stroke="${INK}" stroke-width="1.3"/><circle cx="74" cy="84" r="8" fill="#6B5D52" stroke="${INK}" stroke-width="1.3"/><circle cx="27" cy="18" r="5" fill="#EFE7DA" stroke="${INK}" stroke-width="1"/><circle cx="36" cy="10" r="6" fill="#EFE7DA" stroke="${INK}" stroke-width="1"/><path d="M10 64 H54" stroke="#F0B23A" stroke-width="3"/>` },
    성: { pts: [[8,92],[8,20],[32,20],[32,40],[68,40],[68,20],[92,20],[92,92],[62,92],[62,68],[38,68],[38,92]], fill: C.lilac || "#BC93CC",
      deco: `<path d="M38 92 V74 Q50 62 62 74 V92" fill="#6B5D52" opacity=".8"/><rect x="16" y="30" width="8" height="12" rx="4" fill="#CFE4F2" stroke="${INK}" stroke-width="1"/><rect x="76" y="30" width="8" height="12" rx="4" fill="#CFE4F2" stroke="${INK}" stroke-width="1"/><path d="M50 40 V20 L62 24 L50 28" fill="#E9827A" stroke="${INK}" stroke-width="1.1"/><path d="M8 56 H38 M62 56 H92" stroke="${INK}" stroke-width=".9" stroke-dasharray="3 3"/>` },
    나무: { pts: [[50,6],[74,32],[59,32],[82,56],[65,56],[90,80],[57,80],[57,94],[43,94],[43,80],[10,80],[35,56],[18,56],[41,32],[26,32]], fill: C.leaf || "#76A03E",
      deco: `<rect x="43" y="80" width="14" height="14" fill="#B98A63" stroke="${INK}" stroke-width="1.2"/><circle cx="44" cy="44" r="3.4" fill="#E9827A" stroke="${INK}" stroke-width=".9"/><circle cx="62" cy="64" r="3.4" fill="#F0B23A" stroke="${INK}" stroke-width=".9"/><circle cx="34" cy="70" r="3.4" fill="#7FAAD0" stroke="${INK}" stroke-width=".9"/><path d="M50 2 l1.6 3.4 3.6 .4 -2.7 2.4 .8 3.6 -3.3 -1.9 -3.3 1.9 .8 -3.6 -2.7 -2.4 3.6 -.4 Z" fill="#F2CF5B" stroke="${INK}" stroke-width=".8"/>` },
    토끼: { pts: [[26,8],[40,8],[42,38],[58,38],[60,8],[74,8],[74,40],[86,60],[78,82],[60,92],[40,92],[22,82],[14,60],[26,40]], fill: "#E6D8C6",
      deco: `<path d="M30 12 H36 L37 34 H31 Z M64 12 H70 L69 34 H63 Z" fill="#F4B6C2"/><circle cx="38" cy="60" r="3" fill="${INK}"/><circle cx="62" cy="60" r="3" fill="${INK}"/><path d="M46 68 H54 L50 72 Z" fill="#E9827A"/><path d="M50 72 Q46 78 42 76 M50 72 Q54 78 58 76" fill="none" stroke="${INK}" stroke-width="1.1"/><circle cx="30" cy="70" r="3.4" fill="#F4B6C2" opacity=".7"/><circle cx="70" cy="70" r="3.4" fill="#F4B6C2" opacity=".7"/>` },
    비행기: { pts: [[50,6],[59,22],[59,40],[94,58],[92,70],[59,62],[59,80],[72,92],[50,90],[28,92],[41,80],[41,62],[8,70],[6,58],[41,40],[41,22]], fill: C.dustyblue || "#7FAAD0",
      deco: `<path d="M45 16 Q50 10 55 16 Z" fill="#CFE4F2" stroke="${INK}" stroke-width="1"/><circle cx="50" cy="30" r="2.4" fill="#CFE4F2" stroke="${INK}" stroke-width=".9"/><circle cx="50" cy="40" r="2.4" fill="#CFE4F2" stroke="${INK}" stroke-width=".9"/><circle cx="50" cy="50" r="2.4" fill="#CFE4F2" stroke="${INK}" stroke-width=".9"/><path d="M70 58 H78 M22 58 H30" stroke="#E9827A" stroke-width="3" stroke-linecap="round"/>` },
    공룡: { pts: [[6,86],[20,64],[30,44],[46,34],[62,34],[66,16],[82,10],[94,22],[86,34],[74,40],[70,62],[82,86],[66,86],[56,68],[38,68],[30,86]], fill: C.sage || "#93C08A",
      deco: `<circle cx="80" cy="20" r="2.4" fill="${INK}"/><path d="M86 28 H92" stroke="${INK}" stroke-width="1.1"/><path d="M34 40 l4 -8 4 6 4 -9 4 7 4 -8 4 6" fill="#F0B23A" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="44" cy="52" r="3" fill="#76A03E" opacity=".7"/><circle cx="56" cy="48" r="2.4" fill="#76A03E" opacity=".7"/><circle cx="36" cy="58" r="2" fill="#76A03E" opacity=".7"/>` },
    나비: { pts: [[50,30],[64,12],[88,18],[86,42],[66,52],[84,70],[70,90],[50,70],[30,90],[16,70],[34,52],[14,42],[12,18],[36,12]], fill: C.lilac || "#BC93CC",
      deco: `<path d="M50 26 V78" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M50 28 Q46 18 40 14 M50 28 Q54 18 60 14" fill="none" stroke="${INK}" stroke-width="1.1"/><circle cx="72" cy="30" r="6" fill="#F2CF5B" stroke="${INK}" stroke-width="1"/><circle cx="28" cy="30" r="6" fill="#F2CF5B" stroke="${INK}" stroke-width="1"/><circle cx="70" cy="70" r="4" fill="#7FAAD0" stroke="${INK}" stroke-width="1"/><circle cx="30" cy="70" r="4" fill="#7FAAD0" stroke="${INK}" stroke-width="1"/>` },
    /* 4단계 끝 걸음용 큰 그림 (점 18~20개, 2026-12-01) */
    고래: { pts: [[8,56],[14,40],[28,30],[46,26],[62,28],[74,36],[84,26],[96,18],[92,38],[85,49],[92,62],[96,80],[84,72],[74,62],[64,72],[48,78],[30,76],[16,68]], fill: C.dustyblue || "#7FAAD0",
      deco: `<circle cx="26" cy="48" r="2.6" fill="${INK}"/><path d="M14 60 Q22 66 32 62" fill="none" stroke="${INK}" stroke-width="1.1"/><path d="M24 64 Q44 72 64 62" fill="none" stroke="#CFE4F2" stroke-width="3" stroke-linecap="round"/><path d="M40 22 Q38 12 32 8 M40 22 Q42 12 48 8" fill="none" stroke="#7FAAD0" stroke-width="1.6" stroke-linecap="round"/>` },
    문어: { pts: [[50,8],[68,14],[78,30],[78,50],[90,64],[94,82],[80,72],[68,62],[64,84],[52,70],[40,84],[36,62],[22,72],[8,82],[12,64],[24,50],[24,30],[34,14]], fill: C.rose || "#EE9A8A",
      deco: `<circle cx="42" cy="36" r="3" fill="${INK}"/><circle cx="58" cy="36" r="3" fill="${INK}"/><path d="M44 46 Q50 51 56 46" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/><circle cx="36" cy="44" r="3.2" fill="#F4B6C2" opacity=".8"/><circle cx="64" cy="44" r="3.2" fill="#F4B6C2" opacity=".8"/><circle cx="84" cy="70" r="1.8" fill="#FBE3DC"/><circle cx="16" cy="72" r="1.8" fill="#FBE3DC"/><circle cx="58" cy="72" r="1.8" fill="#FBE3DC"/>` },
    로봇: { pts: [[30,6],[42,6],[42,18],[58,18],[58,6],[70,6],[70,40],[88,46],[88,62],[70,58],[70,92],[56,92],[56,72],[44,72],[44,92],[30,92],[30,58],[12,62],[12,46],[30,40]], fill: C.sky || "#82ADD3",
      deco: `<rect x="36" y="24" width="28" height="12" rx="3" fill="#FCF7EC" stroke="${INK}" stroke-width="1"/><circle cx="44" cy="30" r="2.6" fill="${INK}"/><circle cx="56" cy="30" r="2.6" fill="${INK}"/><rect x="40" y="46" width="20" height="12" rx="2" fill="#F0B23A" stroke="${INK}" stroke-width="1"/><circle cx="45" cy="52" r="1.8" fill="#E9827A"/><circle cx="55" cy="52" r="1.8" fill="#76A03E"/>` },
  };
  const GANADA = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차", "카", "타", "파", "하"];
  const DATA = {
    stages: [
      { id: "d5", name: T("g.dot.s1"), pool: ["집", "연", "텐트", "아이스크림", "보석", "돛단배"], ganada: false },
      { id: "d8", name: T("g.dot.s2"), pool: ["물고기", "로켓", "왕관", "버섯", "자동차", "컵케이크", "새"], ganada: false },
      { id: "d10", name: T("g.dot.s3"), pool: ["별", "하트", "고양이", "사과", "해", "거북이", "튤립", "기차", "성"], ganada: false },
      { id: "d15", name: T("g.dot.s4"), pool: ["나무", "토끼", "비행기", "공룡", "나비", "고래", "문어", "로봇"], ganada: false },
      { id: "dk", name: T("g.dot.s5"), pool: ["왕관", "물고기", "로켓", "버섯", "자동차", "새", "별", "고양이", "해", "튤립", "기차", "거북이"], ganada: true },
    ],
    picsPerGame: 3, passMistakes: 3, timing: { showPicMs: 1500 },
  };
  /* 작은 걸음마다 점이 늘어나요 (2026-12-01, 단계가 올라가도 같은 그림만 되풀이되던 것):
     단계 그림을 점 수 순서로 줄 세우고(다음 단계의 쉬운 그림 2장까지 이어 붙임), 걸음이 오를수록 더 많은 점 쪽 5장 창에서 골라요.
     1걸음 = 그 단계에서 가장 점이 적은 그림들 → 5걸음 = 다음 단계 문턱 그림까지 */
  const nPts = (k) => PICS[k].pts.length;
  const LADDER = DATA.stages.map((s, i) => {
    const own = s.pool.slice().sort((a, b) => nPts(a) - nPts(b));
    const nx = DATA.stages[i + 1];
    const more = nx && !nx.ganada && !s.ganada ? nx.pool.slice().sort((a, b) => nPts(a) - nPts(b)).filter((k) => !own.includes(k)).slice(0, 2) : [];
    return own.concat(more);
  });
  const WIN = 5;   // 5장 창: 한 판 3장을 뽑아도 다음 걸음 창에 새 그림이 2장 이상 남아 되풀이가 많아야 1장 (2026-12-02, 4장일 땐 4번 중 1번 2장 되풀이)
  function tuneStage(stage, f) {
    const lad = LADDER[DATA.stages.findIndex((s) => s.id === stage.id)] || stage.pool;
    const start = Math.round(Math.max(0, Math.min(1, f || 0)) * Math.max(0, lad.length - WIN));
    return Object.assign(stage, { pool: lad.slice(start, start + WIN) });
  }
  /* 크레용 상자 12개 (정해진 순서): 크레용 색 12가지 + 겉종이 무늬 4가지(줄·물결·점·톱니). 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·쿠키·등불·도장…)과 겹치지 않게 '크레용'이에요.
     그리기 놀이 방과 어울리는 그림 도구. 얼굴·글자 없음 */
  const CR_MAX = 12;
  const CR_COLORS = ["#E9827A", "#F2A65E", "#F2CF5B", "#9CC97A", "#6FB3A8", "#7FA8D8", "#A493D2", "#E59AB8", "#B98A63", "#8EC5E8", "#C9D96A", "#F0B49A"];
  function crayonBody(i) {
    const INK = Art.INK || "#4A3F37", W = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = CR_COLORS[i % CR_MAX], pat = i % 4;
    let b = `<path d="M7 20 L12 6 L17 20 Z" fill="${c}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;   // 뾰족한 끝
    b += `<rect x="5" y="19" width="14" height="50" rx="2.5" fill="${c}" stroke="${INK}" stroke-width="1.8"/>`;
    b += `<rect x="5" y="30" width="14" height="28" fill="${W}" stroke="${INK}" stroke-width="1.4"/>`;                    // 겉종이
    const marks = [
      `<path d="M5 37 H19 M5 44 H19 M5 51 H19" stroke="${c}" stroke-width="2.6"/>`,                                    // 줄
      `<path d="M5 40 Q8.5 36 12 40 T19 40 M5 49 Q8.5 45 12 49 T19 49" fill="none" stroke="${c}" stroke-width="2.4"/>`,  // 물결
      `<circle cx="9" cy="37" r="2" fill="${c}"/><circle cx="15" cy="44" r="2" fill="${c}"/><circle cx="9" cy="51" r="2" fill="${c}"/>`,   // 점
      `<path d="M5 41 L8.5 37 L12 41 L15.5 37 L19 41 M5 50 L8.5 46 L12 50 L15.5 46 L19 50" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`,   // 톱니
    ];
    b += marks[pat];
    return b;
  }
  const crayonSvg = (i) => `<svg viewBox="0 0 24 74" aria-hidden="true">${crayonBody(i)}</svg>`;
  /* 크레용 상자 그림 (가로 260 × 세로 220): 두 칸 상자에 6개씩 정해진 자리 */
  function boxSvg() {
    const C2 = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="252" height="212" rx="16" fill="${C2.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2.4"/>`;
    for (let r = 0; r < 2; r++) {
      const y = 14 + r * 102;
      b += `<rect x="18" y="${y + 58}" width="224" height="30" rx="6" fill="${C2.sky || "#82ADD3"}" stroke="${INK}" stroke-width="2.2"/>`;   // 상자 앞판
    }
    for (let i = 0; i < CR_MAX; i++) {
      const col = i % 6, row = Math.floor(i / 6), x = 30 + col * 35, y = 14 + row * 102 + (col % 2 ? 4 : 0);
      b += `<g transform="translate(${x} ${y}) scale(1.1)">${crayonBody(i)}</g>`;
    }
    for (let r = 0; r < 2; r++) {   // 앞판을 크레용 앞에 한 번 더 (크레용 아래쪽이 상자 안에 들어간 것처럼)
      const y = 14 + r * 102;
      b += `<rect x="18" y="${y + 66}" width="224" height="22" rx="6" fill="${C2.sky || "#82ADD3"}" stroke="${INK}" stroke-width="2.2"/>`;
    }
    return `<svg viewBox="0 0 260 220" aria-hidden="true">${b}</svg>`;
  }
  const CR_ICON = `<svg viewBox="0 0 24 74" aria-hidden="true"><path class="cr-o" d="M7 20 L12 6 L17 20 Z"/><rect class="cr-o" x="5" y="19" width="14" height="50" rx="2.5"/><rect class="cr-w" x="5" y="30" width="14" height="28"/></svg>`;
  const minDist = (p) => { let m = 1e9; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) m = Math.min(m, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1])); return m; };
  /* 숫자·글자 자리: 꼭짓점의 바깥쪽(두 변 사이를 반으로 나눈 방향)으로 조금, 안으로 꺾인 점은 그림 안쪽으로.
     앞 글자와 겹치면 반대쪽 → 옆쪽 순서로 옮겨요 */
  function labelSpots(pts) {
    const n = pts.length; let area = 0;
    for (let k = 0; k < n; k++) { const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % n]; area += x1 * y2 - x2 * y1; }
    const sg = area > 0 ? 1 : -1, cl = (v) => Math.max(5, Math.min(95, v)), out = [];
    const nrm = (dx, dy) => { const d = Math.hypot(dx, dy) || 1; return [sg * dy / d, -sg * dx / d]; };
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i], [px, py] = pts[(i - 1 + n) % n], [nx, ny] = pts[(i + 1) % n];
      const a1 = nrm(x - px, y - py), a2 = nrm(nx - x, ny - y);
      let dx = a1[0] + a2[0], dy = a1[1] + a2[1]; const d = Math.hypot(dx, dy);
      if (d < 0.2) { dx = a1[0]; dy = a1[1]; } else { dx /= d; dy /= d; }
      if (((x - px) * (ny - y) - (y - py) * (nx - x)) * sg < 0) { dx = -dx; dy = -dy; }
      /* 바깥쪽 → 안쪽 → 옆쪽 → 비스듬히, 그다음 조금 더 멀리. 판 가장자리에 눌려 점을 덮으면 다음 자리로 (2026-12-01) */
      const dirs = [[dx, dy], [-dx, -dy], [dy, -dx], [-dy, dx], [dx + dy, dy - dx], [dx - dy, dy + dx], [-dx + dy, -dy - dx], [-dx - dy, -dy + dx]]
        .map(([ux, uy]) => { const L = Math.hypot(ux, uy) || 1; return [ux / L, uy / L]; });
      const cands = [];
      for (const R of [9.5, 12]) for (const [ux, uy] of dirs) cands.push([cl(x + ux * R), Math.max(8, Math.min(96, y + uy * R + 2))]);   // 판 테두리에 글자가 걸치지 않게 (2026-12-02 끝까지 해 보기 4차)
      const gap = (c) => Math.min(...out.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) / 8), ...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - (c[1] - 2)) / 6));   // 글자 가운데(바닥선보다 2 위)와 점 사이 거리
      out.push(cands.find((c) => gap(c) >= 1) || cands.reduce((m, c) => (gap(c) > gap(m) ? c : m), cands[0]));
    }
    return out;
  }

  JN.registerGame({
    id: "점잇기", stages: DATA.stages, tune: (st, f) => tuneStage(st, f),
    hintHelp: { always: T("g.dot.hh.always"), button: T("g.dot.hh.button"), none: T("g.dot.hh.none") },
    parentNote: T("g.dot.parentNote"),
    /* 보호자 설정의 '크레용 상자 비우기': 지우는 것은 이 아이의 크레용 수(mem.crayons)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "crayons", max: CR_MAX, label: T("g.dot.reset.label"), sub: T("g.dot.reset.sub"), button: T("g.dot.reset.btn"), confirm: T("g.dot.reset.confirm"), done: T("g.dot.reset.done"), nowKey: "g.dot.reset.now" },
    chart: { key: "pics", label: T("g.dot.chart"), unit: T("g.dot.unit") },
    describe: (e) => T("g.dot.describe", { n: e.pics || DATA.picsPerGame, m: e.mistakes || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.dot.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("dt-board");
      const pad = h("div", { class: "dt-pad", role: "group", "aria-label": T("g.dot.pad.aria") });
      const caption = h("div", { class: "dt-cap", "aria-live": "polite" });
      board.append(pad, caption);
      /* 지난 판들에 나온 그림(mem.dtRecent, 최근 8장)은 뒤로 미뤄서 같은 그림이 되풀이되지 않게 해요 */
      const recent = Array.isArray(mem.dtRecent) ? mem.dtRecent.filter((k) => PICS[k]) : [];
      const fresh = shuffle(st.pool.filter((k) => !recent.includes(k))), old = st.pool.filter((k) => recent.includes(k)).sort((a, b) => recent.indexOf(a) - recent.indexOf(b));
      const order = fresh.concat(old).slice(0, DATA.picsPerGame);
      while (order.length < DATA.picsPerGame) order.push(pick(st.pool));
      order.sort((a, b) => nPts(a) - nPts(b));   // 한 판 안에서도 점이 적은 그림부터
      mem.dtRecent = recent.filter((k) => !order.includes(k)).concat(order).slice(-8); ctx.saveMem();
      let picNo = 0, pic = null, nextI = 0, mistakes = 0, hints = 0, busy = true, ended = false, dots = [], hit = 40;
      const prog = h("span", { class: "qprog" });
      /* 크레용 상자 (상태 칸): 크레용 그림 + n/12 */
      const crNow = () => Math.max(0, Math.min(CR_MAX, mem.crayons | 0));
      const crTxt = h("span", { class: "dt-crn" }), crIcon = h("i", { class: "cr-i", "aria-hidden": "true", svg: CR_ICON });
      const crChip = h("span", { class: "dt-cr" }, crIcon, crTxt);
      const paintCR = () => { crTxt.textContent = crNow() + "/" + CR_MAX; crChip.setAttribute("aria-label", T("g.dot.cr.aria", { n: crNow(), max: CR_MAX })); };
      paintCR(); ctx.status(h("span", { class: "dt-stat" }, prog, crChip));
      let crGot = 0, completed = false, doneCard = null;
      const nudge = U.nudge(ctx, () => (!busy && dots[nextI] ? dots[nextI] : null),
        { side: () => { const sp = pic && labelSpots(pic.pts)[nextI]; return sp && sp[1] > pic.pts[nextI][1] + 2 ? "up" : "down"; } });   // 숫자가 점 아래에 있으면 손은 위에서 와요
      const lab = (i) => (st.ganada ? GANADA[i] : String(i + 1));

      function svgFor() {
        const p = pic.pts, done = p.slice(0, nextI);
        let b = "";
        if (nextI >= p.length) b += `<polygon class="dt-fill" points="${p.map((q) => q.join(",")).join(" ")}" fill="${pic.fill}"/>` + (pic.deco ? `<g class="dt-deco">${pic.deco}</g>` : "");
        if (done.length > 1) b += `<polyline class="dt-line" points="${done.map((q) => q.join(",")).join(" ")}${nextI >= p.length ? " " + p[0].join(",") : ""}"/>`;
        const spots = labelSpots(p);
        if (nextI < p.length) p.forEach((q, i) => { const [lx, ly] = spots[i]; b += `<text class="dt-lab${i < nextI ? " got" : ""}" x="${lx}" y="${ly}" text-anchor="middle">${lab(i)}</text>`; });
        return `<svg class="dt-svg" viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
      }
      function paint() {
        const old = pad.querySelector(".dt-svg");
        const tmp = document.createElement("div"); tmp.innerHTML = svgFor();
        if (old) old.replaceWith(tmp.firstChild); else pad.prepend(tmp.firstChild);
        dots.forEach((d, i) => {
          d.classList.toggle("got", i < nextI);
          d.classList.toggle("next", i === nextI && (mode === "always" || i === 0));
        });
      }
      function layout() {
        const W = board.clientWidth - 16, H = board.clientHeight - 16 - (caption.offsetHeight || 30);
        const S = Math.max(150, Math.floor(Math.min(W, H, 620)));
        pad.style.width = pad.style.height = S + "px";
        if (pic) { const md = minDist(pic.pts) * S / 100; hit = Math.round(Math.max(30, Math.min(40, md + 2), Math.min(58, md * 0.9))); dots.forEach((d) => { d.style.width = d.style.height = hit + "px"; }); }   // 가로 폰에서도 누르는 칸 40px (점끼리 거의 안 겹치게, 2026-12-02)
      }
      function nextPic() {
        if (!ctx.alive()) return;
        if (picNo >= DATA.picsPerGame) return end();
        const name = order[picNo];
        pic = Object.assign({ name }, PICS[name]); nextI = 0; busy = false;
        prog.textContent = (picNo + 1) + " / " + DATA.picsPerGame;
        pad.querySelectorAll(".dt-dot").forEach((d) => d.remove());
        dots = pic.pts.map(([x, y], i) => {
          const d = h("span", { class: "dt-dot", role: "button", tabindex: "0", "data-i": String(i), "aria-label": T("g.dot.dot.aria", { l: lab(i) }) });
          d.style.left = x + "%"; d.style.top = y + "%";
          d.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(i); });
          d.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); } });
          pad.appendChild(d);
          return d;
        });
        caption.textContent = T("g.dot.cap.start", { l: lab(0) });
        paint(); layout();
        ctx.say(T(st.ganada ? "g.dot.say.startK" : "g.dot.say.start"));
        nudge.arm();
      }
      function tap(i) {
        if (busy) return;
        if (i < nextI) return;                         // 이미 이은 점: 그냥 둬요
        if (i !== nextI) {
          mistakes++; nudge.wrong();
          const d = dots[i]; d.classList.remove("no"); void d.offsetWidth; d.classList.add("no");
          ctx.later(() => d.classList.remove("no"), 500);
          if (mode === "always") { caption.textContent = T("g.dot.cap.next", { l: lab(nextI) }); dots[nextI].classList.add("next"); }
          else caption.textContent = T("g.dot.cap.miss");
          return;
        }
        nextI++; nudge.ok(); ctx.sound("tap");
        if (nextI >= pic.pts.length) {
          busy = true; nudge.stop(); paint(); ctx.sound("ok");
          const nm = pic.name;
          caption.textContent = T("g.dot.cap.done", { name: nm });
          ctx.say(T("g.dot.say.done", { name: nm }));
          pad.classList.add("shown");
          picNo++;
          ctx.later(() => { pad.classList.remove("shown"); nextPic(); }, DATA.timing.showPicMs / JN.TIME_SCALE);
          return;
        }
        caption.textContent = T("g.dot.cap.next", { l: lab(nextI) });
        paint();
      }
      function addCrayon() {   // 상자에 크레용 하나 (12개가 다 모였으면 그대로)
        const n = crNow();
        if (n >= CR_MAX) return false;
        mem.crayons = n + 1; ctx.saveMem(); crGot++; if (n + 1 >= CR_MAX) completed = true;
        paintCR(); crIcon.innerHTML = crayonSvg(n); crIcon.classList.add("pop");
        ctx.later(() => { crIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function end() {
        if (ended) return;
        ended = true; busy = true; nudge.stop();
        const time = ctx.timer.stop();
        const grew = addCrayon(), n = crNow();
        const crLine = T(completed ? "g.dot.cr.line.full" : grew ? "g.dot.cr.line.got" : "g.dot.cr.line.again", { n, max: CR_MAX });
        const fin = () => ctx.finish({ cleared: mistakes <= DATA.passMistakes, time, mistakes, hints, metrics: { pics: DATA.picsPerGame, mistakes },
          title: T("g.dot.title", { n: DATA.picsPerGame }), line: T("g.dot.line") + " · " + crLine,
          bestKey: st.id, bestValue: time, higherBetter: false });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 크레용 상자 완성 카드: 크레용 12개가 정해진 자리에 꽂힌 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "dtDoneOk" }, T("g.dot.done.ok"));
        doneCard = h("div", { class: "dw-done dt-done", id: "dtDone", role: "group", "aria-label": T("g.dot.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.dot.done.title") }), h("div", { class: "dt-donebox", "aria-hidden": "true", svg: boxSvg() }), h("p", { text: T("g.dot.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.dot.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || !dots[nextI]) return;
        hints++;
        const d = dots[nextI]; d.classList.remove("pulse"); void d.offsetWidth; d.classList.add("pulse");
        caption.textContent = T("g.dot.cap.next", { l: lab(nextI) });
        ctx.later(() => d.classList.remove("pulse"), 2600);
      });
      return {
        start() { ctx.timer.start(); nextPic(); },
        resize: layout,
        destroy() { busy = true; nudge.stop(); },
        test: {
          state: () => ({ picNo, next: nextI, n: pic ? pic.pts.length : 0, name: pic ? pic.name : "", busy, mistakes, hints, hit, ganada: !!st.ganada,
            phase: ended ? "end" : busy ? "wait" : "tap", crayons: crNow(), crGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          order: () => order.slice(),
          deco: () => pad.querySelectorAll(".dt-deco").length,
          minDists: () => Object.keys(PICS).map((k) => [k, Math.round(minDist(PICS[k].pts) * 10) / 10, PICS[k].pts.length]),
        },
      };
    },
  });
})();
