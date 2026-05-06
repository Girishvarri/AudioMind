import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';

export default function StudentHome({ onSelect }) {
  const { token, user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [load, setLoad] = useState(true);

  useEffect(()=>{
    axios.get('/api/student/courses',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setCourses(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);

  return (
    <div className="pg">
      <div className="pg-hd"><h1>My Courses</h1><p>Roll No: {user.rollNo} · {courses.length} course(s) enrolled</p></div>
      <div className="stat-row">
        {[{l:'Enrolled Courses',v:courses.length},{l:'Content Types',v:6},{l:'Attempts',v:'Unlimited'},{l:'AI-Powered',v:'100%'}].map(s=>(
          <div key={s.l} className="stat-card"><p className="sc-lbl">{s.l}</p><p className="sc-val">{s.v}</p></div>
        ))}
      </div>
      {load?<div className="pg-load"><div className="spin lg"/></div>:courses.length===0?(
        <div className="empty-state"><p>📭 No courses assigned yet.</p><p style={{fontSize:13,color:'#64748b',marginTop:8}}>Ask your admin to enroll you in a course.</p></div>
      ):(
        <div className="course-grid">
          {courses.map(c=>(
            <div key={c._id} className="course-card" onClick={()=>onSelect(c)} style={{cursor:'pointer'}}>
              <div className="cc-top">
                <div className="cc-av">{c.subject?.[0]?.toUpperCase()}</div>
                <div className="cc-info"><h4>{c.name}</h4><p>{c.subject}</p></div>
                <span className={`badge ${c.transcriptStatus==='done'?'green':'orange'}`}>{c.transcriptStatus==='done'?'✓ Ready':'Pending'}</span>
              </div>
              {c.description&&<p className="cc-desc">{c.description}</p>}
              <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:14}}>
                {['📝','📄','🎙️','🃏','🧠','📋'].map((ic,i)=><span key={i} style={{background:'#1e2535',border:'1px solid #2d3748',padding:'3px 8px',borderRadius:12,fontSize:13}}>{ic}</span>)}
              </div>
              <button className="btn-primary" style={{width:'100%',justifyContent:'center'}}>Open Course →</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
