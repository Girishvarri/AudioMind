import React, { useState } from 'react';
import { useAuth } from '../../App';
import Dashboard          from './Dashboard';
import StudentEngagement  from './StudentEngagement';
import {LearningBehavior}   from './LearningBehavior';
import ContentUtilization from './ContentUtilization';
import AssessmentPerf     from './AssessmentPerf';
import AtRiskStudents     from './AtRiskStudents';
import CourseManager      from './CourseManager';
import StudentManager     from './StudentManager';
import CourseAnalytics    from './CourseAnalytics';

const MENU = [
  { section:'OVERVIEW', items:[
    { id:'dashboard',    label:'Dashboard'         },
  ]},
  { section:'ACADEMIC SETUP', items:[
    { id:'courses',      label:'Courses'           },
    { id:'students',     label:'Students'          },
  ]},
  { section:'ENGAGEMENT & ANALYTICS', items:[
    { id:'engagement',   label:'Student Engagement'},
    { id:'behavior',     label:'Learning Behavior' },
    { id:'utilization',  label:'Content Utilization'},
  ]},
  { section:'ASSESSMENT & RISK', items:[
    { id:'assessment',   label:'Assessment Performance'},
    { id:'at-risk',      label:'At-Risk Student Identification'},
  ]},
];

export default function AdminApp() {
  const { user, logout } = useAuth();
  const [page,   setPage]   = useState('dashboard');
  const [selCourse, setSel] = useState(null);

  const go = (p, c=null) => { setPage(p); if(c!==null) setSel(c); };

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sb-brand">
          <div className="sb-dot"/>
          <div>
            <p className="sb-name">EduPlatform</p>
            <p className="sb-sub">Admin Dashboard</p>
          </div>
        </div>
        <nav className="sb-nav">
          {MENU.map(group=>(
            <div key={group.section} className="sb-group">
              <p className="sb-section">{group.section}</p>
              {group.items.map(item=>(
                <button key={item.id}
                  className={`sb-item ${page===item.id||page===item.id+'-detail'?'active':''}`}
                  onClick={()=>go(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sb-foot">
          <div className="sb-user-row">
            <div className="sb-av">{user.name[0]}</div>
            <div>
              <p className="sb-uname">{user.name}</p>
              <p className="sb-email">{user.email}</p>
            </div>
          </div>
          <button className="sb-logout" onClick={logout}>Logout</button>
        </div>
      </aside>

      {/* Top Bar */}
      <div className="app-body">
        <header className="topbar">
          <span>Welcome, <strong>{user.email}</strong></span>
          <div className="tb-right">
            <span className="tb-badge">Admin</span>
            <button className="tb-logout" onClick={logout}>Logout</button>
          </div>
        </header>

        <main className="main-area">
          {page==='dashboard'   && <Dashboard onViewCourse={c=>go('course-detail',c)}/>}
          {page==='courses'     && <CourseManager onAnalytics={c=>go('course-detail',c)}/>}
          {page==='students'    && <StudentManager/>}
          {page==='engagement'  && <StudentEngagement/>}
          {page==='behavior'    && <LearningBehavior/>}
          {page==='utilization' && <ContentUtilization/>}
          {page==='assessment'  && <AssessmentPerf/>}
          {page==='at-risk'     && <AtRiskStudents/>}
          {page==='course-detail' && selCourse && <CourseAnalytics course={selCourse} onBack={()=>go('courses')}/>}
        </main>
      </div>
    </div>
  );
}
