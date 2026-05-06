// StudentManager.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../App';

export default function StudentManager() {
  const { token } = useAuth();
  const [students, setStudents] = useState([]);
  const [load, setLoad] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name:'', rollNo:'', password:'' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [search, setSearch] = useState('');
  const H = { Authorization:`Bearer ${token}` };

  useEffect(()=>{ axios.get('/api/admin/students',{headers:H}).then(r=>setStudents(r.data)).catch(console.error).finally(()=>setLoad(false)); },[]);

  const create = async e => {
    e.preventDefault(); setSaving(true); setErr('');
    try { const r=await axios.post('/api/admin/students',form,{headers:H}); setStudents([r.data,...students]); setForm({name:'',rollNo:'',password:''}); setModal(false); }
    catch(e){ setErr(e.response?.data?.error||'Failed'); } finally{ setSaving(false); }
  };
  const del = async id => {
    if (!window.confirm('Delete?')) return;
    await axios.delete(`/api/admin/students/${id}`,{headers:H});
    setStudents(students.filter(s=>s._id!==id));
  };

  const filtered = students.filter(s=>s.rollNo?.toLowerCase().includes(search.toLowerCase())||s.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="pg">
      <div className="pg-hd"><div><h1>Students</h1><p>{students.length} registered</p></div><button className="btn-primary" onClick={()=>setModal(true)}>+ Add Student</button></div>
      {modal&&(
        <div className="overlay" onClick={()=>setModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-hd"><h3>Add Student</h3><button onClick={()=>setModal(false)}>✕</button></div>
            <form onSubmit={create} className="modal-body">
              <div className="fg"><label>Full Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
              <div className="fg"><label>Roll Number *</label><input value={form.rollNo} onChange={e=>setForm({...form,rollNo:e.target.value})} placeholder="e.g. CS2024001" required/></div>
              <div className="fg"><label>Password <span style={{fontWeight:300,fontSize:11}}>(default: roll number)</span></label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div>
              {err&&<p className="form-err">{err}</p>}
              <div className="modal-actions"><button type="button" className="btn-ghost" onClick={()=>setModal(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving?'Adding...':'Add'}</button></div>
            </form>
          </div>
        </div>
      )}
      <input className="search-inp" style={{marginBottom:16,width:'100%',maxWidth:400}} placeholder="🔍 Search..." value={search} onChange={e=>setSearch(e.target.value)}/>
      {load?<div className="pg-load"><div className="spin lg"/></div>:(
        <table className="data-table">
          <thead><tr><th>#</th><th>Name</th><th>Roll Number</th><th>MongoDB _id</th><th>Added</th><th></th></tr></thead>
          <tbody>
            {filtered.map((s,i)=>(
              <tr key={s._id}>
                <td style={{color:'#64748b'}}>{i+1}</td>
                <td><div style={{display:'flex',alignItems:'center',gap:8}}><div className="stu-av-sm">{s.name[0]}</div>{s.name}</div></td>
                <td><span className="roll-tag">{s.rollNo}</span></td>
                <td style={{fontFamily:'monospace',fontSize:11,color:'#64748b'}}>{s._id?.toString()}</td>
                <td style={{fontSize:12,color:'#64748b'}}>{new Date(s.createdAt).toLocaleDateString()}</td>
                <td><button className="btn-sm btn-red" onClick={()=>del(s._id)}>Delete</button></td>
              </tr>
            ))}
            {filtered.length===0&&<tr><td colSpan={6} style={{textAlign:'center',color:'#64748b',padding:24}}>No students found</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
