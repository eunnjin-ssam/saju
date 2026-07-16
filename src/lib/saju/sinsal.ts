import { SajuResult } from "./calculate";
import { Branch, Stem } from "./constants";

export interface SinsalHit {
  name: string;
  type: "길성" | "흉살";
  description: string;
  foundIn: string[]; // 어느 기둥(년/월/일/시)에서 발견되었는지
}

const PILLAR_LABELS: { label: string; branch: (s: SajuResult) => Branch }[] = [
  { label: "년지", branch: (s) => s.year.branch },
  { label: "월지", branch: (s) => s.month.branch },
  { label: "일지", branch: (s) => s.day.branch },
  { label: "시지", branch: (s) => s.hour.branch },
];

// 삼합(三合) 그룹: 생지(첫 글자) 기준으로 역마/도화/화개를 도출한다.
// 인오술 -> 역마 신, 도화 묘, 화개 술 / 신자진 -> 역마 인, 도화 유, 화개 진
// 사유축 -> 역마 해, 도화 오, 화개 축 / 해묘미 -> 역마 사, 도화 자, 화개 미
const TRIAD_GROUP: Record<Branch, { yeokma: Branch; dohwa: Branch; hwagae: Branch }> = {
  인: { yeokma: "신", dohwa: "묘", hwagae: "술" },
  오: { yeokma: "신", dohwa: "묘", hwagae: "술" },
  술: { yeokma: "신", dohwa: "묘", hwagae: "술" },
  신: { yeokma: "인", dohwa: "유", hwagae: "진" },
  자: { yeokma: "인", dohwa: "유", hwagae: "진" },
  진: { yeokma: "인", dohwa: "유", hwagae: "진" },
  사: { yeokma: "해", dohwa: "오", hwagae: "축" },
  유: { yeokma: "해", dohwa: "오", hwagae: "축" },
  축: { yeokma: "해", dohwa: "오", hwagae: "축" },
  해: { yeokma: "사", dohwa: "자", hwagae: "미" },
  묘: { yeokma: "사", dohwa: "자", hwagae: "미" },
  미: { yeokma: "사", dohwa: "자", hwagae: "미" },
};

// 천을귀인(天乙貴人): 甲戊庚牛羊, 乙己鼠猴乡, 丙丁猪鸡位, 壬癸兔蛇藏, 六辛逢马虎
const CHEONEUL_GWIIN: Record<Stem, Branch[]> = {
  갑: ["축", "미"], 무: ["축", "미"], 경: ["축", "미"],
  을: ["자", "신"], 기: ["자", "신"],
  병: ["해", "유"], 정: ["해", "유"],
  임: ["묘", "사"], 계: ["묘", "사"],
  신: ["오", "인"],
};

// 양인살(陽刃殺): 양간(甲丙戊庚壬)에게만 적용
const YANGIN: Partial<Record<Stem, Branch>> = { 갑: "묘", 병: "오", 무: "오", 경: "유", 임: "자" };

// 원진살(怨嗔殺) 고정 쌍
const WONJIN_PAIRS: [Branch, Branch][] = [
  ["자", "미"], ["축", "오"], ["인", "유"], ["묘", "신"], ["진", "해"], ["사", "술"],
];

export function calculateSinsal(saju: SajuResult): SinsalHit[] {
  const hits: SinsalHit[] = [];
  const branches = PILLAR_LABELS.map((p) => ({ label: p.label, branch: p.branch(saju) }));
  const dayStem = saju.day.stem;
  const dayBranch = saju.day.branch;
  const yearBranch = saju.year.branch;

  // 천을귀인 (길성): 일간 기준
  const gwiinTargets = CHEONEUL_GWIIN[dayStem] ?? [];
  const gwiinFound = branches.filter((b) => gwiinTargets.includes(b.branch)).map((b) => b.label);
  if (gwiinFound.length > 0) {
    hits.push({
      name: "천을귀인",
      type: "길성",
      description: "가장 대표적인 길성으로, 어려운 일에 도움을 받거나 위기를 넘기는 힘을 상징합니다.",
      foundIn: gwiinFound,
    });
  }

  // 역마살/도화살/화개살: 일지 기준과 년지 기준 각각 확인 (유파에 따라 기준이 다를 수 있어 둘 다 표기)
  for (const [refLabel, refBranch] of [
    ["일지", dayBranch],
    ["년지", yearBranch],
  ] as [string, Branch][]) {
    const group = TRIAD_GROUP[refBranch];
    if (!group) continue;

    const yeokmaFound = branches.filter((b) => b.branch === group.yeokma).map((b) => b.label);
    if (yeokmaFound.length > 0) {
      hits.push({
        name: "역마살",
        type: "흉살",
        description: "이동·변화가 많은 기운을 상징합니다. 흉살로 분류되지만 여행·이사·해외 활동과 관련해 활동적인 기운으로도 해석됩니다.",
        foundIn: [`${refLabel} 기준 · ${yeokmaFound.join(", ")}`],
      });
    }
    const dohwaFound = branches.filter((b) => b.branch === group.dohwa).map((b) => b.label);
    if (dohwaFound.length > 0) {
      hits.push({
        name: "도화살",
        type: "흉살",
        description: "매력·인기와 관련된 기운을 상징합니다. 흉살로 분류되지만 대인관계에서의 매력이나 예술적 감각으로도 해석됩니다.",
        foundIn: [`${refLabel} 기준 · ${dohwaFound.join(", ")}`],
      });
    }
    const hwagaeFound = branches.filter((b) => b.branch === group.hwagae).map((b) => b.label);
    if (hwagaeFound.length > 0) {
      hits.push({
        name: "화개살",
        type: "흉살",
        description: "예술·종교·학문 등 깊이 파고드는 기운을 상징합니다. 고독한 기운으로도 해석되지만 전문성·창작력과 연결되기도 합니다.",
        foundIn: [`${refLabel} 기준 · ${hwagaeFound.join(", ")}`],
      });
    }
  }

  // 양인살: 일간 기준
  const yanginTarget = YANGIN[dayStem];
  if (yanginTarget) {
    const found = branches.filter((b) => b.branch === yanginTarget).map((b) => b.label);
    if (found.length > 0) {
      hits.push({
        name: "양인살",
        type: "흉살",
        description: "기운이 강하고 날카로운 것을 상징합니다. 흉살로 분류되지만 결단력·추진력이 강한 기운으로도 해석됩니다.",
        foundIn: found,
      });
    }
  }

  // 원진살: 사주 네 지지 중 두 곳이 고정된 쌍을 이루는지 확인
  for (const [a, b] of WONJIN_PAIRS) {
    const aFound = branches.filter((x) => x.branch === a).map((x) => x.label);
    const bFound = branches.filter((x) => x.branch === b).map((x) => x.label);
    if (aFound.length > 0 && bFound.length > 0) {
      hits.push({
        name: "원진살",
        type: "흉살",
        description: "가까운 사이일수록 오히려 부딪히기 쉬운 기운을 상징합니다.",
        foundIn: [...aFound, ...bFound],
      });
    }
  }

  return hits;
}
