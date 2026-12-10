// 뷰 배치·색 설정. 데이터(data/)에는 넣지 않는 표현 규칙만 둔다.
window.UOP_CONFIG = {
  // 화면 상단 표기. scripts/package_public.py 가 공개본에서 바꾼다.
  edition: "공개본", // @edition
  // 가로 순서 (branch 열). 미국은 연방 3부 + 독립기관(연준·독립규제위원회) + 공공 + 민간 + 주·지방(local)
  branchOrder: ["legislative", "executive", "judicial", "independent", "public", "private", "local"],
  branchLabel: {
    legislative: "입법", executive: "행정", judicial: "사법", independent: "독립",
    public: "공공", private: "민간", local: "주·지방"
  },
  maxPerRow: { executive: 12, local: 8, citizens: 8, default: 4 },
  laneLabel: {
    citizens: "국민·세금·민간",
    N0: "헌법기관(연방)", N1: "부처·직속", N2: "소속 기관", N3: "그 아래",
    L0: "주·지방", L1: "주·지방 집행", L2: "학교구·특별구", L3: "학교"
  },
  node: { w: 112, h: 38, gapX: 10, rowH: 58, laneGap: 26, marginX: 96, marginY: 24 },
  nodeColor: {
    legislative: "#ede9fe", executive: "#ccfbf1", judicial: "#dbeafe", independent: "#e2e8f0",
    local: "#ffe4e6", public: "#fef3c7", private: "#f1f5f9",
    tax: "#fde68a", fund: "#bbf7d0", actor: "#e5e7eb"
  },
  edgeColor: {
    hierarchy: "#cbd5e1", tax: "#d97706", budget: "#7c3aed", money: "#059669",
    check: "#dc2626", supervise: "#94a3b8", step: "#7c3aed"
  },
  basisLabel: {
    constitution: "헌법", law: "법률", decree: "규칙·행정명령", rule: "지침", practice: "관행", estimate: "추정"
  },
  statusLabel: {
    verified: "검증됨", sourced: "미확인 (출처만)", draft: "초안", disputed: "논란", outdated: "지난 구조"
  },
  defaultMode: "sphere",
  textScale: 1.25,
  budgetView: true,
  flowView: true,
  defaultHops: 2,
  sphere: { lonSpan: 330, latTop: 72, latBottom: -72, fisheye: 0.6, homeZoom: 2.6 },
  // 시점 버튼. 각 날짜에 효력이 있던 기관만 그린다. 연도 비교 단계(M7)에서 늘린다.
  timeline: [
    { date: "2026-12-10", label: "2026.12 현재" }
  ],
  // 관계 묶음으로 보는 질문 버튼 (id 묶음은 데이터가 생기는 대로 추가)
  layerPresets: [
    { id: "tax", label: "세금은 어디로", layer: "tax" },
    { id: "checks", label: "누가 누구를 견제", layer: "check" },
    { id: "school", label: "공립학교 운영비는 어디서", layer: "money", ids: [
      "rel_edu_property_tax", "rel_edu_state_aid", "rel_edu_federal", "rel_edu_to_schools" ] },
    { id: "fedtax", label: "연방 세금은 어디로 (FY2025)", layer: "tax", ids: [
      "rel_tax_individual", "rel_tax_payroll", "rel_tax_corporate", "rel_tax_customs",
      "rel_irs_individual", "rel_irs_payroll", "rel_irs_corporate", "rel_treasury_customs" ] },
    { id: "ss", label: "사회보장 신탁기금 돈의 길", layer: "money", ids: [
      "rel_ss_oasi_tax", "rel_ss_di_tax", "rel_ss_oasi_invest", "rel_ss_di_invest", "rel_ss_oasi_payout", "rel_ss_di_payout" ] },
    { id: "fedmoney", label: "연준·국채 돈의 길", layer: "money", ids: [
      "rel_fed_hold_treasuries", "rel_fed_remit", "rel_ss_oasi_invest", "rel_ss_di_invest" ] },
    { id: "ca", label: "대표 주: 캘리포니아 학교 재원", layer: "money", ids: [
      "rel_ca_gf", "rel_ca_ptax", "chk_ca_prop98", "rel_ca_lcff_lausd" ] },
    { id: "tx", label: "대표 주 2: 텍사스 학교 재원", layer: "money", ids: [
      "rel_tx_fsp", "rel_tx_ptax", "rel_tx_reduce" ] },
    { id: "gse", label: "주택 정부지원기업 (패니메이·프레디맥)", layer: "supervise", ids: [
      "apt_fhfa", "sup_fhfa_ge", "sup_fhfa_fhlb", "con_fhfa_ge", "rel_treasury_ge", "eo_housing_fhfa", "apt_farmer_mac" ] },
    { id: "transfer", label: "연방→주·지방으로 가는 돈", layer: "money", subtype: "transfer" }
  ],
  subtypeLabel: {
    impeach: "탄핵", inspect: "감사·조사", consent: "상원 인준", appoint: "임명", veto: "거부권", override: "거부권 무효화",
    audit: "감사", review: "사법심사", transfer: "이전(보조금)", budget: "예산안", appropriate: "세출예산", pay: "납부",
    establish: "설치", route: "경로", dividend: "배당", subsidy: "보조금", guarantee: "최소 보장", remit: "이익금 납부", direct: "운영 지시", invest: "투자", payout: "급여 지급", fund: "기금 적립", declare_war: "전쟁 선포", amend: "헌법 개정", elect: "선거", succeed: "승계·직무불능", tax_power: "과세권", conservator: "관리인(conservatorship)", support: "재정 지원"
  },
  layerLabel: { hierarchy: "소속", tax: "세금", money: "돈", check: "견제", supervise: "감독" }
};
