const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const nodemailer = require('nodemailer');

const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

async function sendVerificationEmail(user){
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  const token = jwt.sign({id:user._id}, JWT_SECRET, {expiresIn:'3d'});
  const url = `${process.env.BASE_URL || 'http://localhost:4000'}/api/auth/verify/${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: user.email,
    subject: 'Verify your StudyMate account',
    html: `<p>Click <a href="${url}">here</a> to verify your account.</p>`
  });
}

router.post('/signup', async (req,res)=>{
  const {name,email,password} = req.body;
  if(!email || !password) return res.json({message:'Missing fields'});

  try {
    const existing = await User.findOne({email});
    if(existing) return res.json({message:'Email already exists'});

    const hashed = await bcrypt.hash(password,10);
    const user = await User.create({name,email,password:hashed});
    await sendVerificationEmail(user);

    return res.json({ok:true});
  } catch(e) {
    console.error(e);
    return res.status(500).json({message:'Server error'});
  }
});

router.get('/verify/:token', async (req,res)=>{
  try {
    const payload = jwt.verify(req.params.token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if(!user) return res.send('Invalid verification link');
    user.verified = true;
    await user.save();
    res.send('✅ Email verified. You can close this tab.');
  } catch(e) {
    res.send('❌ Invalid or expired link');
  }
});

router.post('/login', async (req,res)=>{
  const {email,password} = req.body;
  const user = await User.findOne({email});
  if(!user) return res.status(401).json({message:'Invalid credentials'});

  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(401).json({message:'Invalid credentials'});
  if(!user.verified) return res.status(403).json({message:'Email not verified'});

  const token = jwt.sign({id:user._id}, JWT_SECRET, {expiresIn:'7d'});
  res.json({token});
});

router.get('/me', async (req,res)=>{
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).end();
  const token = auth.split(' ')[1];
  try {
    const p = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(p.id).select('-password');
    res.json({user});
  } catch(e) {
    res.status(401).end();
  }
});

module.exports = router;
