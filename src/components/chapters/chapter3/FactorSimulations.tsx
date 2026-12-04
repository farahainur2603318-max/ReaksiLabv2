/**
 * components/chapters/chapter3/FactorSimulations.tsx
 * Simulasi Interaktif Berbasis Kontrol Satu Variabel untuk Bab 3:
 * - 3.1 Konsentrasi: Mg(s) + 2 HCl(aq) -> MgCl₂(aq) + H₂(g) + Grafik V(H₂) vs t
 * - 3.2 Luas Permukaan: CaCO₃(s) + 2 HCl(aq) -> CaCl₂(aq) + H₂O(l) + CO₂(g) + Grafik Δm(CO₂) vs t
 * - 3.3 Suhu: Na₂S₂O₃(aq) + 2 HCl(aq) -> 2 NaCl(aq) + H₂O(l) + SO₂(g) + S(s) + Kurva Maxwell-Boltzmann
 * - 3.4 Katalis: 2 H₂O₂(aq) -> 2 H₂O(l) + O₂(g) + Diagram Profil Energi & Pergeseran Ambang Ea
 * - 3.5 Tekanan: 2 NO(g) + O₂(g) -> 2 NO₂(g) + Piston Silinder & Uji Kontrol Gas Inert He(g)
 */
import React, { useEffect, useRef, useState } from 'react';

interface ControlStripProps {
  items: string[];
}

const ControlVariablesStrip: React.FC<ControlStripProps> = ({ items }) => (
  <div className="bab3-control-strip">
    <span className="bab3-control-badge">🔒 VARIABEL KONTROL (DIJAGA TETAP)</span>
    <div className="bab3-control-pills">
      {items.map((item, idx) => (
        <span key={idx} className="bab3-control-pill">
          {item}
        </span>
      ))}
    </div>
  </div>
);

interface MovingDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'main' | 'inert' | 'hot';
}

interface GasBubble {
  x: number;
  y: number;
  vy: number;
  r: number;
  alpha: number;
}

