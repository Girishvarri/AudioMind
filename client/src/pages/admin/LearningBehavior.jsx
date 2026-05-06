// LearningBehavior.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';
import { DonutChart, HBarChart, Legend } from '../../components/charts/Charts';

const COLORS={summary:'#22c55e',documentation:'#f59e0b',podcast:'#6366f1',flashcards:'#ef4444',quiz:'#8b5cf6',checksheet:'#06b6d4'};

export function LearningBehavior() {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);
  useEffect(()=>{
    axios.get('/api/admin/analytics/behavior',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);
  if (load) return <div className="pg-load"><div className="spin lg"/></div>;
  const { learn=0, revise=0, practice=0, total=1, typeMap={}, studyTime=[], totalHrs=0 } = d||{};
  const segData=[{label:'Learn',value:Math.round(learn/total*100),color:'#6366f1'},{label:'Revise',value:Math.round(revise/total*100),color:'#22c55e'},{label:'Practice',value:Math.round(practice/total*100),color:'#f59e0b'}];
  const prefData=Object.entries(typeMap).sort((a,b)=>b[1]-a[1]).map(([t,v])=>({label:t,value:v,color:COLORS[t]||'#6366f1',display:v}));
  const distCards=[{range:'<2 hours',pct:'<2h'},{range:'2-5 hours',pct:'2-5h'},{range:'5-10 hours',pct:'5-10h'},{range:'10+ hours',pct:'10+h'}];
  return (
    <div className="pg">
      <div className="pg-hd"><h1>Learning Behavior</h1></div>
      <div className="two-col">
        <div className="section-card">
          <h3>Segment Engagement Distribution</h3>
          <p className="sc-sub">Time distribution across learning activities (Learn, Revise, Practice).</p>
          <DonutChart data={segData} size={220} thickness={36}/>
          <Legend items={segData}/>
        </div>
        <div className="section-card">
          <h3>Preferred Content Types</h3>
          <p className="sc-sub">Shows which content format most active students use the most.</p>
          <HBarChart data={prefData}/>
        </div>
      </div>
      <div className="section-card">
        <h3>Study Time Overview</h3>
        <div className="two-col" style={{marginTop:12}}>
          <div className="metric-box lg"><p className="mb-label">Institution Total Hours</p><p className="mb-val lg">{totalHrs} <span className="mb-unit">hrs</span></p></div>
        </div>
      </div>
      <div className="section-card">
        <h3>Study Time Distribution</h3>
        <div className="dist-grid">
          {distCards.map((c,i)=>(
            <div key={i} className={`dist-card c${i}`}><p className="dc-range">{c.range}</p><p className="dc-val">0</p><p className="dc-pct">0% of students</p></div>
          ))}
        </div>
      </div>
    </div>
  );
}
