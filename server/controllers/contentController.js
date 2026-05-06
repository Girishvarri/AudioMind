const Groq       = require('groq-sdk');
const Course     = require('../models/Course');
const GenContent = require('../models/GeneratedContent');
const Analytics  = require('../models/Analytics');
const QuizAttempt= require('../models/QuizAttempt');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function callLLM(sys, user, json=false) {
  const opts = { model:'llama-3.3-70b-versatile', messages:[{role:'system',content:sys},{role:'user',content:user}], temperature:0.5, max_tokens:4096 };
  if (json) opts.response_format = { type:'json_object' };
  return (await groq.chat.completions.create(opts)).choices[0].message.content.trim();
}

const PROMPTS = {
  summary: async t => callLLM(
    `World-class educator. Comprehensive summary — minimum 700 words. Rich markdown with emojis.
## 🎯 Core Idea \n## 📌 Major Topics Covered (every topic, 3–4 sentences)\n## 💡 Key Concepts Explained (plain English + analogy + example)\n## 🔗 How Everything Connects\n## 📊 Important Facts & Details\n## ⚡ Key Takeaways (8–10 points)\nBe thorough. Bold key terms.`,
    `Summarize:\n\n${t}`),

  documentation: async t => callLLM(
    `Senior tech writer. EXHAUSTIVE docs — minimum 1000 words, rich Markdown.
# [Title]\n## 📋 Overview\n## 🏗️ Core Concepts\n## 📖 Detailed Analysis\n## 📊 Key Terms Table (| Term | Definition | Example |)\n## 💼 Practical Applications (5+)\n## ⚠️ Common Mistakes (4+)\n## 🎓 Advanced Insights\n## 📚 Quick Reference`,
    `Document:\n\n${t}`),

  podcast: async t => callLLM(
    `Award-winning podcast producer. FULL-LENGTH script — minimum 1500 words.
Hosts: Alex (curious, enthusiastic) and Jamie (knowledgeable, stories).
COLD OPEN → INTRO → SEGMENT 1 (Basics) → SEGMENT 2 (Deeper) → SEGMENT 3 (Real World) → SEGMENT 4 (Surprises) → OUTRO
Format: "Alex: [dialogue]" and "Jamie: [dialogue]". 4–6 sentences per turn. Include [laughs],[excited],[pauses].`,
    `Podcast script:\n\n${t}`),

  flashcards: async t => {
    const raw = await callLLM(
      `Learning scientist. 15 flashcards. Mix: definitions, explain why, compare, examples.
Answers: 4–6 sentences — direct + WHY/HOW + example + nuance.
Return ONLY valid JSON: {"flashcards":[{"question":"...","answer":"..."}]}`,
      `Flashcards:\n\n${t}`, true);
    try { const p=JSON.parse(raw); return p.flashcards||p; }
    catch { const m=raw.match(/\[[\s\S]*\]/); return m?JSON.parse(m[0]):[]; }
  },

  quiz: async t => {
    const raw = await callLLM(
      `Assessment expert. 10 MCQ. 3 easy, 4 medium, 3 hard. Plausible distractors. 4–5 sentence explanations.
Return ONLY valid JSON: {"quiz":[{"question":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct":"B","explanation":"...","difficulty":"medium"}]}`,
      `Quiz:\n\n${t}`, true);
    try { const p=JSON.parse(raw); return p.quiz||p; }
    catch { const m=raw.match(/\[[\s\S]*\]/); return m?JSON.parse(m[0]):[]; }
  },

  checksheet: async t => callLLM(
    `Expert educator. Create a comprehensive CHECKSHEET/CHEATSHEET — a quick-reference study guide.
Format with rich markdown:
# 📋 Quick Reference Cheatsheet
## 🔑 Key Terms & Definitions (table format: | Term | Definition |)
## ⚡ Core Formulas / Rules / Principles
## 📝 Step-by-Step Processes (numbered)
## 💡 Important Notes & Exceptions
## 🚫 Common Mistakes to Avoid
## 🎯 Memory Aids & Mnemonics
Make it concise but comprehensive — perfect for last-minute review.`,
    `Checksheet for:\n\n${t}`),
};

// POST /api/content/generate
exports.generate = async (req, res) => {
  try {
    const { courseId, type, sessionDuration=0 } = req.body;
    if (!courseId||!type) return res.status(400).json({ error:'courseId and type required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error:'Course not found' });

    const isAdmin   = req.user.role==='admin';
    const isStudent = course.enrolledRollNos.includes(req.user.rollNo);
    if (!isAdmin&&!isStudent) return res.status(403).json({ error:'Not enrolled' });
    if (!course.transcript) return res.status(400).json({ error:'No transcript yet' });

    // Track EVERY open (student only)
    if (req.user.role==='student') {
      await Analytics.create({
        courseId, studentId:req.user._id,
        studentDbId: req.user._id.toString(),
        rollNo: req.user.rollNo,
        studentName: req.user.name,
        type, sessionDuration
      });
    }

    // Check cache
    const cached = await GenContent.findOne({ courseId, type });
    if (cached) return res.json({ success:true, type, content:cached.content, cached:true });

    // Generate
    const fn = PROMPTS[type];
    if (!fn) return res.status(400).json({ error:`Unknown type: ${type}` });
    const content = await fn(course.transcript);

    await GenContent.findOneAndUpdate({ courseId, type }, { courseId, type, content }, { upsert:true, new:true });
    res.json({ success:true, type, content, cached:false });
  } catch (e) { res.status(500).json({ error:e.message }); }
};

// POST /api/content/submit-quiz — save quiz result
exports.submitQuiz = async (req, res) => {
  try {
    const { courseId, answers, timeTaken } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error:'Course not found' });

    const score   = answers.filter(a=>a.isRight).length;
    const totalQ  = answers.length;
    const pct     = Math.round(score/totalQ*100);

    // Attempt number
    const prevAttempts = await QuizAttempt.countDocuments({ courseId, studentId:req.user._id });

    const attempt = await QuizAttempt.create({
      courseId, studentId:req.user._id,
      rollNo:req.user.rollNo, studentName:req.user.name,
      answers, score, totalQ, percentage:pct,
      timeTaken, attemptNumber:prevAttempts+1
    });
    res.json({ success:true, attempt });
  } catch (e) { res.status(500).json({ error:e.message }); }
};

// GET /api/content/my-quiz-results/:courseId
exports.getMyQuizResults = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ courseId:req.params.courseId, studentId:req.user._id })
      .sort({ completedAt:-1 }).lean();
    res.json(attempts);
  } catch (e) { res.status(500).json({ error:e.message }); }
};