// ============================================================================
// 1. SIMULASI 3.1: KONSENTRASI
// ============================================================================
export const ConcentrationSimulation: React.FC = () => {
  const [conc, setConc] = useState<0.5 | 1.0 | 2.0>(1.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [collisionRateLabel, setCollisionRateLabel] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<MovingDot[]>([]);
  const bubblesRef = useRef<GasBubble[]>([]);
  const hitWindowRef = useRef<number>(0);

  const particleCount = conc === 0.5 ? 12 : conc === 1.0 ? 24 : 48;
  const kEff = conc === 0.5 ? 0.04 : conc === 1.0 ? 0.08 : 0.16;
  const relRate = conc === 0.5 ? '1,0×' : conc === 1.0 ? '2,0×' : '4,0×';
  const timeHalf = conc === 0.5 ? '17,3 s' : conc === 1.0 ? '8,7 s' : '4,3 s';

  useEffect(() => {
    const w = 360;
    const h = 210;
    const speed = 1.65; // Tetap karena suhu konstan 25 °C
    dotsRef.current = Array.from({ length: particleCount }, () => {
      const ang = Math.random() * Math.PI * 2;
      return {
        x: 20 + Math.random() * (w - 40),
        y: 25 + Math.random() * (h - 65),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        r: 4.5,
        kind: 'main',
      };
    });
    bubblesRef.current = [];
    hitWindowRef.current = 0;
  }, [particleCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let frameTick = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;

      if (isPlaying) {
        dotsRef.current.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < d.r + 8 || d.x > w - d.r - 8) d.vx *= -1;
          if (d.y < d.r + 18) d.vy *= -1;
          // Menumbuk permukaan pita Mg di dasar bejana (y = h - 28)
          if (d.y >= h - 28 - d.r) {
            d.vy = -Math.abs(d.vy);
            if (d.x >= 55 && d.x <= w - 55) {
              hitWindowRef.current += 1;
              if (bubblesRef.current.length < 36 && Math.random() < 0.45) {
                bubblesRef.current.push({
                  x: d.x,
                  y: h - 30,
                  vy: -(0.9 + Math.random() * 0.8),
                  r: 2.5 + Math.random() * 2.5,
                  alpha: 0.9,
                });
              }
            }
          }
        });

        bubblesRef.current.forEach((b) => {
          b.y += b.vy;
          b.alpha -= 0.012;
        });
        bubblesRef.current = bubblesRef.current.filter((b) => b.y > 14 && b.alpha > 0.05);

        frameTick += 1;
        if (frameTick % 20 === 0) {
          setCollisionRateLabel(hitWindowRef.current * 3);
          hitWindowRef.current = 0;
        }
      }

      // Gambar latar bejana larutan
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Larutan HCl(aq)
      ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
      ctx.fillRect(8, 22, w - 16, h - 30);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, 22);
      ctx.lineTo(w - 8, 22);
      ctx.stroke();

      // Pita Magnesium Mg(s) tetap
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(55, h - 28, w - 110, 14);
      ctx.strokeStyle = '#e2e8f0';
      ctx.strokeRect(55, h - 28, w - 110, 14);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Pita Mg(s) — 0,040 g (Kontrol)', w / 2, h - 18);

      // Gelembung H2(g)
      bubblesRef.current.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${b.alpha})`;
        ctx.fill();
      });

      // Ion H+(aq)
      dotsRef.current.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#06b6d4';
        ctx.fill();
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, particleCount]);

  // Helper bikin path SVG V(t) = 40 * (1 - exp(-k * t))
  const buildCurvePath = (k: number) => {
    const pts: string[] = [];
    for (let t = 0; t <= 60; t += 2) {
      const v = 40 * (1 - Math.exp(-k * t));
      const x = 44 + (t / 60) * 276;
      const y = 175 - (v / 45) * 140;
      pts.push(`${t === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 3.1</span>
          <span className="activity-type">Kontrol Variabel: Konsentrasi HCl(aq)</span>
        </div>
        <h3 className="activity-title">Uji Pengaruh Konsentrasi terhadap Laju Pembentukan Gas H₂</h3>
        <p className="activity-desc">
          Ubah hanya <strong>[HCl]</strong> di bawah ini dan amati perubahan kerapatan ion H⁺(aq), frekuensi tumbukan ke pita Mg(s), serta kemiringan kurva volume gas H₂ terhadap waktu.
        </p>
      </div>

      <ControlVariablesStrip
        items={[
          'Massa pita Mg(s): 0,040 g',
          'Volume HCl(aq): 50,0 mL',
          'Suhu sistem: 25 °C (kelajuan ion tetap)',
        ]}
      />

      <div className="bab3-sim-controls">
        <div className="bab3-var-picker">
          <span className="bab3-picker-label">Pilih Konsentrasi HCl(aq) (Variabel Bebas):</span>
          <div className="bab3-btn-row">
            {([0.5, 1.0, 2.0] as const).map((c) => (
              <button
                key={c}
                type="button"
                className={`bab3-choice-btn ${conc === c ? 'active' : ''}`}
                onClick={() => setConc(c)}
              >
                {c.toFixed(1).replace('.', ',')} M
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn-anim-play"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? '⏸ Jeda Partikel' : '▶ Jalankan Partikel'}
        </button>
      </div>

      <div className="anim-dual-display">
        <div className="chamber-visual-card">
          <div className="chamber-header">
            <span className="chamber-label">BEJANA PARTIKEL (Mg + HCl {conc.toFixed(1).replace('.', ',')} M)</span>
            <span className="particle-count-pill">Ion H⁺: {particleCount} | Tumbukan: ~{collisionRateLabel}/s</span>
          </div>
          <canvas ref={canvasRef} width={360} height={210} className="bab3-canvas" />
          <div className="chamber-legend">
            <span className="legend-item"><span className="dot" style={{ background: '#06b6d4' }} /> Ion H⁺(aq) (kelajuan tetap)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#e2e8f0' }} /> Gelembung H₂(g)</span>
          </div>
        </div>

        <div className="graph-visual-card">
          <div className="graph-header">
            <span className="graph-label">GRAFIK VOLUME H₂(g) vs WAKTU</span>
            <span className="status-label">V_maks tetap 40 mL</span>
          </div>
          <svg viewBox="0 0 340 205" className="curve-graph-svg">
            <line x1="44" y1="20" x2="44" y2="175" stroke="#64748b" strokeWidth="1.8" />
            <line x1="44" y1="175" x2="324" y2="175" stroke="#64748b" strokeWidth="1.8" />
            {/* Garis asimtot V_maks = 40 mL */}
            <line x1="44" y1={175 - (40 / 45) * 140} x2="320" y2={175 - (40 / 45) * 140} stroke="#94a3b8" strokeDasharray="4,3" strokeWidth="1.2" />
            <text x="48" y="45" fill="#94a3b8" fontSize="9">Batas V_maks = 40 mL (Mg habis)</text>
            <text x="10" y="25" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">V H₂ (mL)</text>
            <text x="275" y="194" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">Waktu (s)</text>
            <text x="22" y="177" fill="#94a3b8" fontSize="8.5">0</text>
            <text x="16" y="116" fill="#94a3b8" fontSize="8.5">20</text>
            <text x="16" y="54" fill="#94a3b8" fontSize="8.5">40</text>
            <text x="42" y="188" fill="#94a3b8" fontSize="8.5">0</text>
            <text x="132" y="188" fill="#94a3b8" fontSize="8.5">20s</text>
            <text x="224" y="188" fill="#94a3b8" fontSize="8.5">40s</text>
            <text x="308" y="188" fill="#94a3b8" fontSize="8.5">60s</text>

            <path d={buildCurvePath(0.04)} fill="none" stroke={conc === 0.5 ? '#38bdf8' : 'rgba(148,163,184,0.35)'} strokeWidth={conc === 0.5 ? 3.2 : 1.5} strokeDasharray={conc === 0.5 ? undefined : '4,3'} />
            <path d={buildCurvePath(0.08)} fill="none" stroke={conc === 1.0 ? '#10b981' : 'rgba(148,163,184,0.35)'} strokeWidth={conc === 1.0 ? 3.2 : 1.5} strokeDasharray={conc === 1.0 ? undefined : '4,3'} />
            <path d={buildCurvePath(0.16)} fill="none" stroke={conc === 2.0 ? '#f59e0b' : 'rgba(148,163,184,0.35)'} strokeWidth={conc === 2.0 ? 3.2 : 1.5} strokeDasharray={conc === 2.0 ? undefined : '4,3'} />

            <text x="242" y={175 - (40 * (1 - Math.exp(-kEff * 45)) / 45) * 140 - 6} fill="#f8fafc" fontSize="9.5" fontWeight="bold">
              Aktif: {conc.toFixed(1).replace('.', ',')} M
            </text>
          </svg>
          <div className="graph-insights">
            <div className="insight-bullet">
              ⚡ <strong>Laju Awal Relatif:</strong> {relRate} • <strong>Waktu setengah reaksi (t½):</strong> {timeHalf}
            </div>
            <div className="insight-bullet">
              📌 <strong>Interpretasi Grafik:</strong> Kemiringan awal makin curam saat [HCl] naik, tetapi semua kurva bermuara di 40 mL karena massa pita Mg(s) tetap 0,040 g.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. SIMULASI 3.2: LUAS PERMUKAAN
// ============================================================================
export const SurfaceAreaSimulation: React.FC = () => {
  const [shape, setShape] = useState<'bongkahan' | 'butiran' | 'serbuk'>('butiran');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [contactHits, setContactHits] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<MovingDot[]>([]);
  const bubblesRef = useRef<GasBubble[]>([]);
  const hitCountRef = useRef<number>(0);

  // 36 unit kubus CaCO3 dengan sisi tetap 12px agar massa total selalu sama!
  const getSolidBlocks = (mode: 'bongkahan' | 'butiran' | 'serbuk') => {
    const blocks: { x: number; y: number; w: number; h: number }[] = [];
    if (mode === 'bongkahan') {
      // 1 blok besar 6x6 unit (72x72 px)
      blocks.push({ x: 144, y: 122, w: 72, h: 72 });
    } else if (mode === 'butiran') {
      // 4 blok sedang 3x3 unit (36x36 px) -> total luas = 4 * 9 = 36 unit sama!
      const xs = [44, 124, 204, 284];
      xs.forEach((bx) => blocks.push({ x: bx, y: 158, w: 36, h: 36 }));
    } else {
      // 36 partikel serbuk 1x1 unit (12x12 px) -> total luas = 36 * 1 = 36 unit sama!
      for (let i = 0; i < 36; i++) {
        const col = i % 12;
        const row = Math.floor(i / 12);
        blocks.push({
          x: 24 + col * 27,
          y: 112 + row * 28,
          w: 12,
          h: 12,
        });
      }
    }
    return blocks;
  };

  useEffect(() => {
    const w = 360;
    const h = 210;
    const speed = 1.75; // Tetap karena suhu dan [HCl] konstan!
    dotsRef.current = Array.from({ length: 22 }, () => {
      const ang = Math.random() * Math.PI * 2;
      return {
        x: 20 + Math.random() * (w - 40),
        y: 26 + Math.random() * (h - 115),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        r: 4.5,
        kind: 'main',
      };
    });
    bubblesRef.current = [];
    hitCountRef.current = 0;
  }, [shape]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const blocks = getSolidBlocks(shape);
    let rafId = 0;
    let tick = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;

      if (isPlaying) {
        dotsRef.current.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < d.r + 8 || d.x > w - d.r - 8) d.vx *= -1;
          if (d.y < d.r + 22 || d.y > h - d.r - 8) d.vy *= -1;

          for (const b of blocks) {
            if (
              d.x + d.r > b.x &&
              d.x - d.r < b.x + b.w &&
              d.y + d.r > b.y &&
              d.y - d.r < b.y + b.h
            ) {
              // Pantulan sederhana + catat tumbukan permukaan aktif
              d.vx *= -1;
              d.vy *= -1;
              d.x += d.vx * 1.5;
              d.y += d.vy * 1.5;
              hitCountRef.current += 1;
              if (bubblesRef.current.length < 32 && Math.random() < 0.55) {
                bubblesRef.current.push({
                  x: b.x + b.w / 2,
                  y: b.y,
                  vy: -(0.9 + Math.random() * 0.9),
                  r: 2.5 + Math.random() * 2,
                  alpha: 0.9,
                });
              }
              break;
            }
          }
        });

        bubblesRef.current.forEach((bu) => {
          bu.y += bu.vy;
          bu.alpha -= 0.015;
        });
        bubblesRef.current = bubblesRef.current.filter((bu) => bu.y > 14 && bu.alpha > 0.05);

        tick += 1;
        if (tick % 20 === 0) {
          setContactHits(hitCountRef.current * 3);
          hitCountRef.current = 0;
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(8, 22, w - 16, h - 30);

      // Gambar unit CaCO3 (jumlah luas bidang datar 36 unit selalu sama)
      blocks.forEach((b) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      });

      bubblesRef.current.forEach((bu) => {
        ctx.beginPath();
        ctx.arc(bu.x, bu.y, bu.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 224, 71, ${bu.alpha})`;
        ctx.fill();
      });

      dotsRef.current.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, shape]);

  const exposedRatio = shape === 'bongkahan' ? '1,0× (Minimal)' : shape === 'butiran' ? '2,4× (Sedang)' : '6,0× (Maksimal)';
  const kSurface = shape === 'bongkahan' ? 0.025 : shape === 'butiran' ? 0.06 : 0.15;

  const buildMassLossPath = (k: number) => {
    const pts: string[] = [];
    for (let t = 0; t <= 80; t += 2) {
      const m = 0.44 * (1 - Math.exp(-k * t));
      const x = 44 + (t / 80) * 276;
      const y = 175 - (m / 0.5) * 140;
      pts.push(`${t === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 3.2</span>
          <span className="activity-type">Kontrol Variabel: Bentuk Padatan CaCO₃(s)</span>
        </div>
        <h3 className="activity-title">Uji Luas Permukaan Bidang Sentuh (Massa CaCO₃ Tetap 1,00 g)</h3>
        <p className="activity-desc">
          Perhatikan bahwa jumlah total kotak kristal CaCO₃ (36 unit = 1,00 g) selalu sama di ketiga pilihan. Ubah bentuk padatan untuk mengamati pembukaan sisi kontak baru.
        </p>
      </div>

      <ControlVariablesStrip
        items={[
          'Massa CaCO₃(s): 1,00 g (0,010 mol)',
          'Larutan HCl(aq): 1,0 M (50,0 mL)',
          'Suhu sistem: 25 °C',
        ]}
      />

      <div className="bab3-sim-controls">
        <div className="bab3-var-picker">
          <span className="bab3-picker-label">Pilih Ukuran Partikel CaCO₃(s) (Variabel Bebas):</span>
          <div className="bab3-btn-row">
            <button
              type="button"
              className={`bab3-choice-btn ${shape === 'bongkahan' ? 'active' : ''}`}
              onClick={() => setShape('bongkahan')}
            >
              🪨 Bongkahan Besar
            </button>
            <button
              type="button"
              className={`bab3-choice-btn ${shape === 'butiran' ? 'active' : ''}`}
              onClick={() => setShape('butiran')}
            >
              🔹 Butiran Sedang
            </button>
            <button
              type="button"
              className={`bab3-choice-btn ${shape === 'serbuk' ? 'active' : ''}`}
              onClick={() => setShape('serbuk')}
            >
              ✨ Serbuk Halus
            </button>
          </div>
        </div>
        <button
          type="button"
          className="btn-anim-play"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? '⏸ Jeda Partikel' : '▶ Jalankan Partikel'}
        </button>
      </div>

      <div className="anim-dual-display">
        <div className="chamber-visual-card">
          <div className="chamber-header">
            <span className="chamber-label">KONTAK PADATAN–LARUTAN (36 UNIT KRISTAL)</span>
            <span className="particle-count-pill">Tumbukan Permukaan: ~{contactHits}/s</span>
          </div>
          <canvas ref={canvasRef} width={360} height={210} className="bab3-canvas" />
          <div className="chamber-legend">
            <span className="legend-item"><span className="dot" style={{ background: '#e2e8f0' }} /> CaCO₃(s) (massa sama)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#38bdf8' }} /> 22 Ion H⁺(aq)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#fde047' }} /> Gas CO₂(g)↑</span>
          </div>
        </div>

        <div className="graph-visual-card">
          <div className="graph-header">
            <span className="graph-label">GRAFIK MASSA CO₂ LEPAS vs WAKTU</span>
            <span className="status-label">Maksimum tetap 0,44 g</span>
          </div>
          <svg viewBox="0 0 340 205" className="curve-graph-svg">
            <line x1="44" y1="20" x2="44" y2="175" stroke="#64748b" strokeWidth="1.8" />
            <line x1="44" y1="175" x2="324" y2="175" stroke="#64748b" strokeWidth="1.8" />
            <line x1="44" y1={175 - (0.44 / 0.5) * 140} x2="320" y2={175 - (0.44 / 0.5) * 140} stroke="#94a3b8" strokeDasharray="4,3" strokeWidth="1.2" />
            <text x="50" y="45" fill="#94a3b8" fontSize="9">Asimtot = 0,44 g CO₂ (0,010 mol)</text>
            <text x="10" y="25" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">m CO₂ (g)</text>
            <text x="275" y="194" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">Waktu (s)</text>
            <text x="20" y="177" fill="#94a3b8" fontSize="8.5">0,00</text>
            <text x="20" y="116" fill="#94a3b8" fontSize="8.5">0,22</text>
            <text x="20" y="54" fill="#94a3b8" fontSize="8.5">0,44</text>
            <text x="42" y="188" fill="#94a3b8" fontSize="8.5">0</text>
            <text x="176" y="188" fill="#94a3b8" fontSize="8.5">40s</text>
            <text x="308" y="188" fill="#94a3b8" fontSize="8.5">80s</text>

            <path d={buildMassLossPath(0.025)} fill="none" stroke={shape === 'bongkahan' ? '#f87171' : 'rgba(148,163,184,0.35)'} strokeWidth={shape === 'bongkahan' ? 3.2 : 1.5} strokeDasharray={shape === 'bongkahan' ? undefined : '4,3'} />
            <path d={buildMassLossPath(0.06)} fill="none" stroke={shape === 'butiran' ? '#38bdf8' : 'rgba(148,163,184,0.35)'} strokeWidth={shape === 'butiran' ? 3.2 : 1.5} strokeDasharray={shape === 'butiran' ? undefined : '4,3'} />
            <path d={buildMassLossPath(0.15)} fill="none" stroke={shape === 'serbuk' ? '#10b981' : 'rgba(148,163,184,0.35)'} strokeWidth={shape === 'serbuk' ? 3.2 : 1.5} strokeDasharray={shape === 'serbuk' ? undefined : '4,3'} />

            <text x="205" y={175 - (0.44 * (1 - Math.exp(-kSurface * 50)) / 0.5) * 140 - 6} fill="#f8fafc" fontSize="9.5" fontWeight="bold">
              Bidang sentuh: {exposedRatio}
            </text>
          </svg>
          <div className="graph-insights">
            <div className="insight-bullet">
              🧱 <strong>Luas Bidang Sentuh Terbuka:</strong> {exposedRatio}
            </div>
            <div className="insight-bullet">
              📌 <strong>Interpretasi Grafik:</strong> Serbuk halus bereaksi jauh lebih cepat di awal, tetapi hasil akhir CO₂ tetap 0,44 g karena massa awal CaCO₃(s) sama-sama 1,00 g.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. SIMULASI 3.3: SUHU & KURVA MAXWELL-BOLTZMANN
// ============================================================================
export const TemperatureSimulation: React.FC = () => {
  const [tempC, setTempC] = useState<25 | 35 | 45 | 55>(35);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<MovingDot[]>([]);

  const tempK = tempC + 273.15;
  // Arrhenius dengan Ea = 52 kJ/mol terhadap T_ref = 298.15 K
  const relRate = Math.exp((52000 / 8.314) * (1 / 298.15 - 1 / tempK));
  const timeSec = Math.round((64 / relRate) * 10) / 10;
  const speedRatio = Math.sqrt(tempK / 298.15);

  // Jumlah partikel tetap 24; jumlah partikel berenergi tinggi (E >= Ea) meningkat tajam
  const hotCount = tempC === 25 ? 2 : tempC === 35 ? 4 : tempC === 45 ? 8 : 13;

  useEffect(() => {
    const w = 360;
    const h = 210;
    const baseSpeed = 1.45 * speedRatio;
    dotsRef.current = Array.from({ length: 24 }, (_, idx) => {
      const ang = Math.random() * Math.PI * 2;
      const isHot = idx < hotCount;
      const v = isHot ? baseSpeed * 1.45 : baseSpeed * 0.85;
      return {
        x: 18 + Math.random() * (w - 36),
        y: 26 + Math.random() * (h - 44),
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        r: 5.5,
        kind: isHot ? 'hot' : 'main',
      };
    });
  }, [tempC, hotCount, speedRatio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (isPlaying) {
        dotsRef.current.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < d.r + 8 || d.x > w - d.r - 8) d.vx *= -1;
          if (d.y < d.r + 20 || d.y > h - d.r - 8) d.vy *= -1;
        });
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
      ctx.fillRect(8, 18, w - 16, h - 26);

      dotsRef.current.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        if (d.kind === 'hot') {
          ctx.fillStyle = '#f97316';
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
        }
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, tempC]);

  // Kurva Maxwell-Boltzmann ternormalisasi: f(E) = 2/sqrt(pi) * a^(-1.5) * sqrt(E) * exp(-E/a)
  // a meningkat seiring T sehingga luas total tetap 1 (puncak turun & bergeser ke kanan), garis Ea tetap di E = 52
  const getThermalScale = (t: number) => 15 + (t - 25) * 0.42;

  const buildMBData = (t: number) => {
    const a = getThermalScale(t);
    const norm = (2 / Math.sqrt(Math.PI)) * Math.pow(a, -1.5);
    const pts: { x: number; y: number; e: number }[] = [];
    for (let e = 0; e <= 100; e += 2) {
      const f = norm * Math.sqrt(e) * Math.exp(-e / a);
      const x = 38 + (e / 100) * 284;
      const y = 172 - f * 4100;
      pts.push({ x, y, e });
    }
    return pts;
  };

  const toLinePath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const buildShadedArea = (pts: { x: number; y: number; e: number }[], eaThresh: number) => {
    const tail = pts.filter((p) => p.e >= eaThresh);
    if (tail.length === 0) return '';
    const line = tail.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const last = tail[tail.length - 1];
    const first = tail[0];
    return `${line} L ${last.x.toFixed(1)} 172 L ${first.x.toFixed(1)} 172 Z`;
  };

  const eaX = 38 + (52 / 100) * 284;
  const activeMB = buildMBData(tempC);
  const refMB = buildMBData(25);

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 3.3</span>
          <span className="activity-type">Kontrol Variabel: Suhu Campuran (°C / K)</span>
        </div>
        <h3 className="activity-title">Uji Pengaruh Suhu terhadap Distribusi Energi Maxwell–Boltzmann</h3>
        <p className="activity-desc">
          Amati bahwa jumlah partikel selalu tetap (konsentrasi konstan) dan garis <strong>Ea tidak bergerak</strong>, namun menaikkan suhu menggeser kurva distribusi energi ke kanan sehingga fraksi partikel dengan <em>E ≥ Ea</em> melonjak tajam.
        </p>
      </div>

      <ControlVariablesStrip
        items={[
          '25,0 mL Na₂S₂O₃(aq) 0,10 M',
          '25,0 mL HCl(aq) 1,0 M',
          'Energi aktivasi Ea = 52 kJ/mol (konstan)',
        ]}
      />

      <div className="bab3-sim-controls">
        <div className="bab3-var-picker">
          <span className="bab3-picker-label">Pilih Suhu Sistem (Variabel Bebas):</span>
          <div className="bab3-btn-row">
            {([25, 35, 45, 55] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`bab3-choice-btn ${tempC === t ? 'active' : ''}`}
                onClick={() => setTempC(t)}
              >
                {t} °C ({t + 273} K)
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn-anim-play"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? '⏸ Jeda Partikel' : '▶ Jalankan Partikel'}
        </button>
      </div>

      <div className="anim-dual-display">
        <div className="chamber-visual-card">
          <div className="chamber-header">
            <span className="chamber-label">GERAK PARTIKEL (T = {tempC} °C / {Math.round(tempK)} K)</span>
            <span className="particle-count-pill">Partikel E ≥ Ea: {hotCount}/24</span>
          </div>
          <canvas ref={canvasRef} width={360} height={210} className="bab3-canvas" />
          <div className="chamber-legend">
            <span className="legend-item"><span className="dot" style={{ background: '#38bdf8' }} /> Energi &lt; Ea</span>
            <span className="legend-item"><span className="dot" style={{ background: '#f97316' }} /> Energi ≥ Ea (siap bereaksi)</span>
          </div>
        </div>

        <div className="graph-visual-card">
          <div className="graph-header">
            <span className="graph-label">DISTRIBUSI ENERGI MAXWELL–BOLTZMANN</span>
            <span className="status-label">Waktu t = {timeSec} s ({relRate.toFixed(1).replace('.', ',')}×)</span>
          </div>
          <svg viewBox="0 0 340 205" className="curve-graph-svg">
            <line x1="38" y1="20" x2="38" y2="172" stroke="#64748b" strokeWidth="1.8" />
            <line x1="38" y1="172" x2="324" y2="172" stroke="#64748b" strokeWidth="1.8" />
            <text x="12" y="22" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">Fraksi Molekul</text>
            <text x="235" y="192" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">Energi Kinetik (E) →</text>

            {/* Arsiran area E >= Ea */}
            <path d={buildShadedArea(activeMB, 52)} fill="rgba(249, 115, 22, 0.35)" />

            {/* Kurva acuan 25 °C */}
            {tempC !== 25 && (
              <path d={toLinePath(refMB)} fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="1.6" strokeDasharray="4,3" />
            )}

            {/* Kurva aktif */}
            <path d={toLinePath(activeMB)} fill="none" stroke="#f97316" strokeWidth="3" />

            {/* Garis Ea Tetap */}
            <line x1={eaX} y1="26" x2={eaX} y2="172" stroke="#fde047" strokeWidth="2" strokeDasharray="4,3" />
            <text x={eaX + 4} y="38" fill="#fde047" fontSize="9.5" fontWeight="bold">Ea (Tetap!)</text>
            <text x={eaX + 6} y="158" fill="#fed7aa" fontSize="8.8" fontWeight="bold">E ≥ Ea</text>
          </svg>
          <div className="graph-insights">
            <div className="insight-bullet">
              🌡️ <strong>Waktu Kekeruhan Tanda Silang:</strong> {timeSec} detik • <strong>Laju Relatif:</strong> {relRate.toFixed(1).replace('.', ',')}× (vs 25 °C)
            </div>
            <div className="insight-bullet">
              📌 <strong>Fakta Kinetika:</strong> Luas total di bawah kurva tetap 100%, namun bagian arsir oranye (<em>E ≥ Ea</em>) membesar tajam saat suhu naik.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. SIMULASI 3.4: KATALIS & PROFIL ENERGI + PERGESERAN AMBANG Ea
// ============================================================================
export const CatalystSimulation: React.FC = () => {
  const [hasCatalyst, setHasCatalyst] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [o2Count, setO2Count] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<MovingDot[]>([]);
  const bubblesRef = useRef<GasBubble[]>([]);
  const countRef = useRef<number>(0);

  useEffect(() => {
    const w = 360;
    const h = 210;
    const speed = 1.6; // Tetap karena suhu konstan 25 °C!
    dotsRef.current = Array.from({ length: 24 }, () => {
      const ang = Math.random() * Math.PI * 2;
      return {
        x: 18 + Math.random() * (w - 36),
        y: 26 + Math.random() * (h - 65),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        r: 5,
        kind: 'main',
      };
    });
    bubblesRef.current = [];
    countRef.current = 0;
  }, [hasCatalyst]);

  const handleSelectCatalyst = (nextVal: boolean) => {
    setHasCatalyst(nextVal);
    setO2Count(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;

      if (isPlaying) {
        dotsRef.current.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < d.r + 8 || d.x > w - d.r - 8) d.vx *= -1;
          if (d.y < d.r + 22) d.vy *= -1;

          if (d.y >= h - 32 - d.r) {
            d.vy = -Math.abs(d.vy);
            // Bila ada katalis MnO2 di dasar wadah, tumbukan ke situs aktif cepat membentuk O2
            const prob = hasCatalyst ? 0.55 : 0.03;
            if (Math.random() < prob) {
              countRef.current += 1;
              if (bubblesRef.current.length < 35) {
                bubblesRef.current.push({
                  x: d.x,
                  y: h - 34,
                  vy: -(1.0 + Math.random() * 0.9),
                  r: 2.8 + Math.random() * 2,
                  alpha: 0.95,
                });
              }
            }
          }
        });

        bubblesRef.current.forEach((b) => {
          b.y += b.vy;
          b.alpha -= 0.014;
        });
        bubblesRef.current = bubblesRef.current.filter((b) => b.y > 14 && b.alpha > 0.05);

        tick += 1;
        if (tick % 20 === 0) {
          setO2Count(countRef.current);
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
      ctx.fillRect(8, 22, w - 16, h - 30);

      // Katalis MnO2(s) tetap utuh di dasar
      if (hasCatalyst) {
        for (let i = 0; i < 8; i++) {
          const sx = 38 + i * 40;
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.roundRect(sx, h - 30, 26, 14, 4);
          ctx.fill();
        }
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Situs Aktif Katalis MnO₂(s) — Tetap Utuh', w / 2, h - 6);
      }

      bubblesRef.current.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(110, 231, 183, ${b.alpha})`;
        ctx.fill();
      });

      dotsRef.current.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, hasCatalyst]);

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 3.4</span>
          <span className="activity-type">Kontrol Variabel: Keberadaan Katalis MnO₂(s)</span>
        </div>
        <h3 className="activity-title">Uji Peran Katalis: Jalur Alternatif, Ea Lebih Rendah, dan ΔH Tetap</h3>
        <p className="activity-desc">
          Bandingkan kondisi tanpa katalis dan dengan katalis MnO₂(s) pada suhu konstan 25 °C. Perhatikan bahwa katalis menurunkan bukit <strong>Ea</strong> melalui jalur multi-tahap (intermediet), namun energi reaktan, produk, dan <strong>ΔH</strong> tidak bergeser sedikit pun.
        </p>
      </div>

      <ControlVariablesStrip
        items={[
          'Larutan H₂O₂(aq): 3% (50,0 mL)',
          'Suhu sistem: 25 °C (kurva energi tetap)',
          'Tekanan: 1,0 atm',
        ]}
      />

      <div className="bab3-sim-controls">
        <div className="bab3-var-picker">
          <span className="bab3-picker-label">Pilih Kondisi Katalis (Variabel Bebas):</span>
          <div className="bab3-btn-row">
            <button
              type="button"
              className={`bab3-choice-btn ${!hasCatalyst ? 'active' : ''}`}
              onClick={() => handleSelectCatalyst(false)}
            >
              Tanpa Katalis (Ea = 75 kJ/mol)
            </button>
            <button
              type="button"
              className={`bab3-choice-btn ${hasCatalyst ? 'active' : ''}`}
              onClick={() => handleSelectCatalyst(true)}
            >
              ⚡ Dengan Katalis MnO₂(s) (Ea = 49 kJ/mol)
            </button>
          </div>
        </div>
        <button
          type="button"
          className="btn-anim-play"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? '⏸ Jeda Partikel' : '▶ Jalankan Partikel'}
        </button>
      </div>

      <div className="anim-dual-display">
        <div className="chamber-visual-card">
          <div className="chamber-header">
            <span className="chamber-label">DEKOMPOSISI H₂O₂(aq) (T = 25 °C TETAP)</span>
            <span className="particle-count-pill">Gelembung O₂ Terbentuk: {o2Count}</span>
          </div>
          <canvas ref={canvasRef} width={360} height={210} className="bab3-canvas" />
          <div className="chamber-legend">
            <span className="legend-item"><span className="dot" style={{ background: '#38bdf8' }} /> Molekul H₂O₂(aq)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#f59e0b' }} /> Katalis MnO₂(s)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#6ee7b7' }} /> Gas O₂(g)↑</span>
          </div>
        </div>

        <div className="graph-visual-card">
          <div className="graph-header">
            <span className="graph-label">DIAGRAM PROFIL ENERGI POTENSIAL</span>
            <span className="status-label">ΔH = −196 kJ/mol (TETAP)</span>
          </div>
          <svg viewBox="0 0 340 205" className="curve-graph-svg">
            <line x1="40" y1="16" x2="40" y2="180" stroke="#64748b" strokeWidth="1.8" />
            <line x1="40" y1="180" x2="324" y2="180" stroke="#64748b" strokeWidth="1.8" />
            <text x="45" y="16" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">Energi Potensial (kJ/mol) ↑</text>
            <text x="218" y="196" fill="#cbd5e1" fontSize="9" fontWeight="bold">Koordinat Reaksi →</text>

            {/* Garis dasar Reaktan (y=105) & Produk (y=158) */}
            <line x1="48" y1="105" x2="260" y2="105" stroke="#475569" strokeDasharray="3,3" strokeWidth="1.2" />
            <line x1="230" y1="158" x2="318" y2="158" stroke="#475569" strokeDasharray="3,3" strokeWidth="1.2" />
            <text x="46" y="98" fill="#93c5fd" fontSize="9" fontWeight="bold">2 H₂O₂(aq)</text>
            <text x="242" y="171" fill="#6ee7b7" fontSize="9" fontWeight="bold">2 H₂O(l) + O₂(g)</text>

            {/* Kurva Tanpa Katalis (1 puncak tinggi y=30) */}
            <path
              d="M 48 105 L 92 105 C 132 105, 148 30, 178 30 C 208 30, 224 158, 260 158 L 315 158"
              fill="none"
              stroke={!hasCatalyst ? '#f87171' : 'rgba(248, 113, 113, 0.45)'}
              strokeWidth={!hasCatalyst ? 3.2 : 1.8}
              strokeDasharray={hasCatalyst ? '5,3' : undefined}
            />
            <text x="178" y="24" fill="#fca5a5" fontSize="8.8" textAnchor="middle" fontWeight="bold">
              Tanpa Katalis: Ea = 75 kJ/mol
            </text>

            {/* Kurva Dengan Katalis (2 puncak lebih rendah y=60 & y=74 melewati intermediet y=84) */}
            {hasCatalyst && (
              <>
                <path
                  d="M 48 105 L 92 105 C 115 105, 128 60, 148 60 C 163 60, 168 84, 178 84 C 190 84, 198 70, 210 70 C 228 70, 238 158, 260 158 L 315 158"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3.2"
                />
                <text x="148" y="53" fill="#6ee7b7" fontSize="8.8" textAnchor="middle" fontWeight="bold">
                  Ea,katalis = 49 kJ/mol
                </text>
              </>
            )}

            {/* Panah ΔH tetap */}
            <line x1="286" y1="105" x2="286" y2="155" stroke="#38bdf8" strokeWidth="2" />
            <polygon points="286,158 282,150 290,150" fill="#38bdf8" />
            <text x="291" y="133" fill="#7dd3fc" fontSize="8.8" fontWeight="bold">ΔH = −196</text>
          </svg>
          <div className="graph-insights">
            <div className="insight-bullet">
              ⚡ <strong>Efek Katalis:</strong> Ambang <em>Ea</em> turun dari 75 menjadi 49 kJ/mol → jauh lebih banyak molekul H₂O₂ pada 25 °C melampaui ambang!
            </div>
            <div className="insight-bullet">
              📌 <strong>Termodinamika Tetap:</strong> Kedua jalur berawal dan berakhir di tingkat energi yang sama (<span className="formula-nowrap">ΔH = −196 kJ/mol</span> tidak berubah).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. SIMULASI 3.5: TEKANAN & UJI KONTROL GAS INERT
// ============================================================================
export const PressureSimulation: React.FC = () => {
  const [mode, setMode] = useState<'v4' | 'v2' | 'v1' | 'inert'>('v2');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [gasHits, setGasHits] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<MovingDot[]>([]);
  const hitCountRef = useRef<number>(0);

  // Tinggi piston di dalam silinder (bottom = 196)
  const pistonY = mode === 'v4' || mode === 'inert' ? 24 : mode === 'v2' ? 110 : 153;
  const volumeLabel = mode === 'v4' || mode === 'inert' ? '4,0 L' : mode === 'v2' ? '2,0 L' : '1,0 L';
  const partialPLabel = mode === 'v4' || mode === 'inert' ? '1,0 atm' : mode === 'v2' ? '2,0 atm' : '4,0 atm';
  const totalPLabel = mode === 'v4' ? '1,0 atm' : mode === 'v2' || mode === 'inert' ? '2,0 atm' : '4,0 atm';
  const relCollision = mode === 'v4' ? '1,0×' : mode === 'v2' ? '4,0×' : mode === 'v1' ? '16,0×' : '1,0× (Tetap!)';

  useEffect(() => {
    const w = 360;
    const bottom = 196;
    const usableH = Math.max(24, bottom - pistonY - 14);
    const speed = 1.85; // Tetap karena T = 300 K konstan!
    const reactants: MovingDot[] = Array.from({ length: 18 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      return {
        x: 24 + Math.random() * (w - 48),
        y: pistonY + 12 + Math.random() * (usableH - 8),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        r: i < 12 ? 5 : 6,
        kind: i < 12 ? 'main' : 'hot', // main = NO, hot = O2
      };
    });

    if (mode === 'inert') {
      const heAtoms: MovingDot[] = Array.from({ length: 18 }, () => {
        const ang = Math.random() * Math.PI * 2;
        return {
          x: 24 + Math.random() * (w - 48),
          y: pistonY + 12 + Math.random() * (usableH - 8),
          vx: Math.cos(ang) * (speed * 1.2),
          vy: Math.sin(ang) * (speed * 1.2),
          r: 4,
          kind: 'inert',
        };
      });
      dotsRef.current = [...reactants, ...heAtoms];
    } else {
      dotsRef.current = reactants;
    }
    hitCountRef.current = 0;
  }, [mode, pistonY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const wallL = 20;
      const wallR = w - 20;
      const bottomY = 196;
      const topLimit = pistonY + 10;

      if (isPlaying) {
        const arr = dotsRef.current;
        arr.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < wallL + d.r) {
            d.x = wallL + d.r;
            d.vx = Math.abs(d.vx);
          } else if (d.x > wallR - d.r) {
            d.x = wallR - d.r;
            d.vx = -Math.abs(d.vx);
          }
          if (d.y < topLimit + d.r) {
            d.y = topLimit + d.r;
            d.vy = Math.abs(d.vy);
          } else if (d.y > bottomY - d.r) {
            d.y = bottomY - d.r;
            d.vy = -Math.abs(d.vy);
          }
        });

        // Hitung tumbukan spesifik antar-pereaksi (NO <-> O2)
        for (let i = 0; i < arr.length; i++) {
          if (arr[i].kind === 'inert') continue;
          for (let j = i + 1; j < arr.length; j++) {
            if (arr[j].kind === 'inert') continue;
            if (arr[i].kind === arr[j].kind) continue;
            const dx = arr[i].x - arr[j].x;
            const dy = arr[i].y - arr[j].y;
            const minD = arr[i].r + arr[j].r;
            if (dx * dx + dy * dy <= minD * minD) {
              hitCountRef.current += 1;
            }
          }
        }

        tick += 1;
        if (tick % 20 === 0) {
          setGasHits(hitCountRef.current);
          hitCountRef.current = 0;
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Dinding silinder
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.strokeRect(wallL, 12, wallR - wallL, bottomY - 12);

      // Ruang gas terkompresi
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(wallL + 2, pistonY + 10, wallR - wallL - 4, bottomY - (pistonY + 10));

      // Batang & kepala piston
      ctx.fillStyle = '#475569';
      ctx.fillRect(w / 2 - 8, 0, 16, pistonY);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wallL + 2, pistonY, wallR - wallL - 4, 10);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(wallL + 2, pistonY, wallR - wallL - 4, 10);

      // Partikel gas
      dotsRef.current.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        if (d.kind === 'main') {
          ctx.fillStyle = '#38bdf8'; // NO
        } else if (d.kind === 'hot') {
          ctx.fillStyle = '#ef4444'; // O2
        } else {
          ctx.fillStyle = '#94a3b8'; // He inert
        }
        ctx.fill();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, pistonY]);

  const bars = [
    { key: 'v4', label: 'V = 4,0 L', pTotal: 1, pPart: 1, freq: 1 },
    { key: 'v2', label: 'V = 2,0 L', pTotal: 2, pPart: 2, freq: 4 },
    { key: 'v1', label: 'V = 1,0 L', pTotal: 4, pPart: 4, freq: 16 },
    { key: 'inert', label: '4 L + He', pTotal: 2, pPart: 1, freq: 1 },
  ] as const;

  return (
    <div className="interactive-activity-box">
      <div className="activity-box-header">
        <div className="activity-badge-group">
          <span className="activity-pill">SIMULASI INTERAKTIF 3.5</span>
          <span className="activity-type">Kontrol Variabel: Tekanan Sistem Gas 2 NO(g) + O₂(g) → 2 NO₂(g)</span>
        </div>
        <h3 className="activity-title">Uji Kompresi Piston vs Penambahan Gas Inert He(g)</h3>
        <p className="activity-desc">
          Bandingkan kenaikan tekanan akibat <strong>memperkecil volume piston</strong> dengan kenaikan tekanan akibat <strong>menambah gas inert He(g) pada volume tetap</strong>.
        </p>
      </div>

      <ControlVariablesStrip
        items={[
          'Jumlah mol gas NO & O₂ tetap (18 molekul model)',
          'Suhu sistem: 300 K (27 °C) tetap',
          'Tidak ada katalis tambahan',
        ]}
      />

      <div className="bab3-sim-controls">
        <div className="bab3-var-picker">
          <span className="bab3-picker-label">Pilih Kondisi Wadah &amp; Tekanan (Variabel Bebas):</span>
          <div className="bab3-btn-row">
            <button type="button" className={`bab3-choice-btn ${mode === 'v4' ? 'active' : ''}`} onClick={() => setMode('v4')}>
              V = 4,0 L (1,0 atm)
            </button>
            <button type="button" className={`bab3-choice-btn ${mode === 'v2' ? 'active' : ''}`} onClick={() => setMode('v2')}>
              V = 2,0 L (2,0 atm)
            </button>
            <button type="button" className={`bab3-choice-btn ${mode === 'v1' ? 'active' : ''}`} onClick={() => setMode('v1')}>
              V = 1,0 L (4,0 atm)
            </button>
            <button type="button" className={`bab3-choice-btn ${mode === 'inert' ? 'active' : ''}`} onClick={() => setMode('inert')}>
              🛡️ V = 4,0 L + Gas Inert He (P_total 2,0 atm)
            </button>
          </div>
        </div>
        <button
          type="button"
          className="btn-anim-play"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? '⏸ Jeda Partikel' : '▶ Jalankan Partikel'}
        </button>
      </div>

      <div className="anim-dual-display">
        <div className="chamber-visual-card">
          <div className="chamber-header">
            <span className="chamber-label">SILINDER PISTON ({volumeLabel} | P_total = {totalPLabel})</span>
            <span className="particle-count-pill">Tumbukan NO–O₂: {gasHits}/interval</span>
          </div>
          <canvas ref={canvasRef} width={360} height={210} className="bab3-canvas" />
          <div className="chamber-legend">
            <span className="legend-item"><span className="dot" style={{ background: '#38bdf8' }} /> NO(g)</span>
            <span className="legend-item"><span className="dot" style={{ background: '#ef4444' }} /> O₂(g)</span>
            {mode === 'inert' && <span className="legend-item"><span className="dot" style={{ background: '#94a3b8' }} /> He(g) inert</span>}
          </div>
        </div>

        <div className="graph-visual-card">
          <div className="graph-header">
            <span className="graph-label">GRAFIK TEKANAN PARSIAL vs FREKUENSI TUMBUKAN</span>
            <span className="status-label">P_reaktan: {partialPLabel} • Relatif: {relCollision}</span>
          </div>
          <svg viewBox="0 0 340 205" className="curve-graph-svg">
            <line x1="40" y1="18" x2="40" y2="170" stroke="#64748b" strokeWidth="1.8" />
            <line x1="40" y1="170" x2="324" y2="170" stroke="#64748b" strokeWidth="1.8" />
            <text x="12" y="20" fill="#cbd5e1" fontSize="9" fontWeight="bold">Frekuensi Relatif (×)</text>
            <text x="20" y="172" fill="#94a3b8" fontSize="8.5">0</text>
            <text x="20" y="100" fill="#94a3b8" fontSize="8.5">8×</text>
            <text x="15" y="34" fill="#94a3b8" fontSize="8.5">16×</text>

            {bars.map((b, idx) => {
              const bx = 60 + idx * 66;
              const barH = (b.freq / 16) * 135;
              const isActive = b.key === mode;
              return (
                <g key={b.key}>
                  <rect
                    x={bx}
                    y={170 - barH}
                    width="36"
                    height={barH}
                    rx="4"
                    fill={isActive ? '#f59e0b' : '#334155'}
                    stroke={isActive ? '#fde047' : '#475569'}
                    strokeWidth="1.5"
                  />
                  <text x={bx + 18} y={170 - barH - 6} fill={isActive ? '#fde047' : '#cbd5e1'} fontSize="9.5" textAnchor="middle" fontWeight="bold">
                    {b.freq}×
                  </text>
                  <text x={bx + 18} y="185" fill={isActive ? '#f8fafc' : '#94a3b8'} fontSize="8.5" textAnchor="middle" fontWeight="bold">
                    {b.label}
                  </text>
                  <text x={bx + 18} y="197" fill="#64748b" fontSize="7.5" textAnchor="middle">
                    P_r={b.pPart} atm
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="graph-insights">
            <div className="insight-bullet">
              💨 <strong>Tekanan Parsial Pereaksi:</strong> {partialPLabel} • <strong>Frekuensi Tumbukan NO–O₂:</strong> {relCollision}
            </div>
            <div className="insight-bullet">
              📌 <strong>Kesimpulan Kritis:</strong> Menambah gas inert He(g) pada volume tetap menaikkan <span className="formula-nowrap">P_total</span> ke 2,0 atm, namun konsentrasi (<span className="formula-nowrap">M = n/V</span>) dan <span className="formula-nowrap">P_parsial</span> pereaksi tetap 1,0 atm sehingga laju reaksi tidak berubah!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
