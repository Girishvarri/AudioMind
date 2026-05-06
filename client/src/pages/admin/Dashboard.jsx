import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';
import { LineChart } from '../../components/charts/Charts';

const TYPES=['summary','documentation','podcast','flashcards','quiz','checksheet'];
const COLORS=['#6366f1','#22c55e','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];
const TLABELS={summary:'Summary',documentation:'Docs',podcast:'Podcast',flashcards:'Flashcards',quiz:'Quiz',checksheet:'Checksheet'};

export default function Dashboard({ onViewCourse }) {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);

  useEffect(()=>{
    axios.get('/api/admin/analytics/dashboard',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);

  if (load) return <div className="pg-load"><div className="spin lg"/><p>Loading dashboard...</p></div>;

  const { totalStudents=0, totalCourses=0, activeStudents=0, typeStats={}, dailyAgg=[], totalOpens=0, avgTimePerUser=0 } = d||{};
  const activePct = totalStudents>0?Math.round(activeStudents/totalStudents*100):0;

  const lineData = dailyAgg.map(a=>({ label:a._id?.slice(5), value:a.count }));
  const maxType  = Math.max(...TYPES.map(t=>typeStats[t]?.total||0),1);

  return (
    <div className="pg">
      <div className="pg-hd">
        <h1>Admin Analytics Dashboard</h1>
        <p>High-level learning engagement and usage insights.</p>
      </div>

      {/* Stat Cards */}
      <div className="stat-row">
        <div className="stat-card"><p className="sc-lbl">Total Learners</p><p className="sc-val">{totalStudents}</p></div>
        <div className="stat-card"><p className="sc-lbl">Active Learners</p><p className="sc-val">{activeStudents}<span className="sc-pct">{activePct}% active</span></p></div>
        <div className="stat-card"><p className="sc-lbl">Total Courses</p><p className="sc-val">{totalCourses}</p></div>
        <div className="stat-card"><p className="sc-lbl">Total Content Opens</p><p className="sc-val">{totalOpens}</p></div>
      </div>

      {/* Avg time + line chart */}
      <div className="chart-box" style={{marginBottom:20}}>
        <div className="cb-hd">
          <div>
            <p className="cb-title">Average opens per day</p>
            <p className="cb-val">{lineData.length>0 ? Math.round(lineData.reduce((s,d)=>s+d.value,0)/lineData.length) : 0} <span className="cb-unit">opens/day</span></p>
          </div>
          <button className="btn-ghost">Hide Details</button>
        </div>
        <LineChart data={lineData} height={140} color="#6366f1" label="Opens"/>
      </div>

      {/* Content type usage bars */}
      <div className="chart-box">
        <div className="cb-hd"><p className="cb-title">Content Type Usage — All Courses</p></div>
        <div className="type-bars">
          {TYPES.map((t,i)=>{
            const val = typeStats[t]?.total||0;
            const pct = Math.round(val/maxType*100);
            return (
              <div key={t} className="tb-row">
                <span className="tb-label">{TLABELS[t]}</span>
                <div className="tb-track">
                  <div className="tb-fill" style={{width:`${pct}%`,background:COLORS[i]}}/>
                </div>
                <span className="tb-val">{val} opens</span>
                <span className="tb-uniq">({typeStats[t]?.unique||0} students)</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
