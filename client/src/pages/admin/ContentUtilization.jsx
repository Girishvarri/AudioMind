import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';

const TYPES=['summary','documentation','podcast','flashcards','quiz','checksheet'];

export default function ContentUtilization() {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);
  useEffect(()=>{
    axios.get('/api/admin/analytics/utilization',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);
  if (load) return <div className="pg-load"><div className="spin lg"/></div>;
  const { courseData=[], totalStudents=0 } = d||{};
  const today = new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');
  const week  = new Date(Date.now()-7*86400000).toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');

  // Most engaged
  const mostEngaged = [...courseData].sort((a,b)=>(Object.values(b.usage||{}).reduce((s,v)=>s+v.count,0))-(Object.values(a.usage||{}).reduce((s,v)=>s+v.count,0)));

  return (
    <div className="pg">
      <div className="pg-hd"><h1>Content Utilization Dashboard</h1><p>Showing which curriculum content is being used most ({week} – {today}).</p></div>

      <div className="section-card">
        <h3>Most Engaged Content</h3>
        <table className="data-table">
          <thead><tr><th>Rank</th><th>Course Name</th><th>Subject</th><th>Students Engaged</th><th>Avg Completion</th></tr></thead>
          <tbody>
            {mostEngaged.map((c,i)=>{
              const eng = Math.max(...TYPES.map(t=>c.usage?.[t]?.count||0),0);
              const avg = c.enrolled>0?Math.round(eng/c.enrolled*100):0;
              return (
                <tr key={c._id}>
                  <td><span className="rank-badge">{i+1}</span></td>
                  <td>{c.name}</td>
                  <td>{c.subject}</td>
                  <td>{eng}</td>
                  <td>
                    <span>{avg}%</span>
                    <div className="mini-bar"><div className="mini-fill" style={{width:`${avg}%`}}/></div>
                  </td>
                </tr>
              );
            })}
            {mostEngaged.length===0&&<tr><td colSpan={5} style={{textAlign:'center',color:'#64748b',padding:'24px'}}>No data yet</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="section-card">
        <h3>Feature Utilization by Subject</h3>
        <table className="data-table">
          <thead><tr><th>Course</th><th>Summary %</th><th>Docs %</th><th>Podcast %</th><th>Quiz %</th><th>Flashcards %</th><th>Checksheet %</th></tr></thead>
          <tbody>
            {courseData.map(c=>(
              <tr key={c._id}>
                <td><strong>{c.name}</strong></td>
                {['summary','documentation','podcast','quiz','flashcards','checksheet'].map(t=>(
                  <td key={t}><span className={`pct-tag ${c.usage?.[t]?.pct>0?'active':''}`}>{c.usage?.[t]?.pct||0}%</span></td>
                ))}
              </tr>
            ))}
            {courseData.length===0&&<tr><td colSpan={7} style={{textAlign:'center',color:'#64748b',padding:'24px'}}>No courses</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
