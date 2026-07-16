export const STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;
export const BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;

export type Stem = (typeof STEMS)[number];
export type Branch = (typeof BRANCHES)[number];

// 오행 (Five Elements) per stem/branch
export const STEM_ELEMENT: Record<Stem, string> = {
  갑: "목", 을: "목",
  병: "화", 정: "화",
  무: "토", 기: "토",
  경: "금", 신: "금",
  임: "수", 계: "수",
};

export const BRANCH_ELEMENT: Record<Branch, string> = {
  자: "수", 축: "토", 인: "목", 묘: "목", 진: "토", 사: "화",
  오: "화", 미: "토", 신: "금", 유: "금", 술: "토", 해: "수",
};

// 음양 (Yin/Yang): even index (0-based) = 양, odd = 음
export const STEM_YINYANG: Record<Stem, "양" | "음"> = {
  갑: "양", 을: "음", 병: "양", 정: "음", 무: "양",
  기: "음", 경: "양", 신: "음", 임: "양", 계: "음",
};

export const BRANCH_ANIMAL: Record<Branch, string> = {
  자: "쥐", 축: "소", 인: "호랑이", 묘: "토끼", 진: "용", 사: "뱀",
  오: "말", 미: "양", 신: "원숭이", 유: "닭", 술: "개", 해: "돼지",
};

export interface Pillar {
  stem: Stem;
  branch: Branch;
  stemIndex: number;
  branchIndex: number;
}

export function makePillar(stemIndex: number, branchIndex: number): Pillar {
  const s = ((stemIndex % 10) + 10) % 10;
  const b = ((branchIndex % 12) + 12) % 12;
  return { stem: STEMS[s], branch: BRANCHES[b], stemIndex: s, branchIndex: b };
}

export function pillarLabel(p: Pillar): string {
  return `${p.stem}${p.branch}`;
}
