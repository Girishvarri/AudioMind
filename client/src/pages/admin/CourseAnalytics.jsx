import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';
import { PieChart, BarChart, Legend } from '../../components/charts/Charts';

const TYPES=['summary','documentation','podcast','flashcards','quiz','checksheet'];
const COLORS={summary:'#6366f1',documentation:'#22c55e',podcast:'#f59e0b',flashcards:'#ef4444',quiz:'#8b5cf6',checksheet:'#06b6d4'};
const ICONS={summary:'📝',documentation:'📄',podcast:'🎙️',flashcards:'🃏',quiz:'🧠',checksheet:'📋'};
const fmt=d=>new Date(d).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});

export default function CourseAnalytics({ course, onBack }) {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);
  const [tab, setTab] = useState('charts');
  const [expanded, setExpanded] = useState(null);
  const H = { Authorization:`Bearer ${token}` };

  useEffect(()=>{
    axios.get(`/api/admin/analytics/course/${course._id}`,{headers:H})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[course._id]);

  if (load) return <div className="pg-load"><div className="spin lg"/></div>;
  const { typeStats={}, perStudent=[], quizAttempts=[], recentLog=[] } = d||{};
  const total=TYPES.reduce((s,t)=>s+(typeStats[t]?.total||0),0)||1;
  const pieData=TYPES.map(t=>({label:t,value:typeStats[t]?.total||0,color:COLORS[t]}));
  const barData=TYPES.map(t=>({label:t.slice(0,6),value:typeStats[t]?.unique||0,pct:`${typeStats[t]?.unique||0}`,color:COLORS[t]}));

  return (
    <div className="pg">
      <div className="pg-hd">
        <div><button className="back-link" onClick={onBack}>← Back to Courses</button><h1>{course.name}</h1><p>{course.subject} · Course Analytics</p></div>
      </div>

      {/* Summary pills */}
      <div className="type-pills">
        {TYPES.map(t=>(
          <div key={t} className="tp-pill">
            <span className="tp-icon">{ICONS[t]}</span>
            <div><p className="tp-count">{typeStats[t]?.total||0}</p><p className="tp-label">{t}</p></div>
            <span className="tp-uniq">{typeStats[t]?.unique||0} students</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="anl-tabs">
        {[['charts','📊 Charts'],['students','👥 Per Student'],['quiz','🧠 Quiz Results'],['log','🕒 Activity Log']].map(([id,lbl])=>(
          <button key={id} className={`anl-tab ${tab===id?'active':''}`} onClick={()=>setTab(id)}>{lbl}</button>
        ))}
      </div>

      {tab==='charts'&&(
        <div className="two-col">
          <div className="section-card">
            <h3>Opens by Content Type</h3>
            <PieChart data={pieData} size={240}/>
            <Legend items={TYPES.map(t=>({label:t,color:COLORS[t]}))}/>
          </div>
          <div className="section-card">
            <h3>Unique Students Reached</h3>
            <div style={{overflowX:'auto'}}>
              <BarChart data={barData} height={180}/>
            </div>
          </div>
        </div>
      )}

      {tab==='students'&&(
        <div className="section-card">
          <p className="sc-sub">🔑 Roll No + MongoDB _id shown · counts = total opens per type · click row to see timestamps</p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Roll No</th><th>Name</th><th>DB _id</th>
                {TYPES.map(t=><th key={t}>{ICONS[t]}</th>)}
                <th>Total</th><th></th>
              </tr>
            </thead>
            <tbody>
              {perStudent.map(s=>{
                const tm={};TYPES.forEach(t=>tm[t]=0);
                s.byType?.forEach(b=>tm[b.type]=b.count);
                const tot=Object.values(tm).reduce((a,b)=>a+b,0);
                const isExp=expanded===s._id?.toString();
                return (
                  <React.Fragment key={s._id}>
                    <tr className={`dt-row ${isExp?'expanded':''}`} onClick={()=>setExpanded(isExp?null:s._id?.toString())} style={{cursor:'pointer'}}>
                      <td><span className="roll-tag">{s.rollNo}</span></td>
                      <td>{s.studentName}</td>
                      <td style={{fontFamily:'monospace',fontSize:10,color:'#64748b'}}>{s.studentDbId?.slice(-10)}</td>
                      {TYPES.map(t=><td key={t} className={tm[t]>0?'count-active':''}>{tm[t]||'—'}</td>)}
                      <td><strong>{tot}</strong></td>
                      <td>{isExp?'▲':'▼'}</td>
                    </tr>
                    {isExp&&(
                      <tr>
                        <td colSpan={TYPES.length+5} style={{padding:0,background:'#1e2535'}}>
                          <div className="expand-panel">
                            <div className="ep-header">
                              <strong>{s.studentName}</strong>
                              <span className="roll-tag">{s.rollNo}</span>
                              <span style={{fontFamily:'monospace',fontSize:11,color:'#64748b'}}>_id: {s.studentDbId}</span>
                            </div>
                            <div className="ep-types">
                              {s.byType?.filter(b=>b.count>0).map(b=>(
                                <div key={b.type} className="ep-type">
                                  <div className="ep-type-hd">
                                    <span>{ICONS[b.type]} {b.type}</span>
                                    <span className="count-badge">{b.count}× opened</span>
                                  </div>
                                  <div className="ep-times">
                                    {b.times?.sort((a,z)=>new Date(z)-new Date(a)).map((t,i)=>(
                                      <span key={i} className="ep-time">#{i+1} {fmt(t)}</span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {perStudent.length===0&&<tr><td colSpan={TYPES.length+5} style={{textAlign:'center',color:'#64748b',padding:24}}>No student activity yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab==='quiz'&&(
        <div className="section-card">
          <h3>All Quiz Attempts — {quizAttempts.length} total</h3>
          <table className="data-table">
            <thead><tr><th>Student</th><th>Roll No</th><th>Attempt #</th><th>Score</th><th>Percentage</th><th>Time</th><th>Date</th></tr></thead>
            <tbody>
              {quizAttempts.map((a,i)=>(
                <tr key={i}>
                  <td>{a.studentName}</td>
                  <td><span className="roll-tag">{a.rollNo}</span></td>
                  <td>#{a.attemptNumber}</td>
                  <td>{a.score}/{a.totalQ}</td>
                  <td><span className={`pct-tag ${a.percentage>=60?'active':''}`}>{a.percentage}%</span></td>
                  <td>{a.timeTaken}s</td>
                  <td style={{fontSize:12,color:'#64748b'}}>{fmt(a.completedAt)}</td>
                </tr>
              ))}
              {quizAttempts.length===0&&<tr><td colSpan={7} style={{textAlign:'center',color:'#64748b',padding:24}}>No quiz attempts yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab==='log'&&(
        <div className="section-card">
          <h3>Recent Activity Log</h3>
          <table className="data-table">
            <thead><tr><th>Time</th><th>Roll No</th><th>Student Name</th><th>DB _id</th><th>Content Type</th></tr></thead>
            <tbody>
              {recentLog.map((r,i)=>(
                <tr key={i}>
                  <td style={{fontSize:12}}>{fmt(r.openedAt)}</td>
                  <td><span className="roll-tag">{r.rollNo}</span></td>
                  <td>{r.studentName}</td>
                  <td style={{fontFamily:'monospace',fontSize:10,color:'#64748b'}}>{r.studentDbId?.slice(-10)}</td>
                  <td>{ICONS[r.type]} {r.type}</td>
                </tr>
              ))}
              {recentLog.length===0&&<tr><td colSpan={5} style={{textAlign:'center',color:'#64748b',padding:24}}>No activity</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
