import React, { useState, useCallback } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../../App';

const TABS=[
  {id:'summary',       icon:'📝', label:'Summary'},
  {id:'documentation', icon:'📄', label:'Documentation'},
  {id:'podcast',       icon:'🎙️', label:'Podcast'},
  {id:'flashcards',    icon:'🃏', label:'Flashcards'},
  {id:'quiz',          icon:'🧠', label:'Quiz'},
  {id:'checksheet',    icon:'📋', label:'Checksheet'},
];
const MSGS={
  summary:['Analysing content...','Building summary...'],
  documentation:['Structuring sections...','Writing docs...'],
  podcast:['Writing dialogue...','Crafting script...'],
  flashcards:['Identifying concepts...','Writing cards...'],
  quiz:['Designing questions...','Finalising quiz...'],
  checksheet:['Building cheatsheet...','Adding reference tables...'],
};

// ── Flashcard component ───────────────────────────────────────────
function Flashcard({ index, question, answer }) {
  const [f, setF] = useState(false);
  return (
    <div className={`fc-card ${f?'flipped':''}`} onClick={()=>setF(!f)}>
      <div className="fc-inner">
        <div className="fc-front"><span className="fc-num">Q{index}</span><p>{question}</p><span className="fc-hint">Tap →</span></div>
        <div className="fc-back"><span className="fc-num">A{index}</span><p>{answer}</p><span className="fc-hint">Tap to flip</span></div>
      </div>
    </div>
  );
}

