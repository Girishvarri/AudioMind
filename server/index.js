const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const dotenv   = require('dotenv');
const path     = require('path');
const fs       = require('fs');
dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL||'http://localhost:3000', credentials:true }));
app.use(express.json({ limit:'50mb' }));
app.use(express.urlencoded({ extended:true, limit:'50mb' }));

const up = path.join(__dirname,'uploads');
if (!fs.existsSync(up)) fs.mkdirSync(up,{recursive:true});

app.use('/api/auth',    require('./routes/auth'));
app.use('/api/admin',   require('./routes/admin'));
app.use('/api/student', require('./routes/student'));
app.get('/api/health',  (req,res)=>res.json({ok:true}));

mongoose.connect(process.env.MONGODB_URI||'mongodb://localhost:27017/eduplatform3')
  .then(async () => {
    console.log('✅ MongoDB connected');
    const User=require('./models/User'), bcrypt=require('bcryptjs');
    if (!(await User.findOne({role:'admin'}))) {
      await User.create({name:'Admin',email:'admin@edu.com',password:await bcrypt.hash('admin123',10),role:'admin'});
      console.log('✅ Admin seeded: admin@edu.com / admin123');
    }
  }).catch(e=>console.error('❌ DB:',e.message));

const PORT = process.env.PORT||5000;
app.listen(PORT,()=>console.log(`🚀 http://localhost:${PORT}`));
