require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const path = require('path');

const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server, {cors:{origin:'*'}});

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

// serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studymate')
  .then(()=>console.log('✅ MongoDB connected'))
  .catch(err=>console.error(err));

const PORT = process.env.PORT || 4000;
server.listen(PORT, ()=>console.log(`🚀 Server running on port ${PORT}`));

io.on('connection', socket=>{
  console.log('socket connected', socket.id);
  socket.on('join-room', room=>socket.join(room));
  socket.on('help-request', data=> io.to('help').emit('new-help', data));
});
