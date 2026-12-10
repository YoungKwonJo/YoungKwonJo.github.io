// 대한민국 국가운영 구조 뷰 (의존성 없음, SVG 직접 그리기)
(function () {
  "use strict";
  const C = window.CNOP_CONFIG;
  // 글자 크기 배율 (가-/가+ 버튼, 브라우저에 기억). 기관 상자도 같이 키운다
  const NODE0 = { ...C.node };
  const NARROW = () => window.innerWidth <= 760;
  let TS = +(localStorage.getItem("cnop.ts") || (NARROW() ? 1 : C.textScale || 1.25));
  function applyTextScale() {
    TS = Math.max(0.9, Math.min(1.9, Math.round(TS * 100) / 100));
    document.documentElement.style.setProperty("--ts", TS);
    const f = TS / 1.0;
    Object.assign(C.node, { w: NODE0.w * f, h: NODE0.h * f, gapX: NODE0.gapX * f, rowH: NODE0.rowH * f, laneGap: NODE0.laneGap * f });
  }
  try { applyTextScale(); } catch (e) { /* localStorage 막힘 */ }
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);

  // ---------- 데이터 로드 ----------
  async function load() {
    if (window.CNOP_DATA) return window.CNOP_DATA;
    const get = (n) => fetch(`data/${n}.json`).then((r) => r.json());
    const [nodes, edges, processes, meta] = await Promise.all(["nodes", "edges", "processes", "meta"].map(get));
    return { nodes, edges, processes, meta };
  }

  // ---------- 유틸 ----------
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    Object.assign(e, props || {});
    for (const k of kids) if (k != null) e.append(k);
    return e;
  }
  // outdated(지난 구조)는 원문으로 확인된 과거 사실이라 검증된 것으로 그린다
  const isVerified = (x) => x.status === "verified" || x.status === "outdated";
  function statusBadge(x) {
    if (x.status === "outdated") return h("span", { className: "badge b-old", textContent: `${C.statusLabel.outdated} · ${x.valid_to}까지` });
    return isVerified(x)
      ? h("span", { className: "badge b-verified", textContent: "검증됨" })
      : h("span", { className: "badge b-unverified", textContent: C.statusLabel[x.status] || "미확인" });
  }
  // ---------- 예산 규모 ----------
  // node._budget: 그 기관의 금액. 없으면 replaces 로 이어진 앞선 기관의 금액을 '나뉘기 전 금액'으로 빌려 쓴다
  const bval = (n) => (state.budget && n && n._budget ? n._budget.value : 0);
  let BMAX = 1;
  const bk = (n) => { const v = bval(n); return v ? Math.sqrt(v / BMAX) : 0; }; // 0~1, 넓이가 금액에 비례하도록 제곱근
  function fmtWon(v, unit) {
    // 달러 단위: 백만달러 / 십억달러 → $1.2T · $89.9B · $355M
    const usd = { "백만달러": 1e6, "십억달러": 1e9 }[unit];
    if (usd) {
      const d = v * usd;
      if (d >= 1e12) return `$${(d / 1e12).toFixed(2)}T`;
      if (d >= 1e9) return `$${(d / 1e9).toFixed(d >= 1e11 ? 0 : 1)}B`;
      return `$${Math.round(d / 1e6).toLocaleString()}M`;
    }
    // 위안 단위: 억위안(1e8) / 조위안(1e12) → 1.23조 위안 · 5,000억 위안 (중국어 万亿 = 조)
    const cny = { "억위안": 1e8, "조위안": 1e12 }[unit];
    if (cny) {
      const e = (v * cny) / 1e8; // 억위안으로 환산
      return e >= 10000 ? `${(e / 10000).toFixed(e >= 100000 ? 1 : 2)}조 위안` : `${Math.round(e).toLocaleString()}억 위안`;
    }
    if (unit !== "억원") return `${v.toLocaleString()}${unit}`;
    return v >= 10000 ? `${(v / 10000).toFixed(v >= 100000 ? 1 : 2)}조원` : `${v.toLocaleString()}억원`;
  }
  const basisBadge = (b) => b ? h("span", { className: "badge b-basis", textContent: C.basisLabel[b] || b }) : null;

  // ---------- 배치 ----------
  function layout(nodes) {
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const depth = (n, seen = 0) => (n.parent && byId[n.parent] && seen < 10 ? 1 + depth(byId[n.parent], seen + 1) : 0);
    const laneOf = (n) => {
      if (n.kind === "tax" || n.kind === "actor") return "citizens";
      const d = Math.min(depth(n), 3);
      return (n.branch === "local" ? "L" : "N") + d;
    };
    const laneOrder = ["citizens", "N0", "N1", "N2", "N3", "L0", "L1", "L2", "L3"];
    const N = C.node;
    const cellW = N.w + N.gapX;
    const groups = {}; // lane -> branch -> [nodes]
    nodes.forEach((n, i) => {
      n._i = i;
      const lane = laneOf(n);
      const br = lane === "citizens" ? "_" : n.branch;
      ((groups[lane] = groups[lane] || {})[br] = groups[lane][br] || []).push(n);
    });
    const per = (br, lane) => lane === "citizens" ? C.maxPerRow.citizens : (C.maxPerRow[br] || C.maxPerRow.default);

    // 국가(N) 띠의 열 너비: 각 branch 가 어느 띠에서든 차지하는 최대 칸 수
    const colW = {};
    for (const lane of laneOrder.filter((l) => l[0] === "N"))
      for (const br in groups[lane] || {}) colW[br] = Math.max(colW[br] || 0, Math.min(groups[lane][br].length, per(br, lane)));
    const colX = {};
    let x = N.marginX;
    for (const br of C.branchOrder) if (colW[br]) { colX[br] = x; x += colW[br] * cellW + 30; }
    const totalW = Math.max(x, N.marginX + 8 * cellW);

    const pos = {};
    const lanes = [];
    let y = N.marginY;
    for (const lane of laneOrder) {
      const g = groups[lane];
      if (!g) continue;
      let rows = 1;
      for (const br in g) {
        const list = g[br];
        // 부모 x 순서대로 정렬해서 자식이 부모 근처에 오게
        list.sort((a, b) => ((pos[a.parent] || {}).x ?? 1e9) - ((pos[b.parent] || {}).x ?? 1e9) || a._i - b._i);
        const p = per(br, lane);
        // 예산 보기: 금액 큰 순으로 줄을 채우고, 한 줄 안에서는 큰 것을 가운데에 (가운데 → 양옆)
        if (state.budget && list.some((n) => bval(n))) {
          const sorted = [...list].sort((a, b) => bval(b) - bval(a) || a._i - b._i);
          list.length = 0;
          for (let r = 0; r < sorted.length; r += p) {
            const row = sorted.slice(r, r + p), out = new Array(row.length);
            const mid = Math.floor((row.length - 1) / 2);
            row.forEach((n, i) => { out[mid + (i % 2 ? (i + 1) / 2 : -i / 2)] = n; });
            list.push(...out);
          }
        }
        const width = Math.min(list.length, p) * cellW;
        const x0 = lane[0] === "N" ? colX[br] : N.marginX + (totalW - N.marginX - width) / 2;
        list.forEach((n, i) => {
          pos[n.id] = { x: x0 + (i % p) * cellW + N.w / 2, y: y + Math.floor(i / p) * N.rowH + N.h / 2 };
        });
        rows = Math.max(rows, Math.ceil(list.length / p));
      }
      lanes.push({ id: lane, y, h: rows * N.rowH });
      y += rows * N.rowH + N.laneGap;
    }
    return { pos, lanes, width: totalW, height: y, colX, colW };
  }

  // ---------- 시점 ----------
  // ALL: 받은 데이터 전체. D: 고른 시점에 효력이 있던 것만 남긴 데이터.
  // 아직 생기기 전이거나 이미 없어진 기관을 가리키는 관계는 replaces 로 이어진 기관에 옮겨 그린다 (_moved 표시).
  let ALL, allById, succ;
  const active = (x, t) => (!x.valid_from || x.valid_from <= t) && (!x.valid_to || x.valid_to >= t);
  function resolve(id, t, seen = new Set()) {
    const n = allById[id];
    if (!n || seen.has(id)) return null;
    if (active(n, t)) return id;
    seen.add(id);
    const fwd = n.valid_from && n.valid_from > t; // 아직 생기기 전 → 앞선 기관
    for (const r of (fwd ? n.replaces : succ[id]) || []) { const x = resolve(r, t, seen); if (x) return x; }
    return null;
  }
  function dataAt(t) {
    const borrowed = (n) => {
      for (const r of n.replaces || []) { const o = allById[r]; if (o && o.budget) return { ...o.budget, borrowed: o.name }; }
      return null;
    };
    const nodes = ALL.nodes.filter((n) => active(n, t)).map((n) => ({ ...n, parent: n.parent ? resolve(n.parent, t) || undefined : undefined, _budget: n.budget || borrowed(n) }));
    const ids = new Set(nodes.map((n) => n.id));
    const edges = [];
    for (const e of ALL.edges) {
      if (e.layer === "hierarchy" || !active(e, t)) continue;
      const from = resolve(e.from, t), to = resolve(e.to, t);
      if (!from || !to || from === to || !ids.has(from) || !ids.has(to)) continue;
      edges.push(from === e.from && to === e.to ? e : { ...e, from, to, _moved: { from: e.from, to: e.to } });
    }
    for (const n of nodes) if (n.parent && ids.has(n.parent))
      edges.push({ id: `h_${n.id}`, from: n.parent, to: n.id, layer: "hierarchy", status: n.status, basis: n.basis });
    const processes = ALL.processes.filter((p) => active(p, t)).map((p) => ({
      ...p, steps: p.steps.map((s) => {
        const actor = s.actor && resolve(s.actor, t), target = s.target && resolve(s.target, t);
        return actor === s.actor && target === s.target ? s : { ...s, actor, target, _moved: true };
      })
    }));
    return { nodes, edges, processes, meta: ALL.meta };
  }
  // 바뀐 기관 목록: 날짜 → [{ from: [옛 기관], to: 새 기관 }]
  function changeLog() {
    const log = {};
    const add = (d, x) => (log[d] = log[d] || []).push(x);
    for (const n of ALL.nodes) {
      if (n.replaces) add(n.valid_from, { from: n.replaces.map((r) => allById[r]), to: n });
      else if (n.valid_from) add(n.valid_from, { from: [], to: n });
    }
    for (const n of ALL.nodes) if (n.valid_to && !succ[n.id]) add(nextDay(n.valid_to), { from: [n], to: null });
    return Object.entries(log).sort(([a], [b]) => a.localeCompare(b));
  }
  function nextDay(d) {
    const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + 1);
    return x.toISOString().slice(0, 10);
  }
  const tl = () => C.timeline || [];
  const tLabel = (t) => (tl().find((x) => x.date === t) || { label: t }).label;

  // ---------- 상태 ----------
  let D, L, byId, edgeById, svg, gRoot, view;
  const state = { node: null, proc: null, step: null, lp: null, showHier: true, t: null, mode: C.defaultMode || "sphere", hops: C.defaultHops || 2, budget: C.budgetView !== false, flow: C.flowView !== false };
  const lpMatch = (lp, e) => lp.ids ? lp.ids.includes(e.id) : e.layer === lp.layer && (!lp.subtype || e.subtype === lp.subtype);
  // 돈·세금 선 위에 "가는 쪽"으로 흐르는 점을 얹는다 (선의 시작 → 끝 방향). 움직임 줄이기 설정이면 CSS가 멈춘다
  const isFlow = (e) => state.flow && (e.layer === "money" || e.layer === "tax");
  function flowDots(parent, d, color, opacity, width) {
    const f = el("path", { d, class: "flow", stroke: color, "stroke-width": Math.max(3.2, width * 1.5) }, parent);
    if (opacity != null) f.setAttribute("opacity", opacity);
    return f;
  }

  function edgeColor(e) {
    if (e.layer === "money") return e.subtype === "budget" ? C.edgeColor.budget : C.edgeColor.money;
    return C.edgeColor[e.layer] || "#64748b";
  }

  // ---------- 그리기 ----------
  function draw() {
    if (state.mode === "sphere") return drawSphere();
    svg.textContent = "";
    const defs = el("defs", {}, svg);
    for (const [k, c] of Object.entries(C.edgeColor)) {
      const m = el("marker", { id: `arr-${k}`, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: c }, m);
    }
    gRoot = el("g", {}, svg);
    const gLanes = el("g", {}, gRoot);
    const gEdges = el("g", {}, gRoot);
    const gNodes = el("g", {}, gRoot);
    const gNums = el("g", {}, gRoot);

    // 띠 배경
    L.lanes.forEach((ln, i) => {
      el("rect", { x: 0, y: ln.y - 8, width: L.width, height: ln.h + 4, fill: i % 2 ? "#fcfcfd" : "#f8fafc" }, gLanes);
      const t = el("text", { x: 10, y: ln.y + 20, class: "lane-label" }, gLanes);
      t.textContent = C.laneLabel[ln.id] || ln.id;
    });
    for (const br in L.colX) {
      const t = el("text", { x: L.colX[br], y: 14, class: "lane-label" }, gLanes);
      t.textContent = C.branchLabel[br] || br;
    }

    const hl = highlightSet();

    // 선
    const pairCount = {};
    const drawEdge = (e, color, markerKey, opts = {}) => {
      const pk = e.from + "|" + e.to;
      const nth = (pairCount[pk] = (pairCount[pk] || 0) + 1) - 1;
      const a = L.pos[e.from], b = L.pos[e.to];
      if (!a || !b) return;
      const hier = e.layer === "hierarchy";
      const dy = b.y - a.y, dx = b.x - a.x;
      const sy = Math.sign(dy) || 1;
      const y1 = a.y + (Math.abs(dy) > 4 ? sy * C.node.h / 2 : 0), y2 = b.y - (Math.abs(dy) > 4 ? sy * C.node.h / 2 : 0);
      const x1 = a.x + (Math.abs(dy) > 4 ? 0 : Math.sign(dx) * C.node.w / 2), x2 = b.x - (Math.abs(dy) > 4 ? 0 : Math.sign(dx) * C.node.w / 2);
      const bend = hier ? 0 : 0.18 + nth * 0.14;
      const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
      const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
      const on = hl ? hl.edges.has(opts.key || e.id) : true;
      const p = el("path", {
        d, class: "edge" + (on ? "" : " dim"), stroke: color,
        "stroke-width": hier ? 1 : (hl && on ? 3 : 2),
        "stroke-dasharray": e.layer === "check" || e.layer === "supervise" || opts.virtual ? "5 4" : (e.status !== "verified" && !hier ? "2 3" : ""),
      }, gEdges);
      if (!hier && e.layer !== "check") p.setAttribute("marker-end", `url(#arr-${markerKey})`);
      if (!hl && e.layer === "check") p.setAttribute("opacity", "0.25"); // 전체 보기에서는 견제선을 옅게
      if (on && isFlow(e)) flowDots(gEdges, d, color, hl ? 1 : 0.75, hl ? 3 : 2);
      if (!hier) {
        const hit = el("path", { d, class: "edge-hit" }, gEdges);
        const title = el("title", {}, hit);
        title.textContent = e.label || "";
        hit.addEventListener("click", (ev) => { ev.stopPropagation(); showEdge(e); });
      }
      if (opts.num != null) {
        const g = el("g", { class: "stepnum" }, gNums);
        el("circle", { cx: mx * 0.5 + (x1 + x2) / 4, cy: my * 0.5 + (y1 + y2) / 4, r: 9 }, g);
        const t = el("text", { x: mx * 0.5 + (x1 + x2) / 4, y: my * 0.5 + (y1 + y2) / 4 + 3.5, "text-anchor": "middle" }, g);
        t.textContent = opts.num;
      }
    };

    const procRels = new Set(state.proc ? state.proc.steps.map((s) => s.relation).filter(Boolean) : []);
    for (const e of D.edges) {
      if (e.layer === "hierarchy" && !state.showHier) continue;
      if (procRels.has(e.id)) continue; // 절차 단계로 따로 그린다
      const key = e.layer === "money" && e.subtype === "budget" ? "budget" : e.layer;
      drawEdge(e, edgeColor(e), C.edgeColor[key] ? key : "money");
    }
    // 절차 단계: 관계가 데이터에 없으면 가상의 선으로
    if (state.proc) {
      state.proc.steps.forEach((s, i) => {
        if (!s.actor || !s.target || s.actor === s.target) return;
        const rel = s.relation && edgeById[s.relation];
        const show = state.step == null || state.step === i;
        if (!show) return;
        if (rel) drawEdge(rel, edgeColor(rel), "step", { num: i + 1, key: rel.id });
        else drawEdge({ id: `step${i}`, from: s.actor, to: s.target, layer: "money", label: s.name, status: "verified" },
          C.edgeColor.step, "step", { num: i + 1, key: `step${i}`, virtual: true });
      });
    }

    // 노드
    for (const n of D.nodes) {
      const p = L.pos[n.id];
      if (!p) continue;
      const on = hl ? hl.nodes.has(n.id) : true;
      const chg = n.valid_from === state.t && n.valid_from > tl()[0].date;
      const g = el("g", { class: "node" + (on ? "" : " dim") + (state.node === n.id ? " sel" : "") + (chg ? " chg" : ""), transform: `translate(${p.x - C.node.w / 2},${p.y - C.node.h / 2})`, tabindex: 0, role: "button", "aria-label": n.name }, gNodes);
      const fill = C.nodeColor[n.kind] && n.kind !== "org" && n.kind !== "group" ? C.nodeColor[n.kind] : C.nodeColor[n.branch] || "#fff";
      el("rect", { width: C.node.w, height: C.node.h, rx: n.kind === "group" ? 12 : 5, fill, "stroke-dasharray": n.kind === "group" ? "4 2" : "" }, g);
      if (bval(n)) budgetMark(g, n, C.node.w, C.node.h, 0);
      const [l1, l2] = splitName(n.name);
      const t = el("text", { x: C.node.w / 2, y: (l2 ? 15 : 23) * TS, "text-anchor": "middle" }, g);
      t.textContent = l1;
      if (l2) { const t2 = el("text", { x: C.node.w / 2, y: 29 * TS, "text-anchor": "middle", fill: "#475569" }, g); t2.textContent = l2; t2.style.fontSize = (10 * TS) + "px"; }
      if (chg) { const c = el("text", { x: 3, y: 9, class: "chg-t" }, g); c.textContent = n.replaces ? "바뀜" : "신설"; }
      if (!isVerified(n)) {
        el("circle", { cx: C.node.w - 2, cy: 2, r: 7, class: "unv" }, g);
        const q = el("text", { x: C.node.w - 2, y: 5.5, "text-anchor": "middle", class: "unv-t" }, g); q.textContent = "?";
      }
      const tt = el("title", {}, g); tt.textContent = n.name + (isVerified(n) ? "" : " (미확인)");
      const pick = (ev) => { ev.stopPropagation(); selectNode(n.id); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") pick(ev); });
    }
    applyView();
  }

  // 상자 안 아래쪽 막대(길이 = 금액, 최대 기관 기준 제곱근) + 짙은 테두리. 1조원 이상이면 금액 글자를 상자 위에
  function budgetMark(g, n, w, hh, fs) {
    const k = bk(n), b = n._budget;
    el("rect", { x: 2, y: hh - 4, width: Math.max(2, (w - 4) * k), height: 3, rx: 1.5, class: "bbar" + (b.borrowed ? " bbar-borrowed" : "") }, g);
    g.querySelector("rect").setAttribute("stroke-width", (1 + 2.2 * k).toFixed(2));
    if (fs && b.value >= 10000) {
      const t = el("text", { x: w / 2, y: -3, "text-anchor": "middle", class: "bval" }, g);
      t.textContent = fmtWon(b.value, b.unit) + (b.borrowed ? "*" : "");
      t.style.fontSize = (fs * 0.82).toFixed(1) + "px";
    }
  }
  function budgetBox(n) {
    const b = n._budget;
    if (!b) return null;
    const box = h("div", { className: "budget" });
    box.append(h("h3", { textContent: `${b.year} 예산 (${b.kind}, ${b.stage || ""})` }),
      h("p", {}, h("strong", { textContent: fmtWon(b.value, b.unit) }),
        b.status !== "verified" ? h("span", { className: "badge b-unverified", textContent: "B등급 1개, 원자료 대조 전" }) : null));
    if (b.borrowed) box.append(h("p", { className: "sub", textContent: `* ${b.borrowed} 소관으로 확정된 금액입니다. 나뉜 뒤 이 기관 몫은 아직 확인하지 못했습니다.` }));
    else if (b.note) box.append(h("p", { className: "sub", textContent: b.note }));
    box.append(srcList(b.sources));
    return box;
  }
  function budgetTop() {
    const list = D.nodes.filter((n) => n._budget && !n._budget.borrowed).sort((a, b) => b._budget.value - a._budget.value);
    if (!list.length) return null;
    const total = list.reduce((s, n) => s + n._budget.value, 0);
    const ul = h("ul", { className: "btop" });
    list.slice(0, 10).forEach((n) => {
      const a = h("a", { className: "link", textContent: n.name }); a.onclick = () => selectNode(n.id);
      const bar = h("span", { className: "bbar-h" }); bar.style.width = `${Math.round(100 * n._budget.value / list[0]._budget.value)}%`;
      ul.append(h("li", {}, h("div", {}, a, ` ${fmtWon(n._budget.value, n._budget.unit)}`), bar));
    });
    const b0 = list[0]._budget;
    return h("div", {}, h("h3", { textContent: `${b0.year} 예산 큰 곳 (${b0.kind})` }), ul,
      h("p", { className: "sub", textContent: `표시된 ${list.length}곳 합계 ${fmtWon(total, b0.unit)}. 상자 넓이와 아래 막대가 금액에 비례합니다. 출처는 패널의 금액 항목에서 확인하세요.` }));
  }

  function splitName(name) {
    const i = name.indexOf(" (");
    if (i > 0) return [name.slice(0, i), name.slice(i + 1)];
    if (name.length > 10) { const k = Math.ceil(name.length / 2); return [name.slice(0, k), name.slice(k)]; }
    return [name];
  }

  // 무엇을 강조할지
  function highlightSet() {
    if (state.proc) {
      const nodes = new Set(), edges = new Set();
      state.proc.steps.forEach((s, i) => {
        if (state.step != null && state.step !== i) return;
        [s.actor, s.target].forEach((x) => x && nodes.add(x));
        if (s.relation && edgeById[s.relation]) edges.add(s.relation); else edges.add(`step${i}`);
      });
      return { nodes, edges };
    }
    if (state.lp) {
      const nodes = new Set(), edges = new Set();
      for (const e of D.edges) if (lpMatch(state.lp, e)) { edges.add(e.id); nodes.add(e.from); nodes.add(e.to); }
      return { nodes, edges };
    }
    if (state.node) {
      // 여러 단계: 관계선을 따라 state.hops 단계까지. 소속선은 1단계만 따라간다 (대통령을 거쳐 전 부처로 번지지 않게)
      const depth = new Map([[state.node, 0]]), edges = new Set();
      let front = [state.node];
      for (let d = 1; d <= state.hops && front.length; d++) {
        const next = [];
        for (const e of D.edges) {
          if (e.layer === "hierarchy" && (d > 1 || !state.showHier)) continue;
          for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) {
            if (!front.includes(a)) continue;
            const db = depth.get(b);
            if (db == null) { depth.set(b, d); next.push(b); edges.add(e.id); }
            else if (db >= d - 1) edges.add(e.id);
          }
        }
        front = next;
      }
      return { nodes: new Set(depth.keys()), edges, depth };
    }
    return null;
  }

  // ---------- 구 궤도 + 중심 펼침 보기 ----------
  // 1) 자리: 평면 배치(L.pos)를 구에 감는다. 가로(입법·행정·사법·…·지방 열) = 경도, 세로(국민·세금 → 학교 층) = 위도.
  // 2) 그리기: 고른 기관(중심)에서 구를 평면으로 펼친다 (방위 정거 투영). 중심에서 각거리 c 인 점은
  //    화면 중심에서 (c/180°)^fisheye 거리, 같은 방향에 놓인다 (fisheye<1 이면 가운데가 넓게 펴진다). 뒤쪽 반구도 숨지 않고 가장자리로 펼쳐진다.
  //    중심의 정반대(대척점) 한 점은 바깥 원 전체가 된다. 확대해도 바깥 원은 화면에 남고 가운데만 커진다 (radial).
  //    대척점 근처를 지나는 선은 바깥 원에서 끊기지 않고 원을 따라 반대쪽으로 이어 그린다 (polyPath·rimArc).
  //    중심이 바뀌면 구가 돌듯 중심이 부드럽게 옮겨 간다.
  const SP = { lon0: 0, lat0: 20, zoom: 1, anim: null };
  const D2R = Math.PI / 180;
  const SC = () => C.sphere || { lonSpan: 330, latTop: 72, latBottom: -72 };
  function lonLat(id) {
    const p = L.pos[id];
    if (!p) return null;
    const c = SC();
    return [(p.x / L.width - 0.5) * c.lonSpan, c.latTop - (p.y / L.height) * (c.latTop - c.latBottom)];
  }
  const vec = ([lon, lat]) => [Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R)];
  function rot(v) { // 세계 좌표 → 중심 기준 좌표 (z = 중심 방향)
    const a = SP.lon0 * D2R, b = SP.lat0 * D2R;
    const x1 = v[0] * Math.cos(a) - v[2] * Math.sin(a), z1 = v[0] * Math.sin(a) + v[2] * Math.cos(a);
    return [x1, v[1] * Math.cos(b) - z1 * Math.sin(b), v[1] * Math.sin(b) + z1 * Math.cos(b)];
  }
  function sphereGeom() {
    const r = svg.getBoundingClientRect();
    // 반대편 끝(대척점, 각거리 180°)이 닿는 바깥 원. 확대해도 이 원은 화면 안에 남는다
    // 넓은 화면에선 가로로 조금 늘린 타원 (최대 1.45배)
    const Rd = Math.min(r.width, r.height) * 0.48;
    return { cx: r.width / 2, cy: r.height / 2, Rd, R: Rd, sx: Math.max(1, Math.min(1.45, (r.width * 0.48) / Rd)) };
  }
  // 확대 = 바깥 원은 그대로 두고 가운데만 크게 (로그 렌즈). 가운데 배율이 zoom 이 되는 k 를 찾는다
  const kCache = {};
  function lensK(z) {
    if (z <= 1.0001) return 0;
    const key = z.toFixed(3);
    if (kCache[key] != null) return kCache[key];
    let lo = 1e-4, hi = 1e5;
    for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (m / Math.log(1 + m) < z) lo = m; else hi = m; }
    return (kCache[key] = lo);
  }
  // 각거리 비율 u(0=중심, 1=대척점) → 화면 반지름 비율 t. t(1) = 1 이라 대척점은 늘 바깥 원
  function radial(u, z = SP.zoom) {
    const b = Math.pow(u, SC().fisheye || 1), k = lensK(z);
    return k ? Math.log(1 + k * b) / Math.log(1 + k) : b;
  }
  // 펼침 투영: 세계 벡터 → [화면 x, 화면 y, 중심에서의 비율 0(중심)~1(반대편)]
  function proj(v, G) {
    const q = rot(v);
    const c = Math.acos(Math.max(-1, Math.min(1, q[2])));
    const r = Math.hypot(q[0], q[1]);
    const t = radial(c / Math.PI); // fisheye<1·확대 이면 가운데를 넓게, 가장자리를 좁게
    const ux = r > 1e-9 ? q[0] / r : 0, uy = r > 1e-9 ? q[1] / r : 0;
    return [G.cx + ux * t * G.R * G.sx, G.cy - uy * t * G.R, t];
  }
  function slerp(a, b, t) {
    const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const w = Math.acos(d);
    if (w < 1e-4) return a;
    const s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    return [a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2];
  }
  // 점들을 이어 path 로. 반대편 끝을 건너뛰는 큰 점프는 끊는다.
  // rims 배열을 주면, 대척점(바깥 원) 가까이에서 끊긴 곳마다 [바깥 원 위 들어간 점, 나온 점]을 모은다.
  // 바깥 원 전체가 중심의 정반대 한 점이므로, 원 위의 두 점은 사실 같은 곳이다.
  function polyPath(pts, G, rims) {
    let d = "", prev = null;
    for (const p of pts) {
      const jump = prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > G.R * 0.35;
      if (jump && rims && prev[2] > 0.7 && p[2] > 0.7) {
        const onRim = (q) => { const dx = (q[0] - G.cx) / G.sx, dy = q[1] - G.cy, l = Math.hypot(dx, dy) || 1; return [G.cx + dx / l * G.R * G.sx, G.cy + dy / l * G.R]; };
        const a = onRim(prev), b = onRim(p);
        d += "L" + a[0].toFixed(1) + "," + a[1].toFixed(1) + "M" + b[0].toFixed(1) + "," + b[1].toFixed(1) + "L" + p[0].toFixed(1) + "," + p[1].toFixed(1);
        rims.push([a, b]);
      } else d += (prev && !jump ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1);
      prev = p;
    }
    return d;
  }
  // 바깥 원을 따라 a → b (짧은 쪽)
  function rimArc(a, b, G) {
    const a1 = Math.atan2(a[1] - G.cy, (a[0] - G.cx) / G.sx), a2 = Math.atan2(b[1] - G.cy, (b[0] - G.cx) / G.sx);
    const dl = ((a2 - a1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    return `M${a[0].toFixed(1)},${a[1].toFixed(1)}A${(G.R * G.sx).toFixed(1)},${G.R.toFixed(1)} 0 0 ${dl > 0 ? 1 : 0} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
  }
  function arcPath(va, vb, G, bend, oa, ob) {
    const n = 24, pts = [];
    for (let i = 0; i <= n; i++) {
      const q = proj(slerp(va, vb, i / n), G), t = i / n;
      // 겹침을 풀려고 옮긴 상자 위치를 따라가도록 양 끝 이동량을 섞어 더한다
      if (oa || ob) { q[0] += (1 - t) * (oa ? oa[0] : 0) + t * (ob ? ob[0] : 0); q[1] += (1 - t) * (oa ? oa[1] : 0) + t * (ob ? ob[1] : 0); }
      pts.push(q);
    }
    // 겹친 선을 나누려고 가운데를 옆으로 살짝 민다
    if (bend) {
      const a = pts[0], b = pts[n], dx = b[0] - a[0], dy = b[1] - a[1], L2 = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < n; i++) { const s = Math.sin(Math.PI * i / n) * bend * L2; pts[i] = [pts[i][0] - dy / L2 * s, pts[i][1] + dx / L2 * s, pts[i][2]]; }
    }
    // 민 선이 바깥 고리(대척점) 밖으로 나가지 않게 고리 안으로 당긴다
    for (const q of pts) {
      const ex = (q[0] - G.cx) / (G.R * G.sx), ey = (q[1] - G.cy) / G.R, r = Math.hypot(ex, ey);
      if (r > 1) { q[0] = G.cx + ex / r * G.R * G.sx; q[1] = G.cy + ey / r * G.R; }
    }
    // 대척점 바로 위의 점은 방향이 없어 화면 가운데로 떨어지므로 뺀다 (바깥 원 위에 있는 셈)
    const rims = [];
    return { d: polyPath(pts.filter((q) => q[2] < 0.995), G, rims), mid: pts[n / 2], rims };
  }

  // 단계별 진하기: 0 = 고른 기관, 1·2·3단계
  const HOP_OPACITY = [1, 1, 0.7, 0.45];
  const HOP_WIDTH = [3, 3, 2, 1.4];

  function drawSphere() {
    svg.textContent = "";
    const G = sphereGeom();
    const defs = el("defs", {}, svg);
    for (const [k, c] of Object.entries(C.edgeColor)) {
      const m = el("marker", { id: `arr-${k}`, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: c }, m);
    }
    const grad = el("radialGradient", { id: "globe", cx: "50%", cy: "50%", r: "50%" }, defs);
    el("stop", { offset: "0%", "stop-color": "#ffffff" }, grad);
    el("stop", { offset: "100%", "stop-color": "#eef2f7" }, grad);
    gRoot = el("g", {}, svg);
    el("ellipse", { cx: G.cx, cy: G.cy, rx: G.R * G.sx, ry: G.R, fill: "url(#globe)", stroke: "#cbd5e1" }, gRoot);
    // 바깥 고리 = 중심의 정반대(대척점) 한 점이 원 전체로 펼쳐진 곳. 이 고리를 지나는 선은 반대쪽 고리에서 이어진다
    el("ellipse", { cx: G.cx, cy: G.cy, rx: G.R * G.sx, ry: G.R, class: "antipode" }, gRoot);
    el("text", { x: 8, y: G.cy * 2 - 10, class: "antipode-t" }, gRoot).textContent = (NARROW() ? "바깥 고리 = 가운데의 정반대(대척점)" : "바깥 고리 = 가운데의 정반대(대척점). 고리를 지나는 선은 고리를 따라 반대쪽으로 이어집니다");
    // 중심에서 90°(구의 앞·뒤 경계)를 옅은 원으로
    el("ellipse", { cx: G.cx, cy: G.cy, rx: G.R * G.sx * radial(0.5), ry: G.R * radial(0.5), fill: "none", class: "grid grid-br" }, gRoot);

    // 위도선 = 층(띠), 경도선 = 열 경계
    const gGrid = el("g", {}, gRoot);
    const c = SC();
    for (const ln of L.lanes) {
      const lat = c.latTop - (ln.y / L.height) * (c.latTop - c.latBottom);
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 4) pts.push(proj(vec([lon, lat]), G));
      el("path", { d: polyPath(pts, G), class: "grid" }, gGrid);
      // 띠 이름: 그 위도에서 중심에 가장 가까운 점 왼쪽
      const best = pts.filter((p) => p[2] < 0.6).sort((a, b) => a[0] - b[0])[0];
      if (best) el("text", { x: best[0] + 4, y: best[1] - 3, class: "lane-label" }, gGrid).textContent = C.laneLabel[ln.id] || ln.id;
    }
    for (const br in L.colX) {
      const lon = ((L.colX[br] - 8) / L.width - 0.5) * c.lonSpan;
      const pts = [];
      for (let lat = c.latBottom; lat <= c.latTop; lat += 3) pts.push(proj(vec([lon, lat]), G));
      el("path", { d: polyPath(pts, G), class: "grid grid-br" }, gGrid);
      const lonC = ((L.colX[br] + L.colW[br] * (C.node.w + C.node.gapX) / 2) / L.width - 0.5) * c.lonSpan;
      const p = proj(vec([lonC, c.latTop + 5]), G);
      if (p[2] < 0.7) el("text", { x: p[0], y: p[1], "text-anchor": "middle", class: "br-label" }, gGrid).textContent = C.branchLabel[br] || br;
    }

    const hl = highlightSet();
    const hop = (id) => (hl && hl.depth ? hl.depth.get(id) : 1);
    const gRims = el("g", {}, gRoot), gEdges = el("g", {}, gRoot), gNodes = el("g", {}, gRoot), gNums = el("g", {}, gRoot);
    const V = {};
    for (const n of D.nodes) { const ll = lonLat(n.id); if (ll) V[n.id] = vec(ll); }

    // 기관 상자 크기·위치를 먼저 정하고, 이름이 보이는 상자끼리 겹치면 살짝 밀어낸다
    const scr = Math.max(0.55, Math.min(1, G.Rd / 340));
    const list = D.nodes.map((n) => ({ n, p: V[n.id] && proj(V[n.id], G) })).filter((x) => x.p).sort((a, b) => b.p[2] - a.p[2]);
    for (const it of list) {
      const { n, p } = it;
      it.on = hl ? hl.nodes.has(n.id) : true;
      it.dh = hl && hl.depth && it.on ? hl.depth.get(n.id) : null;
      let k = (1.05 - 0.6 * p[2]) * scr * Math.min(1.25, Math.max(0.8, Math.sqrt(SP.zoom)));
      if (it.dh != null) k = Math.max(k, (it.dh === 0 ? 1.15 : it.dh === 1 ? 0.95 : 0.8) * scr);
      // 예산 규모: 금액의 제곱근에 비례 (0.8배 ~ 1.7배). 금액이 없는 항목은 0.85배
      if (state.budget) k *= bval(n) ? 0.8 + 0.9 * bk(n) : 0.85;
      // 글자: 가장자리에서도 최소 크기는 지킨다. 상자는 글자에 맞춰 넓힌다
      it.showLabel = (hl ? it.on : true) && p[2] < 0.93;
      it.name = n.name.length > 9 && k < 0.85 ? n.name.slice(0, 8) + "…" : splitName(n.name)[0];
      it.fs = Math.max(9.5, 10.5 * k) * TS;
      it.w = C.node.w * 0.8 * k; it.hh = Math.max(C.node.h * 0.62 * k, it.showLabel ? it.fs * 1.6 : 0);
      if (it.showLabel) it.w = Math.max(it.w, it.name.length * it.fs * 0.95 + 10);
      // 금액 글자가 위에 붙는 상자는 그만큼 높이를 더 차지한다
      it.top = bval(n) && it.showLabel && ((hl && it.on) || n._budget.value >= 50000) ? it.fs * 0.9 : 0;
      it.k = k; it.x = p[0]; it.y = p[1];
    }
    if (NARROW() && !hl) {
      const near = new Set([...list].filter((it) => it.showLabel).sort((a, b) => a.p[2] - b.p[2]).slice(0, 14));
      for (const it of list) if (!near.has(it)) { it.showLabel = false; it.w = C.node.w * 0.8 * it.k * 0.4; it.hh = Math.max(C.node.h * 0.62 * it.k * 0.5, 5); it.top = 0; }
    }
    const solid = list.filter((it) => it.showLabel);
    for (let iter = 0; iter < 14; iter++) {
      let moved = false;
      for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i], b = solid[j];
        const ox = (a.w + b.w) / 2 + 3 - Math.abs(a.x - b.x);
        const ay = a.y - a.top / 2, by = b.y - b.top / 2;
        const oy = (a.hh + a.top + b.hh + b.top) / 2 + 2 - Math.abs(ay - by);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        // 고른 기관(중심)은 움직이지 않게
        const wa = a.dh === 0 ? 0 : b.dh === 0 ? 1 : 0.5, wb = 1 - wa;
        if (oy < ox) { const d = (ay <= by ? -1 : 1) * oy; a.y += d * wa; b.y -= d * wb; }
        else { const d = (a.x <= b.x ? -1 : 1) * ox; a.x += d * wa; b.x -= d * wb; }
      }
      if (!moved) break;
    }
    const OFF = {};
    for (const it of list) if (it.x !== it.p[0] || it.y !== it.p[1]) OFF[it.n.id] = [it.x - it.p[0], it.y - it.p[1]];
    const pairCount = {};
    const drawArc = (e, color, markerKey, opts = {}) => {
      const va = V[e.from], vb = V[e.to];
      if (!va || !vb) return;
      const hier = e.layer === "hierarchy";
      const pk = e.from + "|" + e.to, nth = (pairCount[pk] = (pairCount[pk] || 0) + 1) - 1;
      const { d, mid, rims } = arcPath(va, vb, G, hier ? 0 : 0.08 + nth * 0.06, OFF[e.from], OFF[e.to]);
      const on = hl ? hl.edges.has(opts.key || e.id) : true;
      // 대척점을 지나 끊긴 선: 바깥 고리를 따라 이어 주고, 들어간 곳·나온 곳에 점을 찍는다
      if (rims.length && !hier && (on || !hl)) for (const [a, b] of rims) {
        const op = hl && hl.depth ? (HOP_OPACITY[Math.max(hop(e.from) ?? 3, hop(e.to) ?? 3)] ?? 0.45) : 0.6;
        el("path", { d: rimArc(a, b, G), class: "rim-link", stroke: color, opacity: op }, gRims);
        for (const q of [a, b]) el("circle", { cx: q[0], cy: q[1], r: 3.2, class: "rim-dot", fill: color, opacity: op }, gRims);
      }
      const dh = on && hl && hl.depth ? Math.max(hop(e.from) ?? 3, hop(e.to) ?? 3) : 1;
      const p = el("path", {
        d, class: "edge" + (on ? "" : " dim"), stroke: color, "stroke-width": hier ? 1 : (hl && on ? HOP_WIDTH[dh] || 1.4 : 1.6),
        "stroke-dasharray": e.layer === "check" || e.layer === "supervise" || opts.virtual ? "5 4" : (e.status !== "verified" && e.status !== "outdated" && !hier ? "2 3" : ""),
      }, gEdges);
      if (on && hl && hl.depth) p.setAttribute("opacity", HOP_OPACITY[dh] ?? 0.45);
      if (!hier && e.layer !== "check") p.setAttribute("marker-end", `url(#arr-${markerKey})`);
      if (!hl && e.layer === "check") p.setAttribute("opacity", "0.25");
      if (on && isFlow(e)) flowDots(gEdges, d, color, hl && hl.depth ? HOP_OPACITY[dh] ?? 0.45 : hl ? 1 : 0.7, hl ? HOP_WIDTH[dh] || 1.4 : 1.6);
      if (!hier) {
        const hit = el("path", { d, class: "edge-hit" }, gEdges);
        el("title", {}, hit).textContent = e.label || "";
        hit.addEventListener("click", (ev) => { ev.stopPropagation(); showEdge(e); });
      }
      if (opts.num != null && mid) {
        const g = el("g", { class: "stepnum" }, gNums);
        el("circle", { cx: mid[0], cy: mid[1], r: 9 }, g);
        el("text", { x: mid[0], y: mid[1] + 3.5, "text-anchor": "middle" }, g).textContent = opts.num;
      }
    };
    const procRels = new Set(state.proc ? state.proc.steps.map((s) => s.relation).filter(Boolean) : []);
    for (const e of D.edges) {
      if (e.layer === "hierarchy" && !state.showHier) continue;
      if (procRels.has(e.id)) continue;
      const key = e.layer === "money" && e.subtype === "budget" ? "budget" : e.layer;
      drawArc(e, edgeColor(e), C.edgeColor[key] ? key : "money");
    }
    if (state.proc) state.proc.steps.forEach((s, i) => {
      if (!s.actor || !s.target || s.actor === s.target || (state.step != null && state.step !== i)) return;
      const rel = s.relation && edgeById[s.relation];
      if (rel) drawArc(rel, edgeColor(rel), "step", { num: i + 1, key: rel.id });
      else drawArc({ id: `step${i}`, from: s.actor, to: s.target, layer: "money", label: s.name, status: "verified" }, C.edgeColor.step, "step", { num: i + 1, key: `step${i}`, virtual: true });
    });

    // 노드: 중심에 가까울수록 크게, 먼 것부터 그려서 가까운 것이 위로
    for (const it of list) {
      const { n, on, dh, k, showLabel, name, fs, w, hh } = it;
      const p = [it.x, it.y, it.p[2]];
      const chg = n.valid_from === state.t && n.valid_from > tl()[0].date;
      const g = el("g", { class: "node" + (on ? "" : " dim") + (state.node === n.id ? " sel" : "") + (chg ? " chg" : ""), transform: `translate(${(p[0] - w / 2).toFixed(1)},${(p[1] - hh / 2).toFixed(1)})`, tabindex: 0, role: "button", "aria-label": n.name }, gNodes);
      if (dh != null) g.style.opacity = HOP_OPACITY[dh] ?? 0.45;
      else if (!hl) g.style.opacity = (1 - 0.55 * p[2]).toFixed(2);
      const fill = C.nodeColor[n.kind] && n.kind !== "org" && n.kind !== "group" ? C.nodeColor[n.kind] : C.nodeColor[n.branch] || "#fff";
      if (NARROW()) el("rect", { x: -6, y: -6, width: w + 12, height: hh + 12, fill: "transparent", class: "hit" }, g);
      el("rect", { width: w, height: hh, rx: n.kind === "group" ? 10 * k : 4 * k, fill, "stroke-dasharray": n.kind === "group" ? "4 2" : "" }, g);
      if (bval(n)) budgetMark(g, n, w, hh, it.top ? fs : 0);
      if (showLabel) {
        const t = el("text", { x: w / 2, y: hh / 2 + fs * 0.36, "text-anchor": "middle" }, g);
        t.textContent = name; t.style.fontSize = fs.toFixed(1) + "px";
      }
      if (dh != null && dh > 0) {
        const b = el("text", { x: -2, y: -2, class: "hop-t" }, g); b.textContent = dh;
      }
      if (!isVerified(n)) {
        el("circle", { cx: w - 1, cy: 1, r: 5.5 * k, class: "unv" }, g);
        const qq = el("text", { x: w - 1, y: 1 + 3 * k, "text-anchor": "middle", class: "unv-t" }, g); qq.textContent = "?"; qq.style.fontSize = (8 * k).toFixed(1) + "px";
      }
      el("title", {}, g).textContent = n.name + (isVerified(n) ? "" : " (미확인)") + (dh ? ` · ${dh}단계` : "");
      const pick = (ev) => { ev.stopPropagation(); selectNode(n.id); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") pick(ev); });
    }
  }

  // center(기관)를 가운데로, 없으면 ids 의 무게중심을 가운데로. 확대는 ids 가 다 들어오게
  function sphereFocus(ids, center) {
    let target = [0, 20];
    const vs = (ids || []).map(lonLat).filter(Boolean).map(vec);
    if (vs.length) {
      let m = center && lonLat(center) ? vec(lonLat(center)) : vs.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
      const len = Math.hypot(...m) || 1;
      m = m.map((x) => x / len);
      target = [Math.atan2(m[0], m[2]) / D2R, Math.asin(Math.max(-1, Math.min(1, m[1]))) / D2R];
      const far = Math.max(...vs.map((v) => Math.acos(Math.max(-1, Math.min(1, v[0] * m[0] + v[1] * m[1] + v[2] * m[2]))))) / Math.PI;
      // 가장 먼 강조 기관이 바깥 원의 0.8 안에 들어오는 가장 큰 확대
      let lo = 1, hi = 8;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (radial(Math.max(far, 0.03), m) <= 0.8) lo = m; else hi = m; }
      SP.zoomTo = lo;
    } else SP.zoomTo = SC().homeZoom || 1;
    const from = { lon: SP.lon0, lat: SP.lat0, zoom: SP.zoom };
    const dl = ((target[0] - from.lon + 540) % 360) - 180;
    const to = { lon: from.lon + dl, lat: Math.max(-85, Math.min(85, target[1])), zoom: SP.zoomTo };
    if (SP.anim) cancelAnimationFrame(SP.anim);
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now(), dur = reduce ? 0 : 650;
    const step = (now) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      SP.lon0 = from.lon + (to.lon - from.lon) * e; SP.lat0 = from.lat + (to.lat - from.lat) * e; SP.zoom = from.zoom + (to.zoom - from.zoom) * e;
      drawSphere();
      SP.anim = t < 1 ? requestAnimationFrame(step) : null;
    };
    SP.anim = requestAnimationFrame(step);
  }

  // ---------- 확대·이동 ----------
  function fit(ids) {
    if (state.mode === "sphere") return sphereFocus(ids || (state.node ? [state.node] : null), state.node);
    const r = svg.getBoundingClientRect();
    let x0 = 0, y0 = 0, x1 = L.width, y1 = L.height;
    if (ids && ids.length) {
      const ps = ids.map((i) => L.pos[i]).filter(Boolean);
      x0 = Math.min(...ps.map((p) => p.x)) - C.node.w; x1 = Math.max(...ps.map((p) => p.x)) + C.node.w;
      y0 = Math.min(...ps.map((p) => p.y)) - C.node.h * 1.5; y1 = Math.max(...ps.map((p) => p.y)) + C.node.h * 1.5;
    }
    const k = Math.min(r.width / (x1 - x0), r.height / (y1 - y0), 1.6);
    view = { k, x: (r.width - (x1 - x0) * k) / 2 - x0 * k, y: (r.height - (y1 - y0) * k) / 2 - y0 * k };
    applyView();
  }
  function applyView() { if (state.mode === "sphere") return; if (gRoot && view) gRoot.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`); }
  function zoomAt(f, cx, cy) {
    if (state.mode === "sphere") { SP.zoom = Math.max(1, Math.min(8, SP.zoom * f)); return drawSphere(); }
    const k = Math.max(0.15, Math.min(4, view.k * f));
    view.x = cx - (cx - view.x) * (k / view.k); view.y = cy - (cy - view.y) * (k / view.k); view.k = k; applyView();
  }
  function setupPanZoom() {
    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    let drag = null, moved = false, pinch = null;
    const ptrs = new Map();
    const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    svg.addEventListener("pointerdown", (e) => {
      if (SP.anim) { cancelAnimationFrame(SP.anim); SP.anim = null; }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { // 두 손가락: 핀치 줌
        pinch = { d: dist(), zoom: SP.zoom, k: view.k, last: 1 }; drag = null; moved = true;
        return;
      }
      drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, lon: SP.lon0, lat: SP.lat0 }; moved = false;
    });
    window.addEventListener("pointermove", (e) => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size >= 2) {
        const ratio = dist() / pinch.d, r = svg.getBoundingClientRect();
        if (state.mode === "sphere") { SP.zoom = Math.max(1, Math.min(8, pinch.zoom * ratio)); drawSphere(); }
        else { const [a, b] = [...ptrs.values()]; zoomAt((pinch.k * ratio) / view.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > (e.pointerType === "touch" ? 8 : 4)) { moved = true; svg.classList.add("dragging"); }
      if (state.mode === "sphere") {
        const deg = 180 / (sphereGeom().R * SP.zoom); // 가운데 배율만큼 천천히
        SP.lon0 = drag.lon - dx * deg; SP.lat0 = Math.max(-85, Math.min(85, drag.lat + dy * deg));
        drawSphere();
      } else { view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); }
    });
    const up = (e) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinch = null;
      if (ptrs.size === 0) { drag = null; svg.classList.remove("dragging"); }
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    svg.addEventListener("click", () => { if (!moved && (state.node || state.proc || state.lp)) reset(); });
    const center = (f) => { const r = svg.getBoundingClientRect(); zoomAt(f, r.width / 2, r.height / 2); };
    $("zin").onclick = () => center(1.25);
    $("zout").onclick = () => center(0.8);
    $("zfit").onclick = () => fit();
    const ts = (d) => () => {
      TS += d; applyTextScale();
      try { localStorage.setItem("cnop.ts", TS); } catch (e) { /* 저장 못 해도 지금 화면엔 적용 */ }
      setTime(state.t, true);
    };
    $("tsUp").onclick = ts(0.15);
    $("tsDown").onclick = ts(-0.15);
  }

  // ---------- 패널 ----------
  const panel = () => $("panel");
  function srcList(sources) {
    const ul = h("ul");
    for (const s of sources || []) {
      const m = D.meta.sources[s.id] || { title: s.id };
      const a = m.url ? h("a", { href: m.url, target: "_blank", rel: "noopener", textContent: m.title }) : h("span", { textContent: m.title });
      ul.append(h("li", {}, a, s.loc ? ` ${s.loc}` : "", m.grade ? h("span", { className: "badge b-basis", textContent: m.grade }) : null));
    }
    return ul;
  }
  const nodeLink = (id) => {
    const n = byId[id];
    if (!n) return h("span", { textContent: id });
    const a = h("a", { className: "link", textContent: n.name, tabIndex: 0 });
    a.onclick = () => selectNode(id);
    return a;
  };

  function showHome() {
    closeSheet();
    const p = panel(); p.textContent = "";
    p.append(h("h2", { textContent: "무엇을 볼까요?" }),
      h("p", { className: "sub", textContent: "위의 질문 버튼을 누르면 그 경로만 강조됩니다. 기관을 누르면 연결된 곳만 남습니다. 주황색 ? 표시는 아직 원문으로 확인하지 못한 항목입니다." }));
    if (state.t !== tl()[tl().length - 1].date) p.append(pastNote());
    const procUl = h("ul");
    for (const pr of D.processes) {
      const a = h("a", { className: "link", textContent: pr.name });
      a.onclick = () => selectProc(pr.id);
      procUl.append(h("li", {}, a));
    }
    p.append(h("h3", { textContent: "절차" }), procUl);
    if (state.budget) { const bt = budgetTop(); if (bt) p.append(bt); }
    p.append(changesBox(), legend());
    const n = D.nodes.length, v = D.nodes.filter(isVerified).length;
    const en = D.edges.filter((e) => e.layer !== "hierarchy");
    p.append(h("h3", { textContent: "데이터" }),
      h("p", { className: "sub", textContent: `기관·항목 ${n}개 중 검증 ${v}개 · 관계 ${en.length}개 중 검증 ${en.filter(isVerified).length}개 · 기준 ${D.meta.asof}` }));
  }

  function pastNote() {
    return h("p", { className: "sub" }, h("span", { className: "badge b-moved", textContent: "시점 이동" }),
      " 지난 시점입니다. 기관은 그때 법으로 확인했고, 관계선과 절차는 지금 법 기준을 앞선 기관에 옮겨 그렸습니다. 그때 조문과 다를 수 있습니다.");
  }
  function changesBox() {
    const box = h("div", { className: "changes" });
    box.append(h("h3", { textContent: "무엇이 바뀌었나" }),
      h("p", { className: "sub", textContent: "위의 시점 버튼으로 그때의 구조를 봅니다. 날짜를 누르면 그 시점으로 갑니다." }));
    for (const [d, list] of changeLog()) {
      const head = h("h4", { className: d === state.t ? "on" : "" });
      const a = h("a", { className: "link", textContent: `${d} 시행` }); a.onclick = () => setTime(d, true);
      head.append(a);
      const ul = h("ul");
      for (const c of list) {
        const li = h("li");
        if (c.from.length) c.from.forEach((f, i) => li.append(i ? ", " : "", h("span", { textContent: f.name })));
        if (c.from.length && c.to) li.append(" → ");
        if (c.to) { const x = h("a", { className: "link", textContent: c.to.name }); x.onclick = () => { setTime(d); selectNode(c.to.id); }; li.append(x); }
        li.append(h("span", { className: "badge b-basis", textContent: !c.to ? "폐지" : c.from.length ? "바뀜" : "신설" }));
        ul.append(li);
      }
      box.append(head, ul);
    }
    return box;
  }

  function legend() {
    const box = h("div", { className: "legend" });
    const row = (color, dash, label) => {
      const s = document.createElementNS(NS, "svg");
      el("line", { x1: 1, y1: 5, x2: 25, y2: 5, stroke: color, "stroke-width": 2.5, "stroke-dasharray": dash || "" }, s);
      box.append(s, h("span", { textContent: label }));
    };
    row(C.edgeColor.tax, "", "세금");
    row(C.edgeColor.budget, "", "예산 편성·배정");
    row(C.edgeColor.money, "", "돈 이전 (교부금·전입금)");
    row(C.edgeColor.check, "5 4", "견제·심의");
    row(C.edgeColor.hierarchy, "", "소속");
    row("#64748b", "2 3", "미확인 관계");
    if (state.budget) box.append(h("span", { className: "bbar-h legend-bar" }), h("span", { textContent: "예산 규모 (상자 넓이·막대, 금액 입력 후)" }));
    return h("div", {}, h("h3", { textContent: "범례" }), box);
  }

  function showNode(n) {
    openSheet();
    const p = panel(); p.textContent = "";
    p.append(h("h2", {}, n.name, statusBadge(n), basisBadge(n.basis)));
    p.append(h("div", { className: "sub", textContent: [n.type, C.branchLabel[n.branch]].filter(Boolean).join(" · ") }));
    if (n.parent && byId[n.parent]) p.append(h("p", {}, "소속: ", nodeLink(n.parent)));
    if (n.replaces) p.append(h("p", {}, `${n.valid_from} 부터 · 앞선 기관: `, ...n.replaces.map((r) => h("span", { textContent: (allById[r] || { name: r }).name + " " }))));
    else if (n.valid_from) p.append(h("p", { textContent: `${n.valid_from} 신설` }));
    if (succ[n.id]) p.append(h("p", { textContent: `${n.valid_to} 까지 · 뒤를 이은 기관: ${succ[n.id].map((s) => allById[s].name).join(", ")}` }));
    if (n.head) p.append(h("p", { textContent: `수장: ${n.head}` }));
    if (n.role) p.append(h("p", { textContent: n.role }));
    { const bb = budgetBox(n); if (bb) p.append(bb); }
    const kids = D.nodes.filter((x) => x.parent === n.id);
    if (kids.length) {
      const ul = h("ul"); kids.forEach((k) => ul.append(h("li", {}, nodeLink(k.id))));
      p.append(h("h3", { textContent: `소속 기관 ${kids.length}` }), ul);
    }
    const rels = D.edges.filter((e) => e.layer !== "hierarchy" && (e.from === n.id || e.to === n.id));
    const inn = rels.filter((e) => e.to === n.id), out = rels.filter((e) => e.from === n.id);
    const relUl = (list, other) => {
      const ul = h("ul");
      list.forEach((e) => {
        const a = h("a", { className: "link", textContent: e.label || C.layerLabel[e.layer] });
        a.onclick = () => showEdge(e);
        ul.append(h("li", {}, a, " · ", nodeLink(e[other]), isVerified(e) ? null : h("span", { className: "badge b-unverified", textContent: "미확인" }),
          e._moved ? h("span", { className: "badge b-moved", textContent: "시점 이동" }) : null));
      });
      return ul;
    };
    if (inn.length) p.append(h("h3", { textContent: "받는 것" }), relUl(inn, "from"));
    if (out.length) p.append(h("h3", { textContent: "보내는 것" }), relUl(out, "to"));
    const hs = state.node === n.id ? highlightSet() : null;
    if (hs && hs.depth && state.hops > 1) for (let d = 2; d <= state.hops; d++) {
      const ids = [...hs.depth].filter(([, v]) => v === d).map(([k]) => k);
      if (!ids.length) continue;
      const box = h("p", { className: "sub" });
      ids.forEach((id, i) => box.append(i ? ", " : "", nodeLink(id)));
      p.append(h("h3", { textContent: `${d}단계로 이어진 곳 ${ids.length}` }), box);
    }
    p.append(h("h3", { textContent: "출처" }), srcList(n.sources));
    if (n.checked) p.append(h("p", { className: "sub", textContent: `확인일 ${n.checked}` }));
  }

  function showEdge(e) {
    openSheet();
    const p = panel(); p.textContent = "";
    p.append(h("h2", {}, e.label || C.layerLabel[e.layer], statusBadge(e), basisBadge(e.basis)));
    p.append(h("p", {}, nodeLink(e.from), " → ", nodeLink(e.to)));
    if (e._moved) p.append(h("p", { className: "sub" }, h("span", { className: "badge b-moved", textContent: "시점 이동" }),
      ` 지금 법은 ${(allById[e._moved.from] || {}).name} → ${(allById[e._moved.to] || {}).name} 입니다. 이 시점에는 앞선 기관이 같은 일을 맡았다고 보고 옮겨 그렸습니다 (그때 법 조문은 따로 확인하지 않음).`));
    if (e.rate) p.append(h("p", { textContent: `비율: ${e.rate}` }));
    (e.amounts || []).forEach((a) => p.append(h("p", {}, h("strong", { textContent: `금액 ${/달러/.test(a.unit) ? "FY" : ""}${a.year}: ${fmtWon(a.value, a.unit)}` }),
      a.source ? h("span", { className: "sub", textContent: ` (${(((D.meta || {}).sources || {})[a.source] || {}).title || a.source})` }) : null)));
    if (e.protected) p.append(h("p", { textContent: "🔒 예산 특례: 일반 예산 절차로 줄일 수 없음" }));
    if (e.purpose) p.append(h("p", { textContent: `목적: ${e.purpose}` }));
    if (e.timing) p.append(h("p", { textContent: `시기: ${e.timing}` }));
    p.append(h("h3", { textContent: "출처" }), srcList(e.sources));
    if (e.checked) p.append(h("p", { className: "sub", textContent: `확인일 ${e.checked}` }));
  }

  function showLayer(lp) {
    openSheet();
    const p = panel(); p.textContent = "";
    const list = D.edges.filter((e) => lpMatch(lp, e));
    p.append(h("h2", { textContent: lp.label }), h("p", { className: "sub", textContent: `관계 ${list.length}개 · 보내는 쪽 기준으로 묶음` }));
    const groups = {};
    list.forEach((e) => (groups[e.from] = groups[e.from] || []).push(e));
    for (const from in groups) {
      p.append(h("h3", {}, nodeLink(from)));
      const ul = h("ul");
      groups[from].forEach((e) => {
        const a = h("a", { className: "link", textContent: e.label || e.subtype });
        a.onclick = () => showEdge(e);
        ul.append(h("li", {}, a, " → ", nodeLink(e.to), h("span", { className: "badge b-basis", textContent: C.subtypeLabel[e.subtype] || e.subtype }),
          isVerified(e) ? null : h("span", { className: "badge b-unverified", textContent: "미확인" })));
      });
      p.append(ul);
    }
    const all = h("a", { className: "link", textContent: "처음으로" }); all.onclick = reset;
    p.append(h("p", {}, all));
  }

  function showProc(pr) {
    openSheet();
    const p = panel(); p.textContent = "";
    p.append(h("h2", {}, pr.name, basisBadge(pr.basis)));
    const unv = pr.steps.filter((s) => s.relation && edgeById[s.relation] && !isVerified(edgeById[s.relation])).length;
    p.append(h("p", { className: "sub", textContent: `${pr.steps.length}단계${unv ? ` · 미확인 관계 ${unv}개` : ""} · 단계를 누르면 그 단계만 봅니다` }));
    if (pr.steps.some((s) => s._moved)) p.append(pastNote());
    const ol = h("ol", { className: "steps" });
    pr.steps.forEach((s, i) => {
      const rel = s.relation && edgeById[s.relation];
      const li = h("li", { className: state.step === i ? "on" : "" },
        h("div", {}, s.name, basisBadge(s.basis), rel && !isVerified(rel) ? h("span", { className: "badge b-unverified", textContent: "미확인" }) : null),
        s.timing ? h("div", { className: "sub", textContent: s.timing }) : null,
        h("div", { className: "sub" }, (s.sources || []).map((x) => `${(D.meta.sources[x.id] || {}).title || x.id} ${x.loc || ""}`).join(", ")));
      if (rel && rel.rate && state.step === i) li.append(h("div", { className: "sub", textContent: `비율: ${rel.rate}` }));
      li.onclick = () => { state.step = state.step === i ? null : i; draw(); showProc(pr); };
      ol.append(li);
    });
    p.append(ol);
    const all = h("a", { className: "link", textContent: "처음으로" }); all.onclick = reset;
    p.append(h("p", {}, all));
  }

  // ---------- 동작 ----------
  function presets() {
    const box = $("presets"); box.textContent = "";
    const btn = (label, on, fn) => { const b = h("button", { textContent: label, className: on ? "on" : "" }); b.onclick = fn; box.append(b); };
    btn("전체 구조", !state.proc && !state.node && !state.lp, reset);
    for (const pr of D.processes) btn(pr.name, state.proc && state.proc.id === pr.id, () => selectProc(pr.id));
    for (const lp of C.layerPresets) if (D.edges.some((e) => lpMatch(lp, e))) btn(lp.label, state.lp === lp, () => selectLayer(lp));
  }
  function hopToggle() {
    const box = $("hops"); box.textContent = "";
    box.append(h("span", { className: "tl-label", textContent: "관계" }));
    for (const n of [1, 2, 3]) {
      const b = h("button", { textContent: `${n}단계`, className: state.hops === n ? "on" : "" });
      b.setAttribute("aria-pressed", state.hops === n);
      b.onclick = () => { state.hops = n; hopToggle(); if (state.node) selectNode(state.node); };
      box.append(b);
    }
  }
  function modeToggle() {
    const box = $("mode"); box.textContent = "";
    for (const [m, label] of [["sphere", "구 중심"], ["flat", "평면"]]) {
      const b = h("button", { textContent: label, className: state.mode === m ? "on" : "" });
      b.setAttribute("aria-pressed", state.mode === m);
      b.onclick = () => { if (state.mode === m) return; state.mode = m; modeToggle(); draw(); fit(state.proc || state.node || state.lp ? [...highlightSet().nodes] : null); };
      box.append(b);
    }
  }
  function timeline() {
    const box = $("timeline"); box.textContent = "";
    for (const x of tl()) {
      const b = h("button", { textContent: x.label, className: x.date === state.t ? "on" : "" });
      b.setAttribute("aria-pressed", x.date === state.t);
      b.onclick = () => setTime(x.date, true);
      box.append(b);
    }
  }
  function setTime(t, keep) {
    state.t = t;
    D = dataAt(t);
    byId = Object.fromEntries(D.nodes.map((n) => [n.id, n]));
    edgeById = Object.fromEntries(D.edges.map((e) => [e.id, e]));
    BMAX = Math.max(1, ...D.nodes.map((n) => (n._budget ? n._budget.value : 0)));
    L = layout(D.nodes);
    $("asof").textContent = `기준 ${D.meta.asof} · 보는 시점 ${tLabel(t)} · ${C.edition}`;
    const dl = $("names"); dl.textContent = ""; D.nodes.forEach((n) => dl.append(h("option", { value: n.name })));
    timeline();
    if (!keep) return;
    const pid = state.proc && state.proc.id, nid = state.node, lp = state.lp;
    if (pid && D.processes.some((p) => p.id === pid)) selectProc(pid);
    else if (nid && byId[nid]) selectNode(nid);
    else if (nid && resolve(nid, t)) selectNode(resolve(nid, t));
    else if (lp) selectLayer(lp);
    else reset();
  }
  function selectProc(id) {
    state.proc = D.processes.find((p) => p.id === id); state.node = null; state.step = null; state.lp = null;
    presets(); draw(); showProc(state.proc);
    fit([...highlightSet().nodes]);
  }
  function selectNode(id) {
    state.node = id; state.proc = null; state.step = null; state.lp = null;
    presets(); draw(); showNode(byId[id]);
    fit([...highlightSet().nodes]);
  }
  function selectLayer(lp) {
    state.lp = lp; state.node = null; state.proc = null; state.step = null;
    presets(); draw(); showLayer(lp);
    fit([...highlightSet().nodes]);
  }
  function reset() { state.node = null; state.proc = null; state.step = null; state.lp = null; presets(); draw(); showHome(); fit(); }

  // ---------- 모바일: 설명 패널 = 아래 시트, 설정 메뉴 ----------
  function setSheet(open) {
    document.body.classList.toggle("sheet-min", !open);
    const b = $("sheetHandle"); if (!b) return;
    b.textContent = open ? "▾ 설명 접기" : "▴ 설명 보기";
    b.setAttribute("aria-expanded", open);
  }
  function openSheet() { setSheet(true); }
  function closeSheet() { setSheet(false); }
  function setupMobileUi() {
    $("sheetHandle").onclick = () => setSheet(document.body.classList.contains("sheet-min"));
    $("menuBtn").onclick = () => {
      const c = $("controls"), o = c.classList.toggle("open");
      $("menuBtn").textContent = o ? "설정 ▴" : "설정 ▾"; $("menuBtn").setAttribute("aria-expanded", o);
    };
    // 지도 칸 크기가 바뀌면(시트 열림, 회전, 주소창) 다시 맞춘다
    if (window.ResizeObserver) {
      let first = true, last = "";
      new ResizeObserver(() => {
        const r = svg.getBoundingClientRect(), key = Math.round(r.width) + "x" + Math.round(r.height);
        if (first || key === last) { first = false; last = key; return; }
        last = key;
        fit(state.proc || state.node || state.lp ? [...highlightSet().nodes] : null);
      }).observe(svg);
    }
  }

  // ---------- 시작 ----------
  load().then((data) => {
    ALL = data;
    allById = Object.fromEntries(ALL.nodes.map((n) => [n.id, n]));
    succ = {};
    for (const n of ALL.nodes) for (const r of n.replaces || []) (succ[r] = succ[r] || []).push(n.id);
    svg = $("svg");
    if (!tl().length) C.timeline = [{ date: "9999-12-31", label: "현재" }];
    setTime(tl()[tl().length - 1].date);
    modeToggle(); hopToggle();
    $("search").addEventListener("change", (e) => {
      const n = D.nodes.find((x) => x.name === e.target.value) || D.nodes.find((x) => x.name.includes(e.target.value.trim()));
      if (n && e.target.value.trim()) selectNode(n.id);
    });
    $("showHier").addEventListener("change", (e) => { state.showHier = e.target.checked; draw(); });
    $("showFlow").checked = state.flow;
    $("showFlow").addEventListener("change", (e) => { state.flow = e.target.checked; draw(); });
    $("showBudget").checked = state.budget;
    $("showBudget").addEventListener("change", (e) => { state.budget = e.target.checked; setTime(state.t, true); });
    view = { k: 1, x: 0, y: 0 };
    setupPanZoom();
    presets(); draw(); showHome(); fit();
    setupMobileUi();
    if (!window.ResizeObserver) window.addEventListener("resize", () => fit(state.proc || state.node || state.lp ? [...highlightSet().nodes] : null));
  }).catch((err) => {
    $("panel").textContent = "데이터를 읽지 못했습니다. 먼저 python3 scripts/build_view.py 를 실행하세요. (" + err.message + ")";
  });
})();
