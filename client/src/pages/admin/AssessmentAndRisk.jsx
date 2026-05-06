import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';

export function AssessmentPerf() {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);
  useEffect(()=>{
    axios.get('/api/admin/analytics/assessment',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);
  if (load) return <div className="pg-load"><div className="spin lg"/></div>;
  const { allAttempts=0, uniqueStudents=0, totalStudents=0, avgScore=0, participation=0, scoreBuckets=[], courseData=[] } = d||{};

  return (
    <div className="pg">
      <div className="pg-hd"><h1>Assessment Performance</h1></div>

      <div className="section-card">
        <h3>Quiz Performance Overview</h3>
        <div className="stat-row">
          <div className="stat-card"><p className="sc-lbl">Total Quiz Attempts</p><p className="sc-val">{allAttempts}</p></div>
          <div className="stat-card"><p className="sc-lbl">Students Attempted</p><p className="sc-val">{uniqueStudents}</p></div>
          <div className="stat-card"><p className="sc-lbl">Quiz Participation</p><p className="sc-val">{participation}%</p></div>
          <div className="stat-card"><p className="sc-lbl">Avg Quiz Score</p><p className="sc-val">{avgScore}%<span className="sc-pct">Institution Average</span></p></div>
        </div>
      </div>

      <div className="section-card">
        <h3>Score Distribution</h3>
        <div className="score-dist-grid">
          {[{range:'0-40% Score',color:'red'},{range:'41-60% Score',color:'yellow'},{range:'61-80% Score',color:'blue'},{range:'81-100% Score',color:'green'}].map((b,i)=>{
            const bkt=scoreBuckets[i]||{count:0};
            const pct=allAttempts>0?Math.round(bkt.count/allAttempts*100):0;
            return (
              <div key={i} className={`score-card sc-${b.color}`}>
                <p className="sd-range">{b.range}</p>
                <p className="sd-val">{bkt.count||0}</p>
                <p className="sd-pct">{pct}% of attempts</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="section-card">
        <h3>Quiz Performance by Course</h3>
        <table className="data-table">
          <thead><tr><th>COURSE</th><th>ATTEMPTS</th><th>UNIQUE ATTEMPTS</th><th>AVG SCORE</th><th>PASS RATE (&gt;60%)</th><th>TOP SCORE</th></tr></thead>
          <tbody>
            {courseData.map(c=>(
              <tr key={c._id}>
                <td>{c.name}</td>
                <td>{c.stats?.attempts||0}</td>
                <td>{c.stats?.unique||0}</td>
                <td>
                  <span>{c.stats?.avg||0}%</span>
                  <div className="mini-bar"><div className="mini-fill blue" style={{width:`${c.stats?.avg||0}%`}}/></div>
                </td>
                <td><span className={c.stats?.passRate>60?'pct-tag active':'pct-tag'}>{c.stats?.passRate||0}%</span></td>
                <td><span className="top-score">{c.stats?.max||0}%</span></td>
              </tr>
            ))}
            {courseData.length===0&&<tr><td colSpan={6} style={{textAlign:'center',color:'#64748b',padding:24}}>No quiz data yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AtRiskStudents() {
  const { token } = useAuth();
  const [d, setD] = useState(null);
  const [load, setLoad] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  useEffect(()=>{
    axios.get('/api/admin/analytics/at-risk',{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setD(r.data)).catch(console.error).finally(()=>setLoad(false));
  },[token]);

  if (load) return <div className="pg-load"><div className="spin lg"/></div>;
  const { students=[], distribution={low:0,medium:0,high:0,critical:0} } = d||{};
  const total=Object.values(distribution).reduce((s,v)=>s+v,0)||1;

  const filtered=students.filter(s=>{
    const matchSearch=!search||(s.name.toLowerCase().includes(search.toLowerCase())||s.rollNo?.toLowerCase().includes(search.toLowerCase()));
    const matchCat=catFilter==='All'||s.riskCategory===catFilter.toLowerCase();
    return matchSearch&&matchCat;
  });

  // Donut data
  const { DonutChart, Legend } = require('../../components/charts/Charts');
  const donutData=[
    {label:'Low',    value:distribution.low,     color:'#22c55e'},
    {label:'Medium', value:distribution.medium,  color:'#f59e0b'},
    {label:'High',   value:distribution.high,    color:'#f97316'},
    {label:'Critical',value:distribution.critical,color:'#ef4444'},
  ];

  const riskColor={low:'#22c55e',medium:'#f59e0b',high:'#f97316',critical:'#ef4444'};
  const riskLabel={low:'Low Risk',medium:'Medium Risk',high:'High Risk',critical:'Critical Risk'};

  return (
    <div className="pg">
      {/* Risk banners */}
      <div className="risk-banners">
        {['low','medium','high','critical'].map(cat=>(
          <div key={cat} className={`risk-banner rb-${cat}`}>
            <div className="rb-top">
              <span className="rb-icon">{cat==='low'?'✓':cat==='medium'?'⚠':cat==='high'?'🚩':'🚨'}</span>
              <span className="rb-label">{riskLabel[cat]}</span>
            </div>
            <p className="rb-val">{distribution[cat]}</p>
            <p className="rb-sub">Students</p>
            <span className="rb-pct">{Math.round(distribution[cat]/total*100)}%</span>
          </div>
        ))}
      </div>

      <div className="two-col" style={{marginTop:20}}>
        {/* Donut Chart */}
        <div className="section-card">
          <h3>Risk Category Distribution</h3>
          <div style={{display:'flex',gap:40,alignItems:'center'}}>
            <DonutChart data={donutData} size={200} thickness={32}/>
            <div>
              {donutData.map(d=>(
                <div key={d.label} style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                  <span style={{width:14,height:14,borderRadius:3,background:d.color,flexShrink:0}}/>
                  <span style={{fontSize:13,color:'#cbd5e1'}}>{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Risk Drivers */}
        <div className="section-card">
          <h3>Top Risk Drivers</h3>
          <p className="sc-sub">Select drivers above to filter the at-risk students table.</p>
          {['No activity (3+ weeks)','No progress (3+ weeks)','Quiz scores &lt;30%','Session drop'].map((d,i)=>(
            <div key={i} className="risk-driver"><span className="rd-check"/>  {d}</div>
          ))}
          <div className="risk-driver-note">⚠ Select drivers above to filter the at-risk students table.</div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="section-card" style={{marginTop:20}}>
        <div className="table-toolbar">
          <select className="sel-input" value={catFilter} onChange={e=>setCatFilter(e.target.value)}>
            {['All','Low','Medium','High','Critical'].map(c=><option key={c}>{c}</option>)}
          </select>
          <input className="search-inp" placeholder="🔍 Search by name or ID..." value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>

        <h3 style={{margin:'16px 0 10px'}}>At-Risk Students</h3>
        <table className="data-table">
          <thead><tr><th>STUDENT</th><th>RISK SCORE</th><th>PRIMARY RISK</th><th>LAST ACTIVE</th><th>DB _id</th></tr></thead>
          <tbody>
            {filtered.map(s=>(
              <tr key={s._id}>
                <td>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div className="stu-av-sm">{s.name[0]}</div>
                    <div><p style={{fontWeight:500}}>{s.name}</p><p style={{fontSize:11,color:'#64748b'}}>Roll: {s.rollNo} · ID: {s._id}</p></div>
                  </div>
                </td>
                <td><span className="risk-score-badge" style={{background:riskColor[s.riskCategory]}}>{s.riskScore}</span></td>
                <td><span className="risk-tag" style={{borderColor:riskColor[s.riskCategory],color:riskColor[s.riskCategory]}}>{s.primaryRisk}</span></td>
                <td>{s.lastActive?new Date(s.lastActive).toLocaleDateString():'Never'}</td>
                <td style={{fontFamily:'monospace',fontSize:11,color:'#64748b'}}>{s._id?.toString()?.slice(-12)}</td>
              </tr>
            ))}
            {filtered.length===0&&<tr><td colSpan={5} style={{textAlign:'center',color:'#64748b',padding:24}}>No at-risk students found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
