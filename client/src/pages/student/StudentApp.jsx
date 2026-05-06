// StudentApp.jsx
import React, { useState } from 'react';
import { useAuth } from '../../App';
import StudentHome   from './StudentHome';
import CourseContent from './CourseContent';

export default function StudentApp() {
  const { user, logout } = useAuth();
  const [sel, setSel] = useState(null);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sb-brand"><div className="sb-dot"/><div><p className="sb-name">EduPlatform</p><p className="sb-sub">Student Portal</p></div></div>
        <nav className="sb-nav">
          <div className="sb-group">
            <p className="sb-section">MY LEARNING</p>
            <button className={`sb-item ${!sel?'active':''}`} onClick={()=>setSel(null)}>📚 My Courses</button>
            {sel&&<button className="sb-item" style={{fontSize:12,opacity:.7}}>▶ {sel.name}</button>}
          </div>
        </nav>
        <div className="sb-foot">
          <div className="sb-user-row"><div className="sb-av">{user.name[0]}</div><div><p className="sb-uname">{user.name}</p><p className="sb-email">Roll: {user.rollNo}</p></div></div>
          <button className="sb-logout" onClick={logout}>Logout</button>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar"><span>Welcome, <strong>{user.name}</strong></span><div className="tb-right"><span className="tb-badge" style={{background:'#22c55e'}}>Student</span><span style={{fontSize:12,color:'#64748b'}}>Roll: {user.rollNo}</span></div></header>
        <main className="main-area">{sel?<CourseContent course={sel} onBack={()=>setSel(null)}/>:<StudentHome onSelect={setSel}/>}</main>
      </div>
    </div>
  );
}
