import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';

export default function CourseManager({ onAnalytics }) {
  const { token } = useAuth();
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [load, setLoad] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ name:'', subject:'', description:'' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [upMsg, setUpMsg] = useState('');
  const [err, setErr] = useState('');
  const [search, setSearch] = useState('');
  const fileRef = useRef(null);
  const H = { Authorization:`Bearer ${token}` };

  useEffect(()=>{
    Promise.all([
      axios.get('/api/admin/courses',{headers:H}),
      axios.get('/api/admin/students',{headers:H})
    ]).then(([c,s])=>{ setCourses(c.data); setStudents(s.data); }).catch(console.error).finally(()=>setLoad(false));
  },[]);

  const create = async e => {
    e.preventDefault(); setSaving(true); setErr('');
    try { const r=await axios.post('/api/admin/courses',form,{headers:H}); setCourses([r.data,...courses]); setShowCreate(false); setForm({name:'',subject:'',description:''}); }
    catch(e){ setErr(e.response?.data?.error||'Failed'); } finally{ setSaving(false); }
  };

  const del = async (id,e) => {
    e.stopPropagation();
    if (!window.confirm('Delete?')) return;
    await axios.delete(`/api/admin/courses/${id}`,{headers:H});
    setCourses(courses.filter(c=>c._id!==id));
    if(detail?._id===id) setDetail(null);
  };

  const upload = async f => {
    if (!f||!detail) return;
    setUploading(true); setUpMsg('Transcribing with Whisper AI...');
    const fd=new FormData(); fd.append('audio',f);
    try {
      const r=await axios.post(`/api/admin/courses/${detail._id}/upload-audio`,fd,{headers:{...H,'Content-Type':'multipart/form-data'},timeout:300000});
      setUpMsg(`✅ Transcribed! ${r.data.wordCount} words.`);
      setCourses(cs=>cs.map(c=>c._id===detail._id?{...c,transcriptStatus:'done',audioFile:{originalName:f.name}}:c));
      setDetail(d=>({...d,transcriptStatus:'done',audioFile:{originalName:f.name}}));
    } catch(e){ setUpMsg('❌ '+(e.response?.data?.error||'Failed')); }
    finally{ setUploading(false); }
  };

  const toggleEnroll = async rollNo => {
    if (!detail) return;
    const cur=detail.enrolledRollNos||[];
    const upd=cur.includes(rollNo)?cur.filter(r=>r!==rollNo):[...cur,rollNo];
    await axios.put(`/api/admin/courses/${detail._id}/enroll`,{rollNos:upd},{headers:H});
    const nd={...detail,enrolledRollNos:upd};
    setDetail(nd);
    setCourses(cs=>cs.map(c=>c._id===detail._id?{...c,enrolledRollNos:upd}:c));
  };

  const enrolled=detail?.enrolledRollNos||[];
  const filtStu=students.filter(s=>s.rollNo?.toLowerCase().includes(search.toLowerCase())||s.name?.toLowerCase().includes(search.toLowerCase()));

  if (detail) return (
    <div className="pg">
      <div className="pg-hd">
        <div><button className="back-link" onClick={()=>setDetail(null)}>← Back to Courses</button><h1>{detail.name}</h1><p>{detail.subject}</p></div>
        <button className="btn-primary" onClick={()=>onAnalytics(detail)}>📊 View Analytics</button>
      </div>
      <div className="two-col">
        <div className="section-card">
          <h3>🎙 Audio Upload</h3>
          <p className="sc-sub">Upload lecture audio — auto-transcribed and displayed to enrolled students</p>
          {detail.audioFile?.originalName&&<div className="audio-current">🎵 {detail.audioFile.originalName} <span className={`badge ${detail.transcriptStatus==='done'?'green':'orange'}`}>{detail.transcriptStatus==='done'?'Ready':'Processing'}</span></div>}
          <div className={`audio-drop ${uploading?'disabled':''}`} onClick={()=>!uploading&&fileRef.current?.click()}>
            <input ref={fileRef} type="file" accept=".mp3,.wav,.m4a,.mp4,.ogg,.webm,.flac" style={{display:'none'}} onChange={e=>upload(e.target.files[0])}/>
            {uploading?<><div className="spin md"/><p style={{marginTop:10,color:'#94a3b8'}}>{upMsg}</p></>:<><p style={{fontSize:28}}>🎙️</p><p>Click to upload audio</p><p className="sc-sub">MP3, WAV, M4A · Max 200MB</p></>}
          </div>
          {upMsg&&!uploading&&<p style={{marginTop:10,fontSize:13,color:upMsg.startsWith('✅')?'#22c55e':'#ef4444'}}>{upMsg}</p>}
        </div>
        <div className="section-card">
          <h3>👥 Enrolled Students <span className="badge blue">{enrolled.length}</span></h3>
          <input className="search-inp" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} style={{marginBottom:12,width:'100%'}}/>
          <div style={{maxHeight:320,overflowY:'auto',display:'flex',flexDirection:'column',gap:6}}>
            {filtStu.map(s=>{
              const isE=enrolled.includes(s.rollNo);
              return (
                <div key={s._id} className={`enroll-row ${isE?'enrolled':''}`}>
                  <div className="stu-av-sm">{s.name[0]}</div>
                  <div style={{flex:1}}><p style={{fontWeight:500,fontSize:13}}>{s.name}</p><p style={{fontSize:11,color:'#64748b'}}>{s.rollNo}</p></div>
                  <span className={`badge ${isE?'green':'gray'}`}>{isE?'Enrolled':'—'}</span>
                  <button className={`btn-sm ${isE?'btn-red':'btn-primary'}`} onClick={()=>toggleEnroll(s.rollNo)}>{isE?'Remove':'Enroll'}</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="pg">
      <div className="pg-hd">
        <div><h1>Courses</h1><p>{courses.length} total</p></div>
        <button className="btn-primary" onClick={()=>setShowCreate(true)}>+ New Course</button>
      </div>
      {showCreate&&(
        <div className="overlay" onClick={()=>setShowCreate(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-hd"><h3>Create Course</h3><button onClick={()=>setShowCreate(false)}>✕</button></div>
            <form onSubmit={create} className="modal-body">
              <div className="fg"><label>Course Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Introduction to ML" required/></div>
              <div className="fg"><label>Subject *</label><input value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="e.g. Computer Science" required/></div>
              <div className="fg"><label>Description</label><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={3}/></div>
              {err&&<p className="form-err">{err}</p>}
              <div className="modal-actions"><button type="button" className="btn-ghost" onClick={()=>setShowCreate(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving?'Creating...':'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {load?<div className="pg-load"><div className="spin lg"/></div>:(
        <div className="course-grid">
          {courses.map(c=>(
            <div key={c._id} className="course-card">
              <div className="cc-top">
                <div className="cc-av">{c.subject?.[0]?.toUpperCase()}</div>
                <div className="cc-info"><h4>{c.name}</h4><p>{c.subject}</p></div>
                <span className={`badge ${c.transcriptStatus==='done'?'green':c.transcriptStatus==='processing'?'orange':'gray'}`}>{c.transcriptStatus==='done'?'✓ Ready':c.transcriptStatus==='processing'?'Processing':'No audio'}</span>
              </div>
              {c.description&&<p className="cc-desc">{c.description}</p>}
              <div className="cc-meta"><span>👥 {c.enrolledRollNos?.length||0}</span><span>🎵 {c.audioFile?.originalName||'No audio'}</span></div>
              <div className="cc-actions">
                <button className="btn-sm btn-primary" onClick={()=>setDetail(c)}>Manage</button>
                <button className="btn-sm btn-ghost" onClick={()=>onAnalytics(c)}>Analytics</button>
                <button className="btn-sm btn-red" onClick={e=>del(c._id,e)}>Delete</button>
              </div>
            </div>
          ))}
          {courses.length===0&&<div className="empty-state"><p>📚 No courses yet.</p><button className="btn-primary" onClick={()=>setShowCreate(true)}>Create First Course</button></div>}
        </div>
      )}
    </div>
  );
}
