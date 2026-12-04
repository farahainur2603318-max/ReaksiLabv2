/**
 * components/chapters/chapter4/Chapter4Visuals.tsx
 * Komponen Interaktif, Tabel, dan Grafik SVG untuk Bab 4:
 * 1. RateStoichiometryLab (Subbab 4.1): Simulator perhitungan laju perubahan konsentrasi, rasio stoikiometri, & grafik batang laju spesi.
 * 2. TableAndGraphAnalyzer (Subbab 4.2): Analisis tabel [H₂O₂] vs waktu, grafik kurva SVG interaktif dengan garis tali busur (laju rata-rata) & garis singgung (laju sesaat).
 * 3. RateLawOrderExplorer (Subbab 4.3): Eksplorasi hukum laju v = k[A]ᵐ, grafik v vs [A] dan [A] vs t untuk Orde 0, 1, 2 serta mode perbandingan.
 * 4. ExperimentDataSolver (Subbab 4.4): Laboratorium analisis tabel data eksperimen (3 kasus nyata), grafik hubungan konsentrasi-laju, penentuan k + satuan, & simulator prediksi.
 */
import React, { useMemo, useState } from 'react';

const formatNum = (val: number, decimals = 4): string => {
  if (Math.abs(val) < 1e-12) return '0';
  return val.toFixed(decimals).replace('.', ',');
};

const SUP_MAP: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

const toSup = (n: number): string =>
  String(n)
    .split('')
    .map((ch) => SUP_MAP[ch] ?? ch)
    .join('');

const formatSci = (val: number): string => {
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val) >= 0.01 && Math.abs(val) < 1000) {
    return Number(val.toPrecision(3)).toString().replace('.', ',');
  }
  const exp = Math.floor(Math.log10(Math.abs(val)));
  const mant = val / Math.pow(10, exp);
  return `${mant.toFixed(2).replace('.', ',')} × 10${toSup(exp)}`;
};

// ============================================================================
// 1. SUBBAB 4.1: SIMULATOR PERSAMAAN LAJU & RASIO STOIKIOMETRI
// ============================================================================
interface StoichSpecies {
  formula: string;
  coef: number;
  role: 'reaktan' | 'produk';
}

interface StoichReactionPreset {
  id: string;
  label: string;
  equation: string;
  primaryReactant: string;
  species: StoichSpecies[];
}

const STOICH_REACTIONS: StoichReactionPreset[] = [
  {
    id: 'n2o5',
    label: 'Penguraian N₂O₅',
    equation: '2 N₂O₅(g) → 4 NO₂(g) + O₂(g)',
    primaryReactant: 'N₂O₅',
    species: [
      { formula: 'N₂O₅', coef: 2, role: 'reaktan' },
      { formula: 'NO₂', coef: 4, role: 'produk' },
      { formula: 'O₂', coef: 1, role: 'produk' },
    ],
  },
  {
    id: 'so2',
    label: 'Oksidasi SO₂',
    equation: '2 SO₂(g) + O₂(g) → 2 SO₃(g)',
    primaryReactant: 'SO₂',
    species: [
      { formula: 'SO₂', coef: 2, role: 'reaktan' },
      { formula: 'O₂', coef: 1, role: 'reaktan' },
      { formula: 'SO₃', coef: 2, role: 'produk' },
    ],
  },
  {
    id: 'ch4',
    label: 'Pembakaran CH₄',
    equation: 'CH₄(g) + 2 O₂(g) → CO₂(g) + 2 H₂O(g)',
    primaryReactant: 'CH₄',
    species: [
      { formula: 'CH₄', coef: 1, role: 'reaktan' },
      { formula: 'O₂', coef: 2, role: 'reaktan' },
      { formula: 'CO₂', coef: 1, role: 'produk' },
      { formula: 'H₂O', coef: 2, role: 'produk' },
    ],
  },
];

