import React from 'react';

// ── Pie Chart ─────────────────────────────────────────────────────────────
export function PieChart({ data, size=200 }) {
  const C = size/2, R = C-16;
  let angle = -Math.PI/2;
  const total = data.reduce((s,d)=>s+d.value,0)||1;
  const slices = data.map(d=>{
    const a = (d.value/total)*2*Math.PI;
    const x1=C+R*Math.cos(angle), y1=C+R*Math.sin(angle);
    angle += a;
    const x2=C+R*Math.cos(angle), y2=C+R*Math.sin(angle);
    const large = a>Math.PI?1:0;
    const midA  = angle - a/2;
    const lx=C+(R*0.65)*Math.cos(midA), ly=C+(R*0.65)*Math.sin(midA);
    return { x1,y1,x2,y2,large,lx,ly, pct:Math.round(d.value/total*100), ...d };
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s,i)=>(
        <g key={i}>
          <path d={`M${C},${C} L${s.x1},${s.y1} A${R},${R} 0 ${s.large},1 ${s.x2},${s.y2} Z`}
            fill={s.color} stroke="#1a1f2e" strokeWidth="2" opacity="0.9"/>
          {s.pct > 5 && (
            <text x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="middle"
              fill="#fff" fontSize="11" fontWeight="600">{s.pct}%</text>
          )}
        </g>
      ))}
    </svg>
  );
}

// ── Donut Chart ───────────────────────────────────────────────────────────
export function DonutChart({ data, size=200, thickness=30, centerLabel='' }) {
  const C=size/2, R=C-thickness-8;
  let angle=-Math.PI/2;
  const total=data.reduce((s,d)=>s+d.value,0)||1;
  const slices=data.map(d=>{
    const a=(d.value/total)*2*Math.PI;
    const x1=C+R*Math.cos(angle),y1=C+R*Math.sin(angle);
    angle+=a;
    const x2=C+R*Math.cos(angle),y2=C+R*Math.sin(angle);
    const large=a>Math.PI?1:0;
    const pct=Math.round(d.value/total*100);
    const midA=angle-a/2;
    const lx=C+(R*1.18)*Math.cos(midA), ly=C+(R*1.18)*Math.sin(midA);
    return {x1,y1,x2,y2,large,lx,ly,pct,...d};
  });
  const circ=2*Math.PI*R;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s,i)=>{
        const frac=s.value/total;
        const strokeDash=frac*circ;
        const offset=slices.slice(0,i).reduce((acc,sl)=>acc+sl.value/total*circ,0);
        return (
          <circle key={i} cx={C} cy={C} r={R} fill="none"
            stroke={s.color} strokeWidth={thickness}
            strokeDasharray={`${strokeDash} ${circ-strokeDash}`}
            strokeDashoffset={-offset} transform={`rotate(-90 ${C} ${C})`}
            strokeLinecap="butt"/>
        );
      })}
      {centerLabel && <>
        <text x={C} y={C-8} textAnchor="middle" fill="#e2e8f0" fontSize="20" fontWeight="700">{centerLabel}</text>
        <text x={C} y={C+12} textAnchor="middle" fill="#64748b" fontSize="11">total</text>
      </>}
      {slices.map((s,i)=>s.pct>8&&(
        <text key={`t${i}`} x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="middle"
          fill={s.color} fontSize="11" fontWeight="700">{s.pct}%</text>
      ))}
    </svg>
  );
}

