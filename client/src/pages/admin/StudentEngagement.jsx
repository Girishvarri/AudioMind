import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';
import { PieChart, BarChart, DonutChart, Treemap, Legend } from '../../components/charts/Charts';

const TYPES=['summary','documentation','podcast','flashcards','quiz','checksheet'];
const COLORS={summary:'#6366f1',documentation:'#22c55e',podcast:'#f59e0b',flashcards:'#ef4444',quiz:'#8b5cf6',checksheet:'#06b6d4'};
const LABELS={summary:'Summary',documentation:'Docs',podcast:'Podcast',flashcards:'Flashcard',quiz:'Quiz',checksheet:'Cheatsheet'};

export default function StudentEngagement() {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);

  useEffect(()=>{
    axios.get('/api/admin/analytics/engagement',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);

  if (load) return <div className="pg-load"><div className="spin lg"/></div>;

  const { typeStats={}, weeklyStreak={}, avgSessions=0, totalStudents=0 } = d||{};

  const pieData  = TYPES.map(t=>({label:LABELS[t], value:typeStats[t]?.pct||0, color:COLORS[t]}));
  const barData  = TYPES.map(t=>({label:LABELS[t], value:typeStats[t]?.unique||0, pct:`${typeStats[t]?.pct||0}%`, color:COLORS[t]}));

  // Learn / Revise / Practice
  const learn    = (typeStats.summary?.pct||0)+(typeStats.documentation?.pct||0)+(typeStats.podcast?.pct||0);
  const revise   = (typeStats.flashcards?.pct||0)+(typeStats.checksheet?.pct||0);
  const practice = typeStats.quiz?.pct||0;
  const lrpData  = [
    {label:'Learn',   value:Math.round(learn),   color:'#6366f1'},
    {label:'Revise',  value:Math.round(revise),  color:'#22c55e'},
    {label:'Practice',value:Math.round(practice),color:'#f59e0b'},
  ];
  const tmData = TYPES.map(t=>({label:LABELS[t],value:typeStats[t]?.unique||0,color:COLORS[t]}));

  return (
    <div className="pg">
      <div className="pg-hd"><h1>Student Engagement</h1></div>

      {/* Event types usage */}
      <div className="section-card">
        <h3>Event types usage</h3>
        <p className="sc-sub">Unique user percentage by event type.</p>
        <div className="dual-chart">
          <div className="dc-left">
            <PieChart data={pieData} size={240}/>
            <Legend items={TYPES.map(t=>({label:LABELS[t],color:COLORS[t]}))}/>
          </div>
          <div className="dc-right">
            <div className="bc-wrap">
              <BarChart data={barData} height={200} color="#6366f1"/>
            </div>
          </div>
        </div>
      </div>

      {/* Learn / Revise / Practice */}
      <div className="section-card">
        <h3>Event types usage (Learn / Revise / Practice)</h3>
        <p className="sc-sub">Aggregated unique user percentages across selected event types.</p>
        <div className="dual-chart">
          <div className="dc-left">
            <DonutChart data={lrpData} size={240} thickness={40}
              centerLabel={`${lrpData.reduce((s,d)=>s+d.value,0)}%`}/>
            <Legend items={lrpData}/>
          </div>
          <div className="dc-right treemap-wrap">
            <Treemap data={tmData} width={500} height={200}/>
          </div>
        </div>
      </div>

      {/* Weekly Active Streak */}
      <div className="section-card">
        <h3>Weekly Active Streak</h3>
        <div className="streak-cards">
          {[
            {label:'1 Week Active',    val:weeklyStreak.w1||0, sub:'Just started',    icon:'🔥'},
            {label:'2 Consecutive Weeks',val:weeklyStreak.w2||0,sub:'Building habit',  icon:'🔥'},
            {label:'3 Consecutive Weeks',val:weeklyStreak.w3||0,sub:'Consistent',      icon:'🔥'},
            {label:'4+ Consecutive Weeks',val:weeklyStreak.w4||0,sub:'Elite Streak',   icon:'🏆'},
          ].map((s,i)=>(
            <div key={i} className="streak-card">
              <p className="sk-label">{s.label}</p>
              <p className="sk-val">{s.val}</p>
              <p className="sk-sub">{s.sub}</p>
              <span className="sk-icon">{s.icon}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Session Metrics */}
      <div className="two-col">
        <div className="section-card">
          <h3>Session Metrics</h3>
          <div className="metric-row">
            <div className="metric-box">
              <p className="mb-label">AVG SESSIONS / WEEK</p>
              <p className="mb-val">{avgSessions}</p>
            </div>
            <div className="metric-box">
              <p className="mb-label">TOTAL STUDENTS</p>
              <p className="mb-val">{totalStudents}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