export const RateStoichiometryLab: React.FC = () => {
  const [rxnId, setRxnId] = useState<string>('so2');
  const [volumeL, setVolumeL] = useState<number>(2);
  const [nInitial, setNInitial] = useState<number>(0.8);
  const [nFinal, setNFinal] = useState<number>(0.4);
  const [deltaT, setDeltaT] = useState<number>(40);

  const rxn = STOICH_REACTIONS.find((r) => r.id === rxnId) || STOICH_REACTIONS[0];
  const primarySpec = rxn.species[0];

  const concInitial = nInitial / volumeL;
  const concFinal = nFinal / volumeL;
  const deltaConc = concFinal - concInitial; // selalu negatif
  const vPrimary = -deltaConc / deltaT;
  const vGeneral = vPrimary / primarySpec.coef;

  const speciesRates = rxn.species.map((sp) => ({
    ...sp,
    rate: sp.coef * vGeneral,
  }));
  const maxBarRate = Math.max(...speciesRates.map((s) => s.rate), 0.0001);

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 4.1</span>
          <span className="activity-type">Kalkulator Laju Perubahan Konsentrasi &amp; Grafik Stoikiometri</span>
        </div>
        <h3 className="activity-title">Eksplorasi Persamaan Laju &amp; Perbandingan Laju Antarspesi</h3>
        <p className="activity-desc">
          Pilih reaksi kimia, lalu atur volume wadah, jumlah mol awal/akhir pereaksi utama, dan selang waktu (Δt)
          untuk mengamati langkah perhitungan, perbandingan laju antarzat, serta grafik batangnya.
        </p>
      </div>

      {/* Pilihan Reaksi */}
      <div className="stoich-reaction-picker">
        {STOICH_REACTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn-reaction-pick ${rxnId === item.id ? 'active' : ''}`}
            onClick={() => setRxnId(item.id)}
          >
            <strong>{item.label}:</strong> {item.equation}
          </button>
        ))}
      </div>

      <div className="calc-sim-grid">
        {/* Kolom Kontrol */}
        <div className="calc-controls-col">
          <div className="calc-control-group">
            <label className="calc-label" htmlFor="sim41-vol">
              Volume Wadah Tertutup (V):
              <strong className="calc-val-display">{formatNum(volumeL, 1)} L</strong>
            </label>
            <input
              id="sim41-vol"
              type="range"
              min="1"
              max="5"
              step="0.5"
              value={volumeL}
              onChange={(e) => setVolumeL(parseFloat(e.target.value))}
              className="calc-range-slider"
            />
          </div>

          <div className="calc-control-group">
            <label className="calc-label" htmlFor="sim41-n0">
              Mol Awal {rxn.primaryReactant} (n₀):
              <strong className="calc-val-display">{formatNum(nInitial, 2)} mol</strong>
            </label>
            <input
              id="sim41-n0"
              type="range"
              min="0.4"
              max="2.0"
              step="0.2"
              value={nInitial}
              onChange={(e) => {
                const nextInit = parseFloat(e.target.value);
                setNInitial(nextInit);
                if (nFinal >= nextInit) {
                  setNFinal(Number(Math.max(0.1, nextInit - 0.2).toFixed(2)));
                }
              }}
              className="calc-range-slider"
            />
          </div>

          <div className="calc-control-group">
            <label className="calc-label" htmlFor="sim41-nt">
              Mol Sisa {rxn.primaryReactant} (nₜ &lt; n₀):
              <strong className="calc-val-display">{formatNum(nFinal, 2)} mol</strong>
            </label>
            <input
              id="sim41-nt"
              type="range"
              min="0.1"
              max={Number((nInitial - 0.1).toFixed(2))}
              step="0.1"
              value={nFinal}
              onChange={(e) => setNFinal(parseFloat(e.target.value))}
              className="calc-range-slider"
            />
          </div>

          <div className="calc-control-group">
            <label className="calc-label" htmlFor="sim41-dt">
              Selang Waktu (Δt):
              <strong className="calc-val-display">{deltaT} s</strong>
            </label>
            <input
              id="sim41-dt"
              type="range"
              min="10"
              max="100"
              step="10"
              value={deltaT}
              onChange={(e) => setDeltaT(parseInt(e.target.value, 10))}
              className="calc-range-slider"
            />
          </div>
        </div>

        {/* Kolom Langkah Hitung & Grafik Batang */}
        <div className="calc-result-col">
          <div className="calc-card-result">
            <span className="res-tag">TAHAPAN PERHITUNGAN OTOMATIS</span>

            <div className="step-row">
              <span className="step-num">1</span>
              <div className="step-body">
                <strong>Konsentrasi Awal &amp; Akhir {rxn.primaryReactant}:</strong>
                <code>
                  [{rxn.primaryReactant}]₀ = {formatNum(concInitial, 3)} M  |  [{rxn.primaryReactant}]ₜ = {formatNum(concFinal, 3)} M  ⇒  Δ[{rxn.primaryReactant}] = {formatNum(deltaConc, 3)} M
                </code>
              </div>
            </div>

            <div className="step-row">
              <span className="step-num">2</span>
              <div className="step-body">
                <strong>Laju Pengurangan {rxn.primaryReactant}:</strong>
                <code>
                  v_{rxn.primaryReactant} = −({formatNum(deltaConc, 3)} M / {deltaT} s) = {formatNum(vPrimary, 5)} M·s⁻¹
                </code>
              </div>
            </div>

            <div className="step-row">
              <span className="step-num">3</span>
              <div className="step-body">
                <strong>Laju Reaksi Keseluruhan (v_reaksi):</strong>
                <code>
                  v_reaksi = (1/{primarySpec.coef}) × v_{rxn.primaryReactant} = {formatNum(vGeneral, 5)} M·s⁻¹
                </code>
              </div>
            </div>

            {/* Grafik Batang Perbandingan Laju Antarzat */}
            <div className="ch4-svg-panel light" style={{ marginTop: '0.75rem' }}>
              <div className="ch4-svg-header">
                <span>Grafik Perbandingan Laju Setiap Spesi (M·s⁻¹)</span>
                <span className="ch4-svg-badge">Rasio {rxn.species.map((s) => s.coef).join(' : ')}</span>
              </div>
              <svg viewBox="0 0 420 155" className="ch4-svg-canvas" role="img" aria-label="Grafik batang perbandingan laju tiap zat">
                <line x1="38" y1="15" x2="38" y2="122" stroke="#94a3b8" strokeWidth="1.5" />
                <line x1="38" y1="122" x2="405" y2="122" stroke="#94a3b8" strokeWidth="1.5" />
                {speciesRates.map((sp, idx) => {
                  const slotW = 350 / speciesRates.length;
                  const barW = Math.min(54, slotW * 0.56);
                  const x = 52 + idx * slotW + (slotW - barW) / 2;
                  const barH = Math.max(8, (sp.rate / maxBarRate) * 86);
                  const y = 122 - barH;
                  const fill = sp.role === 'reaktan' ? '#ef4444' : '#10b981';

                  return (
                    <g key={sp.formula}>
                      <rect x={x} y={y} width={barW} height={barH} rx="5" fill={fill} opacity="0.88" />
                      <text
                        x={x + barW / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {formatNum(sp.rate, 4)}
                      </text>
                      <text
                        x={x + barW / 2}
                        y="138"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#1e293b"
                      >
                        {sp.formula} ({sp.role === 'reaktan' ? '−' : '+'}{sp.coef})
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="final-meaning-text" style={{ marginTop: '0.65rem' }}>
              💡 <strong>Interpretasi:</strong> Seluruh zat pereaksi (merah) berkurang dan produk (hijau) terbentuk
              dengan kelajuan berbeda sesuai koefisien stoikiometri, tetapi tetap menghasilkan satu nilai{' '}
              <code>v_reaksi = {formatNum(vGeneral, 5)} M·s⁻¹</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. SUBBAB 4.2: ANALISIS TABEL & GRAFIK INTERAKTIF (SECANT VS TANGENT)
// ============================================================================
interface H2O2DataPoint {
  t: number;
  h2o2: number; // M
  o2Formed: number; // M ekuivalen terbentuk: 0.5 * (0.800 - [H2O2])
  vInst: number; // M/s pada titik t: k * [H2O2](t)
}

const K_H2O2 = Math.LN2 / 20; // t1/2 = 20 s => k ≈ 0.034657 s^-1

const H2O2_TABLE: H2O2DataPoint[] = [0, 20, 40, 60, 80, 100].map((t) => {
  const h2o2 = 0.8 * Math.pow(0.5, t / 20);
  const o2Formed = 0.5 * (0.8 - h2o2);
  const vInst = K_H2O2 * h2o2;
  return { t, h2o2, o2Formed, vInst };
});

export const TableAndGraphAnalyzer: React.FC = () => {
  const [t1, setT1] = useState<number>(0);
  const [t2, setT2] = useState<number>(40);
  const [tInst, setTInst] = useState<number>(20);
  const [showProductCurve, setShowProductCurve] = useState<boolean>(true);

  const p1 = H2O2_TABLE.find((p) => p.t === t1) || H2O2_TABLE[0];
  const p2 = H2O2_TABLE.find((p) => p.t === t2) || H2O2_TABLE[2];
  const pInst = H2O2_TABLE.find((p) => p.t === tInst) || H2O2_TABLE[1];

  const avgRate = Math.abs((p2.h2o2 - p1.h2o2) / (p2.t - p1.t));

  // Koordinat SVG (plot area x: 54..410, y: 20..190)
  const xMap = (t: number) => 54 + (t / 100) * 356;
  const yMap = (c: number) => 190 - (c / 0.85) * 165;

  const h2o2CurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let t = 0; t <= 100; t += 2) {
      const c = 0.8 * Math.pow(0.5, t / 20);
      pts.push(`${t === 0 ? 'M' : 'L'} ${xMap(t).toFixed(1)} ${yMap(c).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const o2CurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let t = 0; t <= 100; t += 2) {
      const c = 0.5 * (0.8 - 0.8 * Math.pow(0.5, t / 20));
      pts.push(`${t === 0 ? 'M' : 'L'} ${xMap(t).toFixed(1)} ${yMap(c).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  // Titik garis singgung pada tInst dengan rentang ±18 s
  const tanSlope = -pInst.vInst; // turunan d[H2O2]/dt
  const tanTStart = Math.max(0, tInst - 18);
  const tanTEnd = Math.min(100, tInst + 18);
  const tanCStart = pInst.h2o2 + tanSlope * (tanTStart - tInst);
  const tanCEnd = pInst.h2o2 + tanSlope * (tanTEnd - tInst);

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">GRAFIK &amp; TABEL INTERAKTIF 4.2</span>
          <span className="activity-type">Penguraian Hidrogen Peroksida: 2 H₂O₂(aq) → 2 H₂O(l) + O₂(g)</span>
        </div>
        <h3 className="activity-title">Analisis Laju Rata-rata (Tali Busur) vs Laju Sesaat (Garis Singgung)</h3>
        <p className="activity-desc">
          Pilih selang waktu [t₁, t₂] untuk melihat kemiringan garis tali busur (<em>secant</em>) laju rata-rata,
          serta pilih titik waktu t_sesaat untuk mengamati kemiringan garis singgung (<em>tangent</em>) laju sesaat.
        </p>
      </div>

      {/* Tabel Data Eksperimen Waktu vs Konsentrasi */}
      <div className="lab-table-container">
        <table className="lab-data-table">
          <thead>
            <tr>
              <th>Waktu t (s)</th>
              <th>[H₂O₂] Tersisa (M)</th>
              <th>[O₂] Terbentuk (M)*</th>
              <th>Laju Sesaat v_t (M·s⁻¹)</th>
              <th>Status pada Grafik</th>
            </tr>
          </thead>
          <tbody>
            {H2O2_TABLE.map((row) => {
              const isEndpoint = row.t === t1 || row.t === t2;
              const isTan = row.t === tInst;
              return (
                <tr
                  key={row.t}
                  className={isTan ? 'highlight-row-alt' : isEndpoint ? 'highlight-row' : ''}
                >
                  <td><strong>{row.t}</strong></td>
                  <td>{formatNum(row.h2o2, 3)}</td>
                  <td>{formatNum(row.o2Formed, 3)}</td>
                  <td>{formatNum(row.vInst, 4)}</td>
                  <td>
                    {isEndpoint && <span className="ch4-chip secant">Titik Tali Busur</span>}
                    {isTan && <span className="ch4-chip tangent">Titik Singgung</span>}
                    {!isEndpoint && !isTan && <span style={{ color: '#64748b' }}>—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="ch4-footnote">
        *Nilai [O₂] terbentuk dihitung sebagai jumlah mol gas O₂ yang dihasilkan per liter volume larutan (n_O₂ / V_larutan).
      </p>

      {/* Kontrol Interval & Titik Singgung */}
      <div className="ch4-controls-grid">
        <div className="ch4-control-card">
          <div className="ch4-control-title">1. Pilih Interval Laju Rata-rata (Garis Biru Putus-putus)</div>
          <div className="ch4-inline-selects">
            <label>
              t₁ (awal):
              <select
                value={t1}
                onChange={(e) => {
                  const nextT1 = Number(e.target.value);
                  setT1(nextT1);
                  if (nextT1 >= t2) {
                    const candidate = H2O2_TABLE.find((p) => p.t > nextT1);
                    if (candidate) setT2(candidate.t);
                  }
                }}
              >
                {H2O2_TABLE.slice(0, -1).map((p) => (
                  <option key={p.t} value={p.t}>{p.t} s</option>
                ))}
              </select>
            </label>
            <label>
              t₂ (akhir):
              <select
                value={t2}
                onChange={(e) => setT2(Number(e.target.value))}
              >
                {H2O2_TABLE.filter((p) => p.t > t1).map((p) => (
                  <option key={p.t} value={p.t}>{p.t} s</option>
                ))}
              </select>
            </label>
          </div>
          <div className="ch4-metric-callout blue">
            <span>v̄({t1}–{t2} s) = −({formatNum(p2.h2o2, 3)} − {formatNum(p1.h2o2, 3)}) / ({t2} − {t1})</span>
            <strong>{formatNum(avgRate, 4)} M·s⁻¹</strong>
          </div>
        </div>

        <div className="ch4-control-card">
          <div className="ch4-control-title">2. Pilih Titik Laju Sesaat (Garis Singgung Oranye)</div>
          <div className="bab3-btn-row">
            {[0, 20, 40, 60, 80].map((val) => (
              <button
                key={val}
                type="button"
                className={`bab3-choice-btn ${tInst === val ? 'active' : ''}`}
                onClick={() => setTInst(val)}
              >
                t = {val} s
              </button>
            ))}
          </div>
          <div className="ch4-metric-callout orange">
            <span>
              v_sesaat pada t = {tInst} s {tInst === 0 ? '(Laju Awal v₀)' : ''}:
            </span>
            <strong>{formatNum(pInst.vInst, 4)} M·s⁻¹</strong>
          </div>
        </div>
      </div>

      {/* Grafik SVG Interaktif */}
      <div className="ch4-svg-panel dark">
        <div className="ch4-svg-header dark">
          <span>Kurva Konsentrasi [H₂O₂] &amp; [O₂] Terhadap Waktu (t)</span>
          <button
            type="button"
            className="ch4-toggle-btn"
            onClick={() => setShowProductCurve((prev) => !prev)}
          >
            {showProductCurve ? '✓ Kurva Produk [O₂] Aktif' : '+ Tampilkan Kurva Produk [O₂]'}
          </button>
        </div>

        <svg viewBox="0 0 440 225" className="ch4-svg-canvas" role="img" aria-label="Grafik konsentrasi terhadap waktu dengan tali busur dan garis singgung">
          {/* Grid horizontal */}
          {[0, 0.2, 0.4, 0.6, 0.8].map((cVal) => (
            <g key={cVal}>
              <line x1="54" y1={yMap(cVal)} x2="412" y2={yMap(cVal)} stroke="#1e293b" strokeWidth="1" />
              <text x="48" y={yMap(cVal) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">
                {formatNum(cVal, 1)}
              </text>
            </g>
          ))}

          {/* Sumbu X & Y */}
          <line x1="54" y1="16" x2="54" y2="190" stroke="#64748b" strokeWidth="1.6" />
          <line x1="54" y1="190" x2="415" y2="190" stroke="#64748b" strokeWidth="1.6" />

          {[0, 20, 40, 60, 80, 100].map((tVal) => (
            <g key={tVal}>
              <line x1={xMap(tVal)} y1="190" x2={xMap(tVal)} y2="194" stroke="#64748b" strokeWidth="1.5" />
              <text x={xMap(tVal)} y="207" textAnchor="middle" fontSize="10" fill="#94a3b8">
                {tVal}
              </text>
            </g>
          ))}

          <text x="234" y="221" textAnchor="middle" fontSize="10" fontWeight="700" fill="#cbd5e1">
            Waktu Reaksi t (detik)
          </text>
          <text
            x="14"
            y="105"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#cbd5e1"
            transform="rotate(-90 14 105)"
          >
            Konsentrasi (M)
          </text>

          {/* Kurva Produk O2 */}
          {showProductCurve && (
            <path d={o2CurvePath} fill="none" stroke="#10b981" strokeWidth="2.3" strokeDasharray="4 3" />
          )}

          {/* Kurva Reaktan H2O2 */}
          <path d={h2o2CurvePath} fill="none" stroke="#f87171" strokeWidth="3" />

          {/* Segitiga Kemiringan & Tali Busur (Secant Line) */}
          <line
            x1={xMap(p1.t)}
            y1={yMap(p1.h2o2)}
            x2={xMap(p1.t)}
            y2={yMap(p2.h2o2)}
            stroke="#60a5fa"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <line
            x1={xMap(p1.t)}
            y1={yMap(p2.h2o2)}
            x2={xMap(p2.t)}
            y2={yMap(p2.h2o2)}
            stroke="#60a5fa"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <line
            x1={xMap(p1.t)}
            y1={yMap(p1.h2o2)}
            x2={xMap(p2.t)}
            y2={yMap(p2.h2o2)}
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeDasharray="6 3"
          />

          {/* Garis Singgung (Tangent Line) */}
          <line
            x1={xMap(tanTStart)}
            y1={yMap(Math.max(0, Math.min(0.84, tanCStart)))}
            x2={xMap(tanTEnd)}
            y2={yMap(Math.max(0, Math.min(0.84, tanCEnd)))}
            stroke="#fb923c"
            strokeWidth="2.5"
          />

          {/* Titik-titik pada kurva */}
          {H2O2_TABLE.map((pt) => (
            <circle key={pt.t} cx={xMap(pt.t)} cy={yMap(pt.h2o2)} r="3.5" fill="#fca5a5" />
          ))}
          <circle cx={xMap(p1.t)} cy={yMap(p1.h2o2)} r="5.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx={xMap(p2.t)} cy={yMap(p2.h2o2)} r="5.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx={xMap(pInst.t)} cy={yMap(pInst.h2o2)} r="6" fill="#fb923c" stroke="#ffffff" strokeWidth="1.5" />
        </svg>

        <div className="ch4-svg-legend">
          <span><i className="dot-swatch" style={{ background: '#f87171' }} /> [H₂O₂] Pereaksi</span>
          {showProductCurve && <span><i className="dot-swatch" style={{ background: '#10b981' }} /> [O₂] Produk</span>}
          <span><i className="dot-swatch" style={{ background: '#38bdf8' }} /> Tali Busur (Laju Rata-rata)</span>
          <span><i className="dot-swatch" style={{ background: '#fb923c' }} /> Garis Singgung (Laju Sesaat)</span>
        </div>
      </div>

      <div className="final-meaning-text" style={{ marginTop: '0.85rem' }}>
        💡 <strong>Interpretasi Grafik:</strong> Kemiringan garis singgung paling curam pada <code>t = 0 s</code> (v₀ ={' '}
        {formatNum(H2O2_TABLE[0].vInst, 4)} M·s⁻¹) lalu terus melandai hingga pada <code>t = 80 s</code> hanya{' '}
        {formatNum(H2O2_TABLE[4].vInst, 4)} M·s⁻¹. Mengapa? Karena konsentrasi H₂O₂ terus berkurang, sehingga
        frekuensi tumbukan efektif antarmolekul menurun seiring berjalannya waktu.
      </div>
    </div>
  );
};

// ============================================================================
// 3. SUBBAB 4.3: EKSPLORASI ORDE REAKSI (0, 1, 2) & GRAFIK INTERAKTIF
// ============================================================================
type OrderMode = '0' | '1' | '2' | 'compare';

export const RateLawOrderExplorer: React.FC = () => {
  const [mode, setMode] = useState<OrderMode>('1');
  const [concA, setConcA] = useState<number>(0.2); // 0.10 to 0.40 M (base 0.10 M)
  const kBase = 0.5; // nilai numerik dipilih 0.50 agar mudah diamati perbandingannya

  const mult = concA / 0.1; // kelipatan terhadap konsentrasi dasar 0.10 M
  const vOrder0 = kBase; // v = k
  const vOrder1 = kBase * concA; // v = k[A]
  const vOrder2 = kBase * concA * concA; // v = k[A]^2

  // Untuk skala grafik v vs [A]: max v pada [A] = 0.40 M adalah:
  // Order 0: 0.50, Order 1: 0.20, Order 2: 0.08 -> agar terbanding rapi dalam mode 'compare', normalisasi terhadap v(0.10 M) (laju relatif v/v₀)!
  const relRate0 = 1;
  const relRate1 = mult;
  const relRate2 = mult * mult;

  const xV = (c: number) => 50 + ((c - 0) / 0.42) * 330;
  const yV = (rel: number) => 170 - (rel / 16.5) * 145;

  const makeRelPath = (order: 0 | 1 | 2) => {
    const pts: string[] = [];
    for (let i = 1; i <= 20; i++) {
      const c = i * 0.02;
      const m = c / 0.1;
      const r = order === 0 ? 1 : order === 1 ? m : m * m;
      pts.push(`${i === 1 ? 'M' : 'L'} ${xV(c).toFixed(1)} ${yV(r).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  // Grafik kedua: [A] vs t (skala waktu t: 0..10 s, [A]₀ = 0.40 M)
  // Menggunakan k efektif masing-masing agar terlihat jelas perbedaannya dalam jendela 10 detik:
  // Order 0: [A](t) = max(0, 0.40 - 0.04*t)
  // Order 1: [A](t) = 0.40 * exp(-0.25*t)
  // Order 2: [A](t) = 0.40 / (1 + 0.40 * 1.2 * t)
  const xT = (t: number) => 46 + (t / 10) * 334;
  const yC = (c: number) => 170 - (c / 0.42) * 145;

  const makeDecayPath = (order: 0 | 1 | 2) => {
    const pts: string[] = [];
    for (let i = 0; i <= 25; i++) {
      const t = i * 0.4;
      let c = 0.4;
      if (order === 0) c = Math.max(0, 0.4 - 0.04 * t);
      else if (order === 1) c = 0.4 * Math.exp(-0.25 * t);
      else c = 0.4 / (1 + 0.48 * t);
      pts.push(`${i === 0 ? 'M' : 'L'} ${xT(t).toFixed(1)} ${yC(c).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">LABORATORIUM GRAFIK ORDE 4.3</span>
          <span className="activity-type">Hubungan Konsentrasi [A] dengan Laju (v) &amp; Profil Waktu</span>
        </div>
        <h3 className="activity-title">Visualisasi Karakteristik Orde 0, Orde 1, dan Orde 2</h3>
        <p className="activity-desc">
          Pilih orde reaksi (atau mode perbandingan ketiganya), lalu geser konsentrasi pereaksi [A] dari kondisi
          acuan 0,10 M menjadi 2×, 3×, hingga 4× lipat untuk melihat perubahan nilai v, bentuk kurva, serta satuan tetapan k.
        </p>
      </div>

      {/* Pemilih Orde */}
      <div className="order-tabs">
        <button
          type="button"
          className={`order-tab-btn ${mode === '0' ? 'active' : ''}`}
          onClick={() => setMode('0')}
        >
          Orde 0 (v = k)
        </button>
        <button
          type="button"
          className={`order-tab-btn ${mode === '1' ? 'active' : ''}`}
          onClick={() => setMode('1')}
        >
          Orde 1 (v = k[A])
        </button>
        <button
          type="button"
          className={`order-tab-btn ${mode === '2' ? 'active' : ''}`}
          onClick={() => setMode('2')}
        >
          Orde 2 (v = k[A]²)
        </button>
        <button
          type="button"
          className={`order-tab-btn ${mode === 'compare' ? 'active' : ''}`}
          onClick={() => setMode('compare')}
        >
          Bandingkan 0, 1, &amp; 2
        </button>
      </div>

      {/* Slider Konsentrasi [A] */}
      <div className="bab3-sim-controls">
        <div className="bab3-var-picker" style={{ flex: 1, minWidth: '240px' }}>
          <label className="bab3-picker-label" htmlFor="sim43-conc">
            Konsentrasi [A]: <strong style={{ color: '#2563eb' }}>{formatNum(concA, 2)} M</strong>{' '}
            <span>({formatNum(mult, 1)}× dari acuan 0,10 M)</span>
          </label>
          <input
            id="sim43-conc"
            type="range"
            min="0.1"
            max="0.4"
            step="0.05"
            value={concA}
            onChange={(e) => setConcA(parseFloat(e.target.value))}
            className="calc-range-slider"
          />
        </div>
        <div className="bab3-btn-row">
          {[0.1, 0.2, 0.3, 0.4].map((val) => (
            <button
              key={val}
              type="button"
              className={`bab3-choice-btn ${Math.abs(concA - val) < 0.001 ? 'active' : ''}`}
              onClick={() => setConcA(val)}
            >
              {Math.round(val / 0.1)}× ({formatNum(val, 2)} M)
            </button>
          ))}
        </div>
      </div>

      {/* Ringkasan Nilai Numerik & Satuan k */}
      <div className="ch4-order-metrics-grid">
        {(mode === '0' || mode === 'compare') && (
          <div className="ch4-order-stat-card ord0">
            <div className="stat-head">Orde 0 • <span className="formula-nowrap">v = k [A]⁰</span></div>
            <div className="stat-formula">Satuan k: <code>M·s⁻¹</code> (<span className="formula-nowrap">k = 0,50 M·s⁻¹</span>)</div>
            <div className="stat-val">
              <span className="formula-nowrap">v = {formatNum(vOrder0, 3)} M·s⁻¹</span> <span>({formatNum(relRate0, 1)}× acuan)</span>
            </div>
            <p>Contoh: 2 NH₃(g) → N₂(g) + 3 H₂(g) pada permukaan katalis tungsten (W) jenuh.</p>
          </div>
        )}
        {(mode === '1' || mode === 'compare') && (
          <div className="ch4-order-stat-card ord1">
            <div className="stat-head">Orde 1 • <span className="formula-nowrap">v = k [A]¹</span></div>
            <div className="stat-formula">Satuan k: <code>s⁻¹</code> (<span className="formula-nowrap">k = 0,50 s⁻¹</span>)</div>
            <div className="stat-val">
              <span className="formula-nowrap">v = {formatNum(vOrder1, 3)} M·s⁻¹</span> <span>({formatNum(relRate1, 1)}× acuan)</span>
            </div>
            <p>Contoh: SO₂Cl₂(g) → SO₂(g) + Cl₂(g); penguraian berbanding lurus dengan [A].</p>
          </div>
        )}
        {(mode === '2' || mode === 'compare') && (
          <div className="ch4-order-stat-card ord2">
            <div className="stat-head">Orde 2 • <span className="formula-nowrap">v = k [A]²</span></div>
            <div className="stat-formula">Satuan k: <code>M⁻¹·s⁻¹</code> (<span className="formula-nowrap">k = 0,50 M⁻¹·s⁻¹</span>)</div>
            <div className="stat-val">
              <span className="formula-nowrap">v = {formatNum(vOrder2, 4)} M·s⁻¹</span> <span>({formatNum(relRate2, 2)}× acuan)</span>
            </div>
            <p>Contoh: 2 NO₂(g) → 2 NO(g) + O₂(g) pada suhu tinggi; efek kuadratik.</p>
          </div>
        )}
      </div>

      {/* Dua Grafik Berdampingan: v_rel vs [A] dan [A] vs t */}
      <div className="anim-dual-display" style={{ marginTop: '1rem' }}>
        {/* Grafik 1: Laju Relatif (v/v0) vs [A] */}
        <div className="ch4-svg-panel dark">
          <div className="ch4-svg-header dark">
            <span>Grafik 1: Laju Relatif (v / v₀) vs [A]</span>
            <span className="ch4-svg-badge dark">Acuan v₀ di [A] = 0,10 M</span>
          </div>
          <svg viewBox="0 0 400 200" className="ch4-svg-canvas" role="img" aria-label="Grafik laju relatif terhadap konsentrasi">
            {[0, 4, 8, 12, 16].map((r) => (
              <g key={r}>
                <line x1="50" y1={yV(r)} x2="380" y2={yV(r)} stroke="#1e293b" strokeWidth="1" />
                <text x="44" y={yV(r) + 3.5} textAnchor="end" fontSize="9.5" fill="#94a3b8">{r}×</text>
              </g>
            ))}
            <line x1="50" y1="20" x2="50" y2="170" stroke="#64748b" strokeWidth="1.5" />
            <line x1="50" y1="170" x2="385" y2="170" stroke="#64748b" strokeWidth="1.5" />
            {[0.1, 0.2, 0.3, 0.4].map((c) => (
              <text key={c} x={xV(c)} y="184" textAnchor="middle" fontSize="9.5" fill="#94a3b8">
                {formatNum(c, 2)}
              </text>
            ))}
            <text x="218" y="197" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#cbd5e1">
              Konsentrasi [A] (M)
            </text>

            {/* Garis vertikal posisi [A] saat ini */}
            <line x1={xV(concA)} y1="22" x2={xV(concA)} y2="170" stroke="#475569" strokeWidth="1.2" strokeDasharray="3 3" />

            {(mode === '0' || mode === 'compare') && (
              <>
                <path d={makeRelPath(0)} fill="none" stroke="#38bdf8" strokeWidth="2.6" />
                <circle cx={xV(concA)} cy={yV(relRate0)} r="5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
              </>
            )}
            {(mode === '1' || mode === 'compare') && (
              <>
                <path d={makeRelPath(1)} fill="none" stroke="#10b981" strokeWidth="2.6" />
                <circle cx={xV(concA)} cy={yV(relRate1)} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
              </>
            )}
            {(mode === '2' || mode === 'compare') && (
              <>
                <path d={makeRelPath(2)} fill="none" stroke="#f59e0b" strokeWidth="2.6" />
                <circle cx={xV(concA)} cy={yV(relRate2)} r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
              </>
            )}
          </svg>
          <div className="ch4-svg-legend">
            <span><i className="dot-swatch" style={{ background: '#38bdf8' }} /> Orde 0 (Datar)</span>
            <span><i className="dot-swatch" style={{ background: '#10b981' }} /> Orde 1 (Linier)</span>
            <span><i className="dot-swatch" style={{ background: '#f59e0b' }} /> Orde 2 (Parabola)</span>
          </div>
        </div>

        {/* Grafik 2: Profil Peluruhan [A] vs Waktu t */}
        <div className="ch4-svg-panel dark">
          <div className="ch4-svg-header dark">
            <span>Grafik 2: Bentuk Kurva [A] Terhadap Waktu (t)</span>
            <span className="ch4-svg-badge dark">[A]₀ = 0,40 M</span>
          </div>
          <svg viewBox="0 0 400 200" className="ch4-svg-canvas" role="img" aria-label="Grafik peluruhan konsentrasi terhadap waktu untuk orde 0, 1, dan 2">
            {[0, 0.1, 0.2, 0.3, 0.4].map((c) => (
              <g key={c}>
                <line x1="46" y1={yC(c)} x2="380" y2={yC(c)} stroke="#1e293b" strokeWidth="1" />
                <text x="41" y={yC(c) + 3.5} textAnchor="end" fontSize="9.5" fill="#94a3b8">{formatNum(c, 1)}</text>
              </g>
            ))}
            <line x1="46" y1="20" x2="46" y2="170" stroke="#64748b" strokeWidth="1.5" />
            <line x1="46" y1="170" x2="385" y2="170" stroke="#64748b" strokeWidth="1.5" />
            {[0, 2, 4, 6, 8, 10].map((t) => (
              <text key={t} x={xT(t)} y="184" textAnchor="middle" fontSize="9.5" fill="#94a3b8">{t}</text>
            ))}
            <text x="214" y="197" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#cbd5e1">
              Waktu Reaksi t (detik)
            </text>

            {(mode === '0' || mode === 'compare') && (
              <path d={makeDecayPath(0)} fill="none" stroke="#38bdf8" strokeWidth="2.6" />
            )}
            {(mode === '1' || mode === 'compare') && (
              <path d={makeDecayPath(1)} fill="none" stroke="#10b981" strokeWidth="2.6" />
            )}
            {(mode === '2' || mode === 'compare') && (
              <path d={makeDecayPath(2)} fill="none" stroke="#f59e0b" strokeWidth="2.6" />
            )}
          </svg>
          <div className="ch4-svg-legend">
            <span>Orde 0: Lurus turun</span>
            <span>Orde 1: Eksponensial (t½ tetap)</span>
            <span>Orde 2: Awal curam, melandai lambat</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. SUBBAB 4.4: ANALISIS DATA EKSPERIMEN INTERAKTIF (3 KASUS NYATA)
// ============================================================================
interface TrialRow {
  trial: number;
  concA: number;
  concB: number;
  rate: number;
}

interface ExperimentCase {
  id: string;
  label: string;
  equation: string;
  temp: string;
  reactantA: string;
  reactantB: string;
  orderA: number;
  orderB: number;
  kValue: number;
  kUnit: string;
  trials: TrialRow[];
  pairA: [number, number]; // indeks (1-based) pasangan penentu orde A
  pairB: [number, number]; // indeks (1-based) pasangan penentu orde B
  pairBRequiresSub?: boolean;
  interpretation: string;
}

const EXPERIMENT_CASES: ExperimentCase[] = [
  {
    id: 'persulfate',
    label: 'Kasus A: S₂O₈²⁻ + I⁻',
    equation: 'S₂O₈²⁻(aq) + 3 I⁻(aq) → 2 SO₄²⁻(aq) + I₃⁻(aq)',
    temp: '25 °C',
    reactantA: 'S₂O₈²⁻',
    reactantB: 'I⁻',
    orderA: 1,
    orderB: 1,
    kValue: 0.08,
    kUnit: 'M⁻¹·s⁻¹',
    trials: [
      { trial: 1, concA: 0.04, concB: 0.04, rate: 1.28e-4 },
      { trial: 2, concA: 0.08, concB: 0.04, rate: 2.56e-4 },
      { trial: 3, concA: 0.08, concB: 0.08, rate: 5.12e-4 },
      { trial: 4, concA: 0.12, concB: 0.04, rate: 3.84e-4 },
    ],
    pairA: [1, 2],
    pairB: [2, 3],
    interpretation:
      'Meskipun koefisien I⁻ adalah 3, hasil eksperimen menunjukkan orde terhadap I⁻ adalah 1. Hukum laju v = k [S₂O₈²⁻][I⁻] berorde total 2.',
  },
  {
    id: 'acetone',
    label: 'Kasus B: Aseton + I₂ (Orde 0)',
    equation: 'CH₃COCH₃(aq) + I₂(aq) → CH₃COCH₂I(aq) + HI(aq)  (dalam H⁺ konstan)',
    temp: '25 °C',
    reactantA: 'CH₃COCH₃',
    reactantB: 'I₂',
    orderA: 1,
    orderB: 0,
    kValue: 2.5e-4,
    kUnit: 's⁻¹',
    trials: [
      { trial: 1, concA: 0.2, concB: 0.05, rate: 5.0e-5 },
      { trial: 2, concA: 0.2, concB: 0.15, rate: 5.0e-5 },
      { trial: 3, concA: 0.4, concB: 0.05, rate: 1.0e-4 },
      { trial: 4, concA: 0.6, concB: 0.1, rate: 1.5e-4 },
    ],
    pairA: [1, 3],
    pairB: [1, 2],
    interpretation:
      'Menarik! Menambah [I₂] tiga kali lipat (Perc. 1 → 2) tidak mengubah laju sama sekali, sehingga orde terhadap I₂ adalah 0. Iodin bereaksi pada tahap cepat setelah tahap lambat enolisasi aseton.',
  },
  {
    id: 'clo2',
    label: 'Kasus C: ClO₂ + OH⁻ (Substitusi)',
    equation: '2 ClO₂(aq) + 2 OH⁻(aq) → ClO₃⁻(aq) + ClO₂⁻(aq) + H₂O(l)',
    temp: '20 °C',
    reactantA: 'ClO₂',
    reactantB: 'OH⁻',
    orderA: 2,
    orderB: 1,
    kValue: 200,
    kUnit: 'M⁻²·s⁻¹',
    trials: [
      { trial: 1, concA: 0.02, concB: 0.03, rate: 2.4e-3 },
      { trial: 2, concA: 0.06, concB: 0.03, rate: 2.16e-2 },
      { trial: 3, concA: 0.04, concB: 0.06, rate: 1.92e-2 },
      { trial: 4, concA: 0.06, concB: 0.09, rate: 6.48e-2 },
    ],
    pairA: [1, 2],
    pairB: [1, 3],
    pairBRequiresSub: true,
    interpretation:
      'Pada Perc. 1 & 3 kedua konsentrasi berubah sekaligus; kita tetap bisa menentukan orde OH⁻ = 1 dengan mensubstitusikan orde ClO₂ = 2 ke persamaan rasio laju. Konsentrasi ClO₂ memberi dampak kuadratik.',
  },
];

export const ExperimentDataSolver: React.FC = () => {
  const [caseId, setCaseId] = useState<string>('persulfate');
  const [focusStep, setFocusStep] = useState<'orderA' | 'orderB' | 'calcK'>('orderA');
  const [predA, setPredA] = useState<number>(0.1);
  const [predB, setPredB] = useState<number>(0.1);

  const activeCase = EXPERIMENT_CASES.find((c) => c.id === caseId) || EXPERIMENT_CASES[0];

  const activePair =
    focusStep === 'orderA'
      ? activeCase.pairA
      : focusStep === 'orderB'
        ? activeCase.pairB
        : [1, 4];

  const tLow = activeCase.trials.find((t) => t.trial === activePair[0]) || activeCase.trials[0];
  const tHigh = activeCase.trials.find((t) => t.trial === activePair[1]) || activeCase.trials[1];

  const ratioA = tHigh.concA / tLow.concA;
  const ratioB = tHigh.concB / tLow.concB;
  const ratioV = tHigh.rate / tLow.rate;

  const predRate =
    activeCase.kValue *
    Math.pow(predA, activeCase.orderA) *
    Math.pow(predB, activeCase.orderB);

  // Plot scatter + kurva v vs [A] pada kondisi [B] = [B] pada trial 1
  const fixedB = activeCase.trials[0].concB;
  const maxConcAPlot = Math.max(...activeCase.trials.map((t) => t.concA)) * 1.15;
  const maxRatePlot =
    activeCase.kValue * Math.pow(maxConcAPlot, activeCase.orderA) * Math.pow(fixedB, activeCase.orderB) * 1.15;

  const xPlot = (c: number) => 56 + (c / maxConcAPlot) * 320;
  const yPlot = (r: number) => 165 - (r / Math.max(maxRatePlot, 1e-9)) * 135;

  const curvePathA = (() => {
    const pts: string[] = [];
    const safeMaxRate = Math.max(maxRatePlot, 1e-9);
    for (let i = 0; i <= 25; i++) {
      const c = (i / 25) * maxConcAPlot;
      const r = activeCase.kValue * Math.pow(c, activeCase.orderA) * Math.pow(fixedB, activeCase.orderB);
      const px = 56 + (c / maxConcAPlot) * 320;
      const py = 165 - (r / safeMaxRate) * 135;
      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  const trialsAtFixedB = activeCase.trials.filter((t) => Math.abs(t.concB - fixedB) < 1e-6);

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">LABORATORIUM ANALISIS DATA 4.4</span>
          <span className="activity-type">Penentuan Orde, Hukum Laju, Nilai k, &amp; Prediksi</span>
        </div>
        <h3 className="activity-title">Bedah Langkah Penentuan Hukum Laju dari Data Percobaan</h3>
        <p className="activity-desc">
          Pilih salah satu kasus eksperimen di bawah ini, telusuri perbandingan pasangan percobaan langkah demi langkah,
          amati plot grafiknya, lalu uji prediksi laju untuk kombinasi konsentrasi baru.
        </p>
      </div>

      {/* Pemilih Kasus */}
      <div className="stoich-reaction-picker">
        {EXPERIMENT_CASES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`btn-reaction-pick ${caseId === c.id ? 'active' : ''}`}
            onClick={() => {
              setCaseId(c.id);
              setFocusStep('orderA');
              setPredA(c.trials[0].concA);
              setPredB(c.trials[0].concB);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="method-rxn" style={{ fontSize: '0.86rem', marginBottom: '0.9rem' }}>
        <strong>Reaksi ({activeCase.temp}):</strong> {activeCase.equation}
      </div>

      {/* Tabel Data Percobaan */}
      <div className="lab-table-container">
        <table className="lab-data-table">
          <thead>
            <tr>
              <th>Perc.</th>
              <th>[{activeCase.reactantA}] awal (M)</th>
              <th>[{activeCase.reactantB}] awal (M)</th>
              <th>Laju Awal v (M·s⁻¹)</th>
              <th>Keterangan Sorotan</th>
            </tr>
          </thead>
          <tbody>
            {activeCase.trials.map((row) => {
              const isHighlighted = activePair.includes(row.trial);
              return (
                <tr key={row.trial} className={isHighlighted ? 'highlight-row' : ''}>
                  <td><strong>{row.trial}</strong></td>
                  <td>{formatNum(row.concA, 3)}</td>
                  <td>{formatNum(row.concB, 3)}</td>
                  <td><code>{formatSci(row.rate)}</code></td>
                  <td>
                    {isHighlighted ? (
                      <span className="ch4-chip secant">Sedang Dibandingkan</span>
                    ) : (
                      <span style={{ color: '#64748b' }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tombol Langkah Investigasi */}
      <div className="bab3-btn-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={`bab3-choice-btn ${focusStep === 'orderA' ? 'active' : ''}`}
          onClick={() => setFocusStep('orderA')}
        >
          Langkah 1: Orde {activeCase.reactantA} (Perc. {activeCase.pairA[0]} &amp; {activeCase.pairA[1]})
        </button>
        <button
          type="button"
          className={`bab3-choice-btn ${focusStep === 'orderB' ? 'active' : ''}`}
          onClick={() => setFocusStep('orderB')}
        >
          Langkah 2: Orde {activeCase.reactantB} (Perc. {activeCase.pairB[0]} &amp; {activeCase.pairB[1]})
        </button>
        <button
          type="button"
          className={`bab3-choice-btn ${focusStep === 'calcK' ? 'active' : ''}`}
          onClick={() => setFocusStep('calcK')}
        >
          Langkah 3: Hukum Laju &amp; Hitung k
        </button>
      </div>

      {/* Grid Hasil Analisis + Grafik + Prediksi */}
      <div className="anim-dual-display">
        <div className="calc-card-result">
          <span className="res-tag">HASIL ANALISIS SISTEMATIS</span>

          {focusStep === 'orderA' && (
            <div className="step-row">
              <span className="step-num">1</span>
              <div className="step-body">
                <strong>Menentukan Orde terhadap {activeCase.reactantA} (m):</strong>
                <code>
                  v_{tHigh.trial} / v_{tLow.trial} = ({formatNum(ratioA, 1)})ᵐ × ({formatNum(ratioB, 1)})ⁿ  ⇒  {formatNum(ratioV, 1)} = ({formatNum(ratioA, 1)})ᵐ  ⇒  m = {activeCase.orderA}
                </code>
                <span className="step-note" style={{ color: '#0369a1' }}>
                  Pada Perc. {tLow.trial} &amp; {tHigh.trial}, [{activeCase.reactantB}] dijaga tetap ({formatNum(tLow.concB, 3)} M).
                </span>
              </div>
            </div>
          )}

          {focusStep === 'orderB' && (
            <div className="step-row">
              <span className="step-num">2</span>
              <div className="step-body">
                <strong>Menentukan Orde terhadap {activeCase.reactantB} (n):</strong>
                {activeCase.pairBRequiresSub ? (
                  <code>
                    v_{tHigh.trial} / v_{tLow.trial} = ({formatNum(ratioA, 1)}){toSup(activeCase.orderA)} × ({formatNum(ratioB, 1)})ⁿ  ⇒  {formatNum(ratioV, 1)} = {formatNum(Math.pow(ratioA, activeCase.orderA), 1)} × ({formatNum(ratioB, 1)})ⁿ  ⇒  n = {activeCase.orderB}
                  </code>
                ) : (
                  <code>
                    v_{tHigh.trial} / v_{tLow.trial} = ({formatNum(ratioB, 1)})ⁿ  ⇒  {formatNum(ratioV, 1)} = ({formatNum(ratioB, 1)})ⁿ  ⇒  n = {activeCase.orderB}
                  </code>
                )}
                <span className="step-note" style={{ color: '#0369a1' }}>
                  {activeCase.pairBRequiresSub
                    ? `Kedua konsentrasi berubah pada Perc. ${tLow.trial} & ${tHigh.trial}, sehingga nilai m = ${activeCase.orderA} disubstitusikan langsung.`
                    : `Pada Perc. ${tLow.trial} & ${tHigh.trial}, [${activeCase.reactantA}] dijaga tetap (${formatNum(tLow.concA, 3)} M).`}
                </span>
              </div>
            </div>
          )}

          {focusStep === 'calcK' && (
            <div className="step-row">
              <span className="step-num">3</span>
              <div className="step-body">
                <strong>Hukum Laju, Orde Total, &amp; Nilai k (pakai Perc. 1):</strong>
                <code>
                  v = k [{activeCase.reactantA}]{toSup(activeCase.orderA)} [{activeCase.reactantB}]{toSup(activeCase.orderB)}  (Orde Total = {activeCase.orderA + activeCase.orderB})
                </code>
                <code style={{ marginTop: '0.35rem' }}>
                  k = {formatSci(activeCase.trials[0].rate)} / [({formatNum(activeCase.trials[0].concA, 3)}){toSup(activeCase.orderA)} × ({formatNum(activeCase.trials[0].concB, 3)}){toSup(activeCase.orderB)}] = {formatSci(activeCase.kValue)} {activeCase.kUnit}
                </code>
              </div>
            </div>
          )}

          <div className="step-final-box">
            <span className="final-label">Persamaan Hukum Laju:</span>
            <span className="final-value" style={{ fontSize: '1.02rem' }}>
              v = {formatSci(activeCase.kValue)} [{activeCase.reactantA}]{toSup(activeCase.orderA)} [{activeCase.reactantB}]{toSup(activeCase.orderB)}
            </span>
          </div>

          {/* Simulator Prediksi Laju Baru */}
          <div className="ch4-predict-box">
            <strong>Uji Prediksi Laju pada Konsentrasi Baru:</strong>
            <div className="ch4-predict-sliders">
              <label>
                [{activeCase.reactantA}]: <strong>{formatNum(predA, 3)} M</strong>
                <input
                  type="range"
                  min={activeCase.trials[0].concA}
                  max={Number((activeCase.trials[0].concA * 4).toFixed(3))}
                  step={Number((activeCase.trials[0].concA / 2).toFixed(3))}
                  value={predA}
                  onChange={(e) => setPredA(parseFloat(e.target.value))}
                />
              </label>
              <label>
                [{activeCase.reactantB}]: <strong>{formatNum(predB, 3)} M</strong>
                <input
                  type="range"
                  min={activeCase.trials[0].concB}
                  max={Number((activeCase.trials[0].concB * 4).toFixed(3))}
                  step={Number((activeCase.trials[0].concB / 2).toFixed(3))}
                  value={predB}
                  onChange={(e) => setPredB(parseFloat(e.target.value))}
                />
              </label>
            </div>
            <div className="ch4-predict-output">
              Prediksi Laju Awal: <code>v = {formatSci(predRate)} M·s⁻¹</code>
            </div>
          </div>
        </div>

        {/* Grafik Plot Data Eksperimen v vs [A] pada [B] konstan */}
        <div className="ch4-svg-panel dark">
          <div className="ch4-svg-header dark">
            <span>Grafik Eksperimen: v vs [{activeCase.reactantA}]</span>
            <span className="ch4-svg-badge dark">[{activeCase.reactantB}] = {formatNum(fixedB, 3)} M</span>
          </div>
          <svg viewBox="0 0 400 195" className="ch4-svg-canvas" role="img" aria-label="Grafik plot laju awal terhadap konsentrasi pereaksi A">
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const rVal = frac * maxRatePlot;
              return (
                <g key={frac}>
                  <line x1="56" y1={yPlot(rVal)} x2="378" y2={yPlot(rVal)} stroke="#1e293b" strokeWidth="1" />
                  <text x="51" y={yPlot(rVal) + 3.5} textAnchor="end" fontSize="8.5" fill="#94a3b8">
                    {frac === 0 ? '0' : rVal.toExponential(1).replace('.', ',')}
                  </text>
                </g>
              );
            })}
            <line x1="56" y1="22" x2="56" y2="165" stroke="#64748b" strokeWidth="1.5" />
            <line x1="56" y1="165" x2="382" y2="165" stroke="#64748b" strokeWidth="1.5" />

            <path d={curvePathA} fill="none" stroke="#38bdf8" strokeWidth="2.6" />

            {trialsAtFixedB.map((pt) => (
              <g key={pt.trial}>
                <circle cx={xPlot(pt.concA)} cy={yPlot(pt.rate)} r="5.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
                <text x={xPlot(pt.concA)} y={yPlot(pt.rate) - 9} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fde68a">
                  P{pt.trial}
                </text>
                <text x={xPlot(pt.concA)} y="179" textAnchor="middle" fontSize="9" fill="#94a3b8">
                  {formatNum(pt.concA, 2)}
                </text>
              </g>
            ))}

            <text x="218" y="192" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#cbd5e1">
              Konsentrasi [{activeCase.reactantA}] (M)
            </text>
          </svg>
          <p className="final-meaning-text" style={{ marginTop: '0.6rem', background: '#1e293b', color: '#e2e8f0', borderColor: '#334155' }}>
            💡 <strong>Kesimpulan Kasus:</strong> {activeCase.interpretation}
          </p>
        </div>
      </div>
    </div>
  );
};
