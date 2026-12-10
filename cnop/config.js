// 뷰 배치·색 설정. 데이터(data/)에는 넣지 않는 표현 규칙만 둔다.
window.CNOP_CONFIG = {
  // 화면 상단 표기. scripts/package_public.py 가 공개본에서 바꾼다.
  edition: "공개본", // @edition
  // 가로 순서 (branch 열). 중국은 당(party) + 국가 3부(입법·행정·사법) + 감찰(independent) + 공공 + 민간 + 지방(local)
  branchOrder: ["party", "legislative", "executive", "judicial", "independent", "public", "private", "local"],
  branchLabel: {
    party: "당", legislative: "입법", executive: "행정", judicial: "사법", independent: "감찰",
    public: "공공", private: "민간", local: "지방"
  },
  maxPerRow: { executive: 12, local: 8, citizens: 8, default: 4 },
  laneLabel: {
    citizens: "국민·세금·민간",
    N0: "당·헌법기관(중앙)", N1: "부처·직속", N2: "소속 기관", N3: "그 아래",
    L0: "지방", L1: "지방 집행", L2: "현·향", L3: "학교"
  },
  node: { w: 112, h: 38, gapX: 10, rowH: 58, laneGap: 26, marginX: 96, marginY: 24 },
  nodeColor: {
    party: "#fecaca", legislative: "#ede9fe", executive: "#ccfbf1", judicial: "#dbeafe", independent: "#e2e8f0",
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
    { id: "fiscal", label: "세금과 예산은 어디로", layer: "tax", ids: [
      "rel_tax_people", "rel_tax_treasury", "rel_tax_general", "rel_tax_central", "rel_tax_local",
      "rel_budget_central_local", "rel_budget_local_central", "rel_budget_central_depts", "rel_budget_local_gov" ] },
    { id: "edu", label: "의무교육 경비는 어디서", layer: "money", ids: [
      "rel_edu_sc_transfer", "rel_edu_province_transfer", "rel_edu_share", "rel_edu_county_schools", "rel_edu_special_fund", "rel_edu_mof_standard" ] },
    { id: "pension", label: "사회보험료는 어디로", layer: "money", ids: [
      "rel_si_pay_pension", "rel_si_pay_medical", "rel_si_pay_injury", "rel_si_pay_unemp", "rel_si_pay_maternity",
      "rel_si_payout_pension", "rel_si_payout_medical", "rel_si_payout_injury", "rel_si_payout_unemp", "rel_si_payout_maternity",
      "rel_si_subsidy_pension", "rel_budget_general_insurance", "rel_si_ncsf_fund" ] },
    { id: "pbocflow", label: "인민은행과 국고·예산", layer: "money", ids: [
      "rel_pboc_profit_remit", "rel_pboc_bond_agent", "rel_budget_pboc_treasury", "rel_pboc_sc_lead", "rel_pboc_sc_approve", "rel_pboc_budget_mof", "rel_pboc_audit" ] },
    { id: "soe", label: "국유기업은 누가 관리하고 이윤은 어디로", layer: "money", ids: [
      "rel_soe_dividend", "rel_soe_budget_proposal", "rel_soe_budget_mof", "rel_budget_soe_general", "rel_soe_sasac_central", "rel_soe_sc_sasac", "rel_soe_sasac_report" ] },
    { id: "parallel", label: "당-국가 평행 구조", layer: "supervise", ids: [
      "rel_pl_cc_prov", "rel_pl_prov_pref", "rel_pl_pref_county", "rel_pl_prov_admin", "rel_pl_pref_admin", "rel_pl_county_admin", "rel_pl_deputy_gov", "rel_pl_group_report", "rel_pg_local_npc", "rel_pg_local_gov", "rel_pg_local_courts", "rel_pg_local_proc", "rel_pg_depts_gov", "rel_pg_depts_orgs", "rel_pg_soe_central", "rel_c_ccdi_supervision", "rel_c_org_staffing", "rel_c_uf_seac", "rel_c_publicity_cmg", "rel_c_cac_office", "rel_c_law_moj", "rel_c_audit_audit", "rel_c_tech_most", "rel_c_edu_moe", "rel_c_finance_work", "rel_c_social_xinfang", "rel_groups_state_council", "rel_groups_npcsc", "rel_groups_spc", "rel_groups_spp" ] },
    { id: "checks", label: "누가 누구를 견제·감독", layer: "check" },
    { id: "appoint", label: "누가 누구를 선출·임명", layer: "appoint" },
    { id: "party", label: "당의 영도 (초안)", layer: "supervise", subtype: "lead" }
  ],
  subtypeLabel: {
    pay: "납세", route: "경로", share: "분세(중앙·지방 배분)", fund: "재원", remit: "상납·조입", operate: "국고 경리",
    standard: "기준 제정", share: "분담", dispatch: "파견", dual: "겸임·이중", autonomy: "자치권",
    lead: "당의 영도", agent: "대리 발행", pair: "평행(같은 급 짝)", recommend: "간부 추천", investor: "출자자 직책", report: "책임·보고", approve: "심의·승인", coordinate: "상호 협조·제약",
    impeach: "탄핵", inspect: "감사·조사", consent: "상원 인준", appoint: "임명", veto: "거부권", override: "거부권 무효화",
    audit: "감사", review: "사법심사", transfer: "이전(보조금)", budget: "예산안", appropriate: "세출예산", pay: "납부",
    establish: "설치", route: "경로", dividend: "배당", subsidy: "보조금", guarantee: "최소 보장", remit: "이익금 납부", direct: "운영 지시", invest: "투자", payout: "급여 지급", fund: "기금 적립", declare_war: "전쟁 선포", amend: "헌법 개정", elect: "선거", succeed: "승계·직무불능", tax_power: "과세권", conservator: "관리인(conservatorship)", support: "재정 지원"
  },
  layerLabel: { hierarchy: "소속", tax: "세금", money: "돈", check: "견제", supervise: "감독" }
};