// ── Quiz component ────────────────────────────────────────────────
function Quiz({ questions=[], courseId, token }) {
  const OPTS=['A','B','C','D'], TIME=25;
  const [phase, setPhase] = useState('intro');
  const [cur, setCur]   = useState(0);
  const [sel, setSel]   = useState(null);
  const [ans, setAns]   = useState([]);
  const [tl,  setTl]    = useState(TIME);
  const [run, setRun]   = useState(false);
  const [myResults, setMyResults] = useState([]);
  const startTime = React.useRef(Date.now());

  React.useEffect(()=>{
    if (!run||phase!=='playing') return;
    if (tl===0){ next(null); return; }
    const t=setTimeout(()=>setTl(x=>x-1),1000);
    return ()=>clearTimeout(t);
  },[tl,run,phase]);

  React.useEffect(()=>{
    // Load my results
    axios.get(`/api/student/quiz-results/${courseId}`,{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setMyResults(r.data)).catch(console.error);
  },[courseId]);

  const start=()=>{ setPhase('playing'); setCur(0); setAns([]); setSel(null); setTl(TIME); setRun(true); startTime.current=Date.now(); };

  const next=useCallback(choice=>{
    const q=questions[cur], picked=choice!==undefined?choice:sel;
    const newAns=[...ans,{questionIndex:cur,selected:picked,correct:q.correct,isRight:picked===q.correct}];
    setAns(newAns); setSel(null);
    if (cur+1>=questions.length){
      setPhase('result'); setRun(false);
      const timeTaken=Math.round((Date.now()-startTime.current)/1000);
      axios.post('/api/student/submit-quiz',{courseId,answers:newAns,timeTaken},{headers:{Authorization:`Bearer ${token}`}})
        .then(r=>{ setMyResults(prev=>[r.data.attempt,...prev]); }).catch(console.error);
    } else { setCur(c=>c+1); setTl(TIME); }
  },[cur,sel,ans,questions,courseId,token]);

  const score=ans.filter(a=>a.isRight).length;
  const pct=questions.length>0?Math.round(score/questions.length*100):0;
  const grade=pct>=90?{l:'Excellent! 🏆',c:'#22c55e'}:pct>=70?{l:'Good Job! 👍',c:'#6366f1'}:pct>=50?{l:'Keep Going! 💪',c:'#f59e0b'}:{l:'Try Again! 📚',c:'#ef4444'};

  if (phase==='intro') return (
    <div className="quiz-wrap">
      <div className="quiz-intro">
        <div style={{fontSize:48}}>🧠</div>
        <h2>Test Your Knowledge</h2>
        <p style={{color:'#94a3b8'}}>{questions.length} questions · {TIME}s per question</p>
        {myResults.length>0&&(
          <div className="my-results">
            <h4>My Attempt History ({myResults.length})</h4>
            <div className="mr-list">
              {myResults.map((a,i)=>(
                <div key={i} className="mr-row">
                  <span>Attempt #{a.attemptNumber}</span>
                  <span className={`pct-tag ${a.percentage>=60?'active':''}`}>{a.percentage}%</span>
                  <span style={{fontSize:11,color:'#64748b'}}>{new Date(a.completedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <button className="btn-primary lg" onClick={start}>Start Quiz →</button>
      </div>
    </div>
  );

  if (phase==='playing') {
    const q=questions[cur];
    return (
      <div className="quiz-play">
        <div className="qp-bar"><span>Q{cur+1}/{questions.length}</span><span>Score: {score}</span><span className={`qp-t ${tl<=5?'red':''}`}>⏱ {tl}s</span></div>
        <div className="qp-ttrack"><div className="qp-tfill" style={{width:`${(tl/TIME)*100}%`,background:tl<=5?'#ef4444':'#6366f1',transition:'width 1s linear'}}/></div>
        <div className="qp-dots">{questions.map((_,i)=><span key={i} className={`qd ${i<cur?(ans[i]?.isRight?'r':'w'):i===cur?'a':''}`}/>)}</div>
        <div className="qp-q"><p className="qn">Q{cur+1}</p><p>{q.question}</p></div>
        <div className="qp-opts">
          {OPTS.map(o=>{
            const isSel=sel===o, isC=q.correct===o;
            let cls='qp-opt'; if(sel!==null) cls+=isC?' correct':isSel?' wrong':' faded';
            return (
              <button key={o} className={cls} onClick={()=>{ if(sel===null){setSel(o);setRun(false);} }} disabled={sel!==null}>
                <span className="ol">{o}</span><span>{q.options[o]}</span>
                {sel!==null&&isC&&<span className="oi">✓</span>}
                {sel!==null&&isSel&&!isC&&<span className="oi">✗</span>}
              </button>
            );
          })}
        </div>
        {sel!==null&&<div className="qp-fb"><div className={sel===q.correct?'fb-ok':'fb-no'}><strong>{sel===q.correct?'✅ Correct!':'❌ Answer: '+q.correct}</strong>{q.explanation&&<p>{q.explanation}</p>}</div><button className="btn-primary" onClick={()=>next(sel)}>{cur+1>=questions.length?'See Results →':'Next →'}</button></div>}
      </div>
    );
  }

  return (
    <div className="quiz-result">
      <div className="qr-ring" style={{borderColor:grade.c}}><span style={{color:grade.c,fontSize:32,fontWeight:700}}>{pct}%</span><span style={{color:'#64748b',fontSize:13}}>{score}/{questions.length}</span></div>
      <h2 style={{color:grade.c}}>{grade.l}</h2>
      <div className="qr-st">
        {[{l:'Correct',v:score,c:'#22c55e'},{l:'Wrong',v:questions.length-score,c:'#ef4444'},{l:'Total',v:questions.length,c:'#6366f1'}].map(s=>(
          <div key={s.l} className="qrs"><span style={{color:s.c,fontSize:28,fontWeight:700}}>{s.v}</span><span style={{fontSize:12,color:'#94a3b8'}}>{s.l}</span></div>
        ))}
      </div>
      <div className="qr-btns">
        <button className="btn-ghost" onClick={start}>🔄 Try Again</button>
      </div>
      {myResults.length>0&&<div className="my-results"><h4>All My Attempts</h4><div className="mr-list">{myResults.map((a,i)=><div key={i} className="mr-row"><span>#{a.attemptNumber}</span><span className={`pct-tag ${a.percentage>=60?'active':''}`}>{a.percentage}%</span><span style={{fontSize:11,color:'#64748b'}}>{new Date(a.completedAt).toLocaleString()}</span></div>)}</div></div>}
    </div>
  );
}

// ── CourseContent main component ─────────────────────────────────
export default function CourseContent({ course, onBack }) {
  const { token } = useAuth();
  const [active, setActive]     = useState('summary');
  const [generated, setGenerated] = useState({});
  const [loadTab, setLoadTab]   = useState(null);
  const [loadMsg, setLoadMsg]   = useState('');
  const [errors, setErrors]     = useState({});
  const [copied, setCopied]     = useState('');
  const [myStats, setMyStats]   = useState(null);

  React.useEffect(()=>{
    axios.get(`/api/student/courses/${course._id}/my-analytics`,{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>setMyStats(r.data)).catch(()=>{});
  },[course._id]);

  const generate=useCallback(async type=>{
    setLoadTab(type); setErrors(e=>({...e,[type]:null}));
    const msgs=MSGS[type]||['Generating...']; let idx=0; setLoadMsg(msgs[0]);
    const iv=setInterval(()=>{ idx=(idx+1)%msgs.length; setLoadMsg(msgs[idx]); },2500);
    try {
      const res=await axios.post('/api/student/generate',{courseId:course._id,type,sessionDuration:30},{headers:{Authorization:`Bearer ${token}`},timeout:120000});
      setGenerated(prev=>({...prev,[type]:res.data.content}));
    } catch(e){ setErrors(er=>({...er,[type]:e.response?.data?.error||'Generation failed.'})); }
    finally{ clearInterval(iv); setLoadTab(null); setLoadMsg(''); }
  },[course._id,token]);

  const handleTab=id=>{ setActive(id); if(!generated[id]) generate(id); };

  const copy=(c,k)=>{ navigator.clipboard.writeText(typeof c==='string'?c:JSON.stringify(c,null,2)); setCopied(k); setTimeout(()=>setCopied(''),2000); };
  const dl=(c,fn)=>{ const t=typeof c==='string'?c:JSON.stringify(c,null,2); const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob([t],{type:'text/plain'})),download:fn}); a.click(); };
  const cur=TABS.find(t=>t.id===active);

  return (
    <div className="pg">
      <div className="pg-hd">
        <div><button className="back-link" onClick={onBack}>← My Courses</button><h1>{course.name}</h1><p>{course.subject}</p></div>
      </div>

      {/* My usage stats */}
      {myStats&&(
        <div className="my-stats-bar">
          {TABS.map(t=>{
            const s=myStats.contentStats?.[t.id];
            return s?<span key={t.id} className="msb-item">{t.icon} {t.id}: <strong>{s.count}×</strong></span>:null;
          })}
        </div>
      )}

      {/* Output tabs */}
      <div className="out-tabs">
        {TABS.map(t=>{
          const isDone=!!generated[t.id], isLoad=loadTab===t.id;
          const cnt=myStats?.contentStats?.[t.id]?.count||0;
          return (
            <button key={t.id} className={`out-tab ${active===t.id?'active':''} ${isDone?'done':''}`} onClick={()=>handleTab(t.id)}>
              {isLoad?<span className="tab-spin"/>:t.icon} {t.label}
              {isDone&&<span className="tc">✓</span>}
              {cnt>0&&<span className="cnt-badge">{cnt}</span>}
            </button>
          );
        })}
      </div>

      <div className="out-body">
        {loadTab===active&&<div className="gen-loading"><div className="gen-ring"/><p className="gen-msg">{loadMsg}</p><p className="gen-sub">Generating with LLaMA 3.3 70B...</p></div>}
        {errors[active]&&loadTab!==active&&<div className="err-box">⚠ {errors[active]} <button onClick={()=>{setErrors(e=>({...e,[active]:null}));generate(active);}}>🔄 Retry</button></div>}
        {!generated[active]&&loadTab!==active&&!errors[active]&&(
          <div className="gen-prompt">
            <div className="gp-icon">{cur?.icon}</div>
            <h3>{cur?.label}</h3>
            <p style={{color:'#94a3b8',fontSize:14,maxWidth:420,textAlign:'center'}}>Click to generate. Every open is tracked for your learning analytics.</p>
            <button className="btn-primary lg" onClick={()=>generate(active)} disabled={!course.transcript&&course.transcriptStatus!=='done'}>
              {course.transcriptStatus==='done'?`✨ Generate ${cur?.label}`:'⚠ Audio not ready yet'}
            </button>
          </div>
        )}

        {active==='summary'&&generated.summary&&<><div className="content-actions"><button className="act-btn" onClick={()=>copy(generated.summary,'s')}>{copied==='s'?'✅ Copied!':'📋 Copy'}</button><button className="act-btn" onClick={()=>dl(generated.summary,`summary-${course.name}.md`)}>💾 Download</button></div><div className="content-box md-box"><ReactMarkdown>{generated.summary}</ReactMarkdown></div></>}
        {active==='documentation'&&generated.documentation&&<><div className="content-actions"><button className="act-btn" onClick={()=>copy(generated.documentation,'d')}>{copied==='d'?'✅ Copied!':'📋 Copy'}</button><button className="act-btn" onClick={()=>dl(generated.documentation,`docs-${course.name}.md`)}>💾 Download</button></div><div className="content-box md-box"><ReactMarkdown>{generated.documentation}</ReactMarkdown></div></>}
        {active==='checksheet'&&generated.checksheet&&<><div className="content-actions"><button className="act-btn" onClick={()=>copy(generated.checksheet,'c')}>{copied==='c'?'✅ Copied!':'📋 Copy'}</button></div><div className="content-box md-box"><ReactMarkdown>{generated.checksheet}</ReactMarkdown></div></>}
        {active==='podcast'&&generated.podcast&&(
          <div className="content-box podcast-box">
            {generated.podcast.split('\n').map((line,i)=>{
              const isA=line.startsWith('Alex:'), isJ=line.startsWith('Jamie:');
              if (!line.trim()) return <br key={i}/>;
              if (isA||isJ) return <div key={i} className={`dline ${isA?'alex':'jamie'}`}><span className="spk-av">{isA?'🎤':'🎧'}</span><div className="spk-bubble"><span className="spk-name">{isA?'Alex':'Jamie'}</span><p>{line.replace(/^(Alex|Jamie):/,'').trim()}</p></div></div>;
              return <p key={i} className="narration">{line}</p>;
            })}
          </div>
        )}
        {active==='flashcards'&&Array.isArray(generated.flashcards)&&(
          <div className="fc-section">
            <p style={{marginBottom:16,fontSize:13,color:'#94a3b8'}}>{generated.flashcards.length} flashcards · click to flip</p>
            <div className="fc-grid">{generated.flashcards.map((c,i)=><Flashcard key={i} index={i+1} question={c.question} answer={c.answer}/>)}</div>
          </div>
        )}
        {active==='quiz'&&Array.isArray(generated.quiz)&&(
          <Quiz questions={generated.quiz} courseId={course._id} token={token}/>
        )}
      </div>
    </div>
  );
}
