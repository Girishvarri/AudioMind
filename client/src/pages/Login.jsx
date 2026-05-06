import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

export default function Login() {
  const { login } = useAuth();
  const [tab,  setTab]  = useState('admin');
  const [form, setForm] = useState({ email:'admin@edu.com', password:'admin123', rollNo:'' });
  const [err,  setErr]  = useState('');
  const [load, setLoad] = useState(false);

  const submit = async e => {
    e.preventDefault(); setErr(''); setLoad(true);
    try {
      const ep  = tab==='admin' ? '/api/auth/admin-login' : '/api/auth/student-login';
      const pay = tab==='admin' ? {email:form.email,password:form.password} : {rollNo:form.rollNo,password:form.password};
      const res = await axios.post(ep, pay);
      login(res.data.user, res.data.token);
    } catch(e) { setErr(e.response?.data?.error || 'Login failed'); }
    finally { setLoad(false); }
  };

  return (
    <div className="login-root">
      <div className="login-left">
        <div className="ll-inner">
          <div className="ll-logo">
            <div className="ll-logo-dot" />
            <span>EduPlatform</span>
          </div>
          <h1>AI-Powered<br/>Learning Analytics</h1>
          <p>Complete learning management with real-time analytics, audio transcription, and AI-generated study materials.</p>
          <div className="ll-stats">
            {[['5','Content Types'],['Real-time','Analytics'],['100%','AI Powered'],['∞','Quiz Attempts']].map(([v,l])=>(
              <div key={l} className="ll-stat"><span className="ll-sv">{v}</span><span className="ll-sl">{l}</span></div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="lc">
          <div className="lc-brand">
            <div className="ll-logo-dot sm" />
            <span>EduPlatform</span>
          </div>
          <h2>Sign in</h2>
          <p className="lc-sub">Access your admin or student portal</p>

          <div className="ptabs">
            <button className={`ptab ${tab==='admin'?'a':''}`} onClick={()=>{setTab('admin');setErr('')}}>
              Admin Portal
            </button>
            <button className={`ptab ${tab==='student'?'a':''}`} onClick={()=>{setTab('student');setErr('')}}>
              Student Portal
            </button>
          </div>

          <form onSubmit={submit}>
            {tab==='admin' ? (
              <div className="fg">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="admin@edu.com" required/>
              </div>
            ) : (
              <div className="fg">
                <label>Roll Number</label>
                <input value={form.rollNo} onChange={e=>setForm({...form,rollNo:e.target.value})} placeholder="e.g. CS2024001" required/>
              </div>
            )}
            <div className="fg">
              <label>Password</label>
              <input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="••••••••" required/>
            </div>
            {err && <div className="lerr">⚠ {err}</div>}
            <button type="submit" className="lbtn" disabled={load}>
              {load ? <><span className="spin sm"/>Signing in...</> : `Sign in →`}
            </button>
          </form>
          {tab==='admin' && <p className="lhint">Default: admin@edu.com / admin123</p>}
        </div>
      </div>
    </div>
  );
}