// ── Vertical Bar Chart ────────────────────────────────────────────────────
export function BarChart({ data, height=200, color='#6366f1' }) {
  const W=60, gap=16, max=Math.max(...data.map(d=>d.value),1);
  const totalW = data.length*(W+gap)+gap;
  return (
    <svg width={totalW} height={height+50} viewBox={`0 0 ${totalW} ${height+50}`} style={{overflow:'visible'}}>
      {[0,25,50,75,100].map(p=>{
        const y=height-(p/100)*height;
        return <g key={p}>
          <line x1={0} y1={y} x2={totalW} y2={y} stroke="#2d3748" strokeWidth="1" strokeDasharray="4,4"/>
          <text x={-6} y={y} textAnchor="end" dominantBaseline="middle" fill="#64748b" fontSize="10">{p}%</text>
        </g>;
      })}
      {data.map((d,i)=>{
        const bh=Math.max((d.value/max)*height,2);
        const x=gap+i*(W+gap);
        const y=height-bh;
        return (
          <g key={i}>
            <rect x={x} y={y} width={W} height={bh} fill={d.color||color} rx="3" opacity="0.85"/>
            <text x={x+W/2} y={y-6} textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">{d.pct||d.value}</text>
            <text x={x+W/2} y={height+16} textAnchor="middle" fill="#94a3b8" fontSize="11">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Horizontal Bar Chart ──────────────────────────────────────────────────
export function HBarChart({ data, barH=24 }) {
  const max=Math.max(...data.map(d=>d.value),1);
  const trackW=260;
  return (
    <div className="hbar-chart">
      {data.map((d,i)=>(
        <div key={i} className="hb-row">
          <span className="hb-label">{d.label}</span>
          <div className="hb-track" style={{width:trackW}}>
            <div className="hb-fill" style={{width:`${(d.value/max)*100}%`,background:d.color,height:barH,borderRadius:3}}/>
          </div>
          <span className="hb-val">{d.display||d.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Line / Area Chart ─────────────────────────────────────────────────────
export function LineChart({ data, height=120, color='#6366f1', label='Opens' }) {
  if (!data||data.length===0) return <div style={{height,display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b'}}>No data</div>;
  const W=600, max=Math.max(...data.map(d=>d.value),1);
  const pad=24, tw=W-pad*2, th=height-pad*2;
  const pts=data.map((d,i)=>({
    x:pad+i*(tw/(data.length-1||1)),
    y:pad+th-(d.value/max)*th,
    ...d
  }));
  const pathD='M'+pts.map(p=>`${p.x},${p.y}`).join(' L');
  const areaD=`${pathD} L${pts[pts.length-1].x},${height-pad} L${pts[0].x},${height-pad} Z`;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
        </linearGradient>
      </defs>
      {[0,0.25,0.5,0.75,1].map(f=>(
        <line key={f} x1={pad} y1={pad+th*f} x2={W-pad} y2={pad+th*f} stroke="#2d3748" strokeWidth="1"/>
      ))}
      <path d={areaD} fill="url(#lg)"/>
      <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>
      {pts.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="4" fill={color} stroke="#1a1f2e" strokeWidth="2"/>)}
    </svg>
  );
}

// ── Treemap ───────────────────────────────────────────────────────────────
export function Treemap({ data, width=500, height=200 }) {
  if (!data||data.length===0) return null;
  const total=data.reduce((s,d)=>s+d.value,0)||1;
  let x=0;
  const blocks=data.map(d=>{ const w=Math.round((d.value/total)*width); const b={x,w,...d}; x+=w; return b; });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {blocks.map((b,i)=>(
        <g key={i}>
          <rect x={b.x} y={0} width={b.w} height={height} fill={b.color} rx="2"/>
          {b.w>60&&<>
            <text x={b.x+b.w/2} y={height/2-8} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="600">{b.label}</text>
            <text x={b.x+b.w/2} y={height/2+10} textAnchor="middle" fill="rgba(255,255,255,.8)" fontSize="12">{Math.round(b.value/total*100)}%</text>
          </>}
        </g>
      ))}
    </svg>
  );
}

// ── Legend ────────────────────────────────────────────────────────────────
export function Legend({ items }) {
  return (
    <div className="chart-legend">
      {items.map((it,i)=>(
        <span key={i} className="cl-item">
          <span className="cl-dot" style={{background:it.color}}/>
          {it.label}
        </span>
      ))}
    </div>
  );
}
