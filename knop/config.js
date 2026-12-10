// 뷰 배치·색 설정. 데이터(data/)에는 넣지 않는 표현 규칙만 둔다.
window.KNOP_CONFIG = {
  // 화면 상단 표기. scripts/package_public.py 가 공개본에서 바꾼다.
  edition: "공개본", // @edition
  // 가로 순서 (branch 열)
  branchOrder: ["legislative", "executive", "judicial", "independent", "public", "private", "local"],
  branchLabel: {
    legislative: "입법", executive: "행정", judicial: "사법", independent: "독립",
    public: "공공", private: "민간", local: "지방"
  },
  // 한 줄에 놓을 최대 노드 수 (넘으면 줄바꿈)
  maxPerRow: { executive: 12, local: 8, citizens: 8, default: 4 },
  // 세로 띠 이름
  laneLabel: {
    citizens: "국민·세금·민간",
    N0: "헌법기관", N1: "직속·부처", N2: "소속 기관", N3: "그 아래",
    L0: "지방", L1: "지방 집행", L2: "교육 재정", L3: "학교"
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
    constitution: "헌법", law: "법률", decree: "시행령", rule: "규칙", practice: "관행", estimate: "추정"
  },
  statusLabel: {
    verified: "검증됨", sourced: "미확인 (출처만)", draft: "초안", disputed: "논란", outdated: "지난 구조"
  },
  // 처음 보기 방식: "sphere"(구 궤도를 고른 기관 중심으로 펼친 평면) 또는 "flat"(층·열 평면)
  defaultMode: "sphere",
  // 글자·기관 상자 크기 배율 처음값 (화면의 가+/가- 로 바꾸면 브라우저에 기억)
  textScale: 1.25,
  // 예산 규모 보기 처음값 (data/amounts 의 금액으로 상자 넓이·막대·같은 층 안 배치 순서)
  budgetView: true,
  // 돈·세금 선 위에 가는 쪽으로 흐르는 점을 그릴지 처음값
  flowView: true,
  // 기관을 골랐을 때 관계를 몇 단계까지 강조할지 (1~3)
  defaultHops: 2,
  // 구에 감을 때 쓰는 범위: 평면 가로 전체 → 경도 lonSpan 도, 세로 → 위도 latTop ~ latBottom
  // fisheye: 중심에서 펼칠 때 거리 비율의 지수. 1 = 방위 정거(고르게), 작을수록 가운데를 크게
  sphere: { lonSpan: 330, latTop: 72, latBottom: -72, fisheye: 0.6, homeZoom: 2.6 },
  // 시점 버튼. 각 날짜에 효력이 있던 기관만 그린다 (valid_from <= 날짜 <= valid_to).
  // 마지막 항목이 처음 화면. 날짜는 정부조직법 개편 시행일 (법률 제21065호 부칙 제1조).
  timeline: [
    { date: "2025-09-30", label: "2025.9 개편 전" },
    { date: "2025-10-01", label: "2025.10" },
    { date: "2026-01-02", label: "2026.1" },
    { date: "2026-10-02", label: "2026.10 현재" }
  ],
  // 관계 묶음으로 보는 질문 버튼
  layerPresets: [
    { id: "tax", label: "세금은 어디로", layer: "tax" },
    { id: "checks", label: "누가 누구를 견제", layer: "check" },
    { id: "transfer", label: "지방으로 가는 돈", layer: "money", subtype: "transfer" },
    { id: "finance", label: "한국은행·국채·은행 돈의 길", layer: "money", ids: [
      "rel_bond_issue", "rel_bond_repay", "rel_treasury_bok_custody", "rel_bok_gov_credit", "rel_bok_surplus", "rel_bok_openmarket",
      "rel_banks_reserve", "rel_bok_banks_lend", "rel_households_deposit", "rel_banks_loan", "rel_households_invest", "rel_securities_raise",
      "rel_public_dividend", "rel_capital_kdb", "rel_capital_koreaexim", "rel_kdb_supply", "rel_ibk_supply", "rel_koreaexim_supply",
      "rel_dividend_kdb", "rel_dividend_ibk", "rel_dividend_koreaexim" ] },
    { id: "pension", label: "국민연금 돈의 길", layer: "money", ids: [
      "rel_nps_premium", "rel_nps_payout", "rel_nps_invest_securities", "rel_nps_deposit_banks", "rel_nps_bond_purchase" ] },
    { id: "gpa", label: "공무원연금 돈의 길", layer: "money", ids: [
      "rel_gpa_contribution", "rel_gpa_treasury_burden", "rel_gpa_treasury_deficit", "rel_gpa_to_fund", "rel_gpa_fund_return", "rel_gpa_payout" ] },
    { id: "teachers", label: "사학·군인연금 돈의 길", layer: "money", ids: [
      "rel_teachers_personal", "rel_teachers_corporate", "rel_teachers_state", "rel_teachers_payout", "rel_soldiers_contribution", "rel_soldiers_state" ] },
    { id: "pfmf", label: "공공자금관리기금·한국투자공사", layer: "money", ids: [
      "rel_bond_to_pfmf", "rel_treasury_to_pfmf", "rel_nps_to_pfmf", "rel_treasury_capital_kic", "rel_bok_entrust_kic", "rel_treasury_entrust_kic" ] },
    { id: "insurance", label: "건강·고용·산재보험 돈의 길", layer: "money", ids: [
      "rel_health_premium", "rel_health_state_support", "rel_health_hpf_support", "rel_health_claims", "rel_emp_premium", "rel_emp_benefit", "rel_emp_deposit", "rel_accident_premium", "rel_accident_state", "rel_accident_benefit" ] }
  ],
  subtypeLabel: {
    impeach: "탄핵", inspect: "감사·조사", consent: "동의", appoint: "임명·선출", veto: "거부권",
    audit: "감사", review: "심사", transfer: "이전", budget: "예산", allocate: "배정", pay: "납부", route: "경로",
    surplus: "이익금 납부", deposit: "예치·예금", credit: "여신", bond: "국채", openmarket: "공개시장 조작", reserve: "지급준비금",
    entrust: "위탁", manage: "관리·운용", decide: "심의·의결",
    loan: "대출", examine: "검사·제재", invest: "투자", raise: "자금조달", dividend: "배당", license: "인가", inspect_request: "검사 요구",
    evaluate: "경영평가", approve: "승인·임면", capital: "출자", recommend: "추천"
  },
  layerLabel: { hierarchy: "소속", tax: "세금", money: "돈", check: "견제", supervise: "감독" }
};
