# 🏗️ GUIDA: Separazione Frontend/Backend

## 📋 Obiettivo

Dividere il progetto monolitico in due repository separati:
- **backend**: API Node.js/Express
- **frontend**: React SPA (Single Page Application)

---

## 🎯 STEP 1: Ristruttura Backend

### 1. Crea Struttura Modulare

```
social-network-backend/
├── src/
│   ├── models/
│   │   ├── Utente.js
│   │   └── Post.js
│   ├── routes/
│   │   ├── utenti.js
│   │   └── posts.js
│   ├── config/
│   │   └── database.js
│   └── app.js
├── server.js
├── package.json
├── .env.local
├── .env.example
└── docker-compose.yml
```

### 2. Estrai i Modelli

**src/models/Utente.js**
```javascript
const mongoose = require('mongoose');

const utenteSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  nome: { type: String, required: true },
  cognome: { type: String, required: true },
  dataNascita: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Utente', utenteSchema);
```

**src/models/Post.js**
```javascript
const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  utenteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Utente', required: true },
  messaggio: { type: String, required: true },
  urlMedia: { type: String, default: null },
  tipoMedia: { type: String, default: null },
  dataPubblicazione: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 }
});

module.exports = mongoose.model('Post', postSchema);
```

### 3. Estrai le Routes

**src/routes/utenti.js**
```javascript
const express = require('express');
const router = express.Router();
const Utente = require('../models/Utente');

// GET - Tutti gli utenti
router.get('/', async (req, res) => {
  try {
    const utenti = await Utente.find().sort({ createdAt: -1 });
    res.json({ success: true, data: utenti, count: utenti.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET - Utente specifico
router.get('/:id', async (req, res) => {
  try {
    const utente = await Utente.findById(req.params.id);
    if (!utente) {
      return res.status(404).json({ success: false, message: 'Utente non trovato' });
    }
    res.json({ success: true, data: utente });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST - Crea utente
router.post('/', async (req, res) => {
  try {
    const { username, email, nome, cognome, dataNascita } = req.body;
    
    if (!username || !email || !nome || !cognome) {
      return res.status(400).json({ 
        success: false, 
        message: 'Campi obbligatori mancanti' 
      });
    }
    
    const esistente = await Utente.findOne({ username });
    if (esistente) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username già esistente' 
      });
    }
    
    const nuovoUtente = new Utente({ username, email, nome, cognome, dataNascita });
    await nuovoUtente.save();
    
    res.status(201).json({ 
      success: true, 
      message: 'Utente creato', 
      data: nuovoUtente 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT - Aggiorna utente
router.put('/:id', async (req, res) => {
  try {
    const utente = await Utente.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!utente) {
      return res.status(404).json({ success: false, message: 'Utente non trovato' });
    }
    
    res.json({ success: true, message: 'Utente aggiornato', data: utente });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE - Elimina utente
router.delete('/:id', async (req, res) => {
  try {
    const Post = require('../models/Post');
    const utente = await Utente.findByIdAndDelete(req.params.id);
    
    if (!utente) {
      return res.status(404).json({ success: false, message: 'Utente non trovato' });
    }
    
    await Post.deleteMany({ utenteId: req.params.id });
    
    res.json({ success: true, message: 'Utente eliminato', data: utente });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
```

**src/routes/posts.js** - (Simile, tutte le rotte per i post)

### 4. Config Database

**src/config/database.js**
```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/social-network';
    
    await mongoose.connect(MONGODB_URI);
    
    console.log('✅ Connesso a MongoDB');
    console.log(`🗄️  Database: ${MONGODB_URI.includes('localhost') ? 'Locale' : 'Production'}`);
    
    return mongoose.connection;
  } catch (error) {
    console.error('❌ Errore connessione MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

### 5. App Principale

**src/app.js**
```javascript
const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Routes
app.use('/api/utenti', require('./routes/utenti'));
app.use('/api/posts', require('./routes/posts'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = app;
```

**server.js**
```javascript
require('dotenv').config({ path: '.env.local' });
const connectDB = require('./src/config/database');
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

// Connetti al database
connectDB().then(() => {
  // Avvia server
  app.listen(PORT, () => {
    console.log(`🚀 Server in ascolto su porta ${PORT}`);
    console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  });
});
```

---

## 🎯 STEP 2: Crea Frontend React con Vite

### 1. Setup Progetto

```bash
# Crea nuovo progetto React con Vite
npm create vite@latest social-network-frontend -- --template react
cd social-network-frontend
```
Se hai già creato la cartella clonando la repo

```bash
# Crea progetto Vite nella cartella CORRENTE (punto = cartella corrente)
npm create vite@latest . -- --template react
# Vite chiederà conferma perché la cartella non è vuota
# Rispondi: y (yes)
```
Successivamente installa le dipencenze

```bash
# Installa dipendenze
npm install

# Installa dipendenze aggiuntive
npm install axios
```

### 2. Struttura Frontend

```
social-network-frontend/
├── src/
│   ├── components/
│   │   ├── Timeline.jsx
│   │   ├── PostCard.jsx
│   │   ├── NewPostForm.jsx
│   │   └── UserList.jsx
│   ├── services/
│   │   └── api.js
│   ├── App.jsx
│   └── main.jsx
├── package.json
├── vite.config.js
└── .env.local
```

### 3. Servizio API

**src/services/api.js**
```javascript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Utenti
export const getUtenti = () => api.get('/utenti');
export const getUtente = (id) => api.get(`/utenti/${id}`);
export const createUtente = (data) => api.post('/utenti', data);
export const updateUtente = (id, data) => api.put(`/utenti/${id}`, data);
export const deleteUtente = (id) => api.delete(`/utenti/${id}`);

// Posts
export const getTimeline = () => api.get('/timeline');
export const getPosts = () => api.get('/posts');
export const getPost = (id) => api.get(`/posts/${id}`);
export const createPost = (data) => api.post('/posts', data);
export const updatePost = (id, data) => api.put(`/posts/${id}`, data);
export const deletePost = (id) => api.delete(`/posts/${id}`);
export const likePost = (id) => api.patch(`/posts/${id}/like`);

export default api;
```

### 4. Componenti React

**src/components/Timeline.jsx**
```javascript
import { useState, useEffect } from 'react';
import { getTimeline } from '../services/api';
import PostCard from './PostCard';

export default function Timeline() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTimeline();
  }, []);

  const loadTimeline = async () => {
    try {
      const response = await getTimeline();
      setPosts(response.data.data);
    } catch (error) {
      console.error('Errore caricamento timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Caricamento...</div>;

  return (
    <div className="timeline">
      {posts.map(post => (
        <PostCard key={post._id} post={post} onUpdate={loadTimeline} />
      ))}
    </div>
  );
}
```

### 5. Variabili d'Ambiente

**.env.local**
```bash
VITE_API_URL=http://localhost:3000/api
```

**.env.production**
```bash
VITE_API_URL=https://test-react-production-a1e8.up.railway.app/api
```

---

## 🎯 STEP 3: Deploy Separato

### Backend su Railway

1. Repo: `social-network-backend`
2. Railway: Deploy da GitHub
3. Variabili:
   - `MONGODB_URI` (da MongoDB service)
   - `FRONTEND_URL=https://tuo-frontend.vercel.app`
   - `NODE_ENV=production`

### Frontend su Vercel (CONSIGLIATO)

```bash
# Installa Vercel CLI
npm i -g vercel

# Deploy
cd social-network-frontend
vercel

# Configura variabili
vercel env add VITE_API_URL production
# Inserisci: https://test-react-production-a1e8.up.railway.app/api
```

**Alternativa**: Netlify, Cloudflare Pages, GitHub Pages

---

## 📊 Confronto Deployment

| Platform | Backend | Frontend | Costo | Difficoltà |
|----------|---------|----------|-------|------------|
| **Railway** | ✅ Ottimo | ⚠️ OK | $$ | Media |
| **Vercel** | ⚠️ Serverless | ✅ Eccellente | Gratis | Bassa |
| **Netlify** | ⚠️ Functions | ✅ Ottimo | Gratis | Bassa |
| **Render** | ✅ Ottimo | ✅ Buono | Gratis | Media |

**Setup Consigliato**:
- Backend: **Railway** (già configurato)
- Frontend: **Vercel** (gratis, CDN globale, deploy automatici)

---

## 🔧 Package.json Aggiornati

### Backend
```json
{
  "name": "social-network-backend",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down"
  },
  "dependencies": {
    "express": "^4.22.1",
    "mongoose": "^9.2.0",
    "dotenv": "^16.4.5",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```

### Frontend
```json
{
  "name": "social-network-frontend",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0"
  }
}
```

---

## 🎓 Pro/Contro delle Architetture

### Monolite (Attuale)
**Pro**:
- ✅ Semplice da sviluppare
- ✅ Un solo deploy
- ✅ Condivisione codice facile

**Contro**:
- ❌ Scala male
- ❌ Deploy rischioso (tutto insieme)
- ❌ Team bloccati
- ❌ Tecnologie accoppiate

### Separato (Proposto)
**Pro**:
- ✅ Scala bene
- ✅ Deploy indipendenti
- ✅ Team paralleli
- ✅ Tecnologie flessibili
- ✅ Frontend su CDN (velocissimo)

**Contro**:
- ❌ Setup iniziale più lungo
- ❌ CORS da configurare
- ❌ Due repo da gestire

---

## 🚀 Migrazione Step-by-Step

### Fase 1: Preparazione (Locale)
```bash
# 1. Crea due nuovi repo vuoti su GitHub
# 2. Clona e prepara backend
git clone <backend-repo>
# Copia server.js, models, routes, package.json

# 3. Clona e prepara frontend
git clone <frontend-repo>
npm create vite@latest . -- --template react
# Converti index.html in componenti React
```

### Fase 2: Test Locale
```bash
# Backend
cd backend
docker-compose up -d
npm install
npm run dev  # Porta 3000

# Frontend (altro terminale)
cd frontend
npm install
npm run dev  # Porta 5173

# Visita http://localhost:5173
```

### Fase 3: Deploy
```bash
# Backend su Railway
git push origin main

# Frontend su Vercel
vercel --prod
```

---

## 💡 Best Practices Professionali

### 1. **Versioning API**
```javascript
app.use('/api/v1/utenti', utentiRoutes);
app.use('/api/v2/utenti', utentiRoutesV2);
```

### 2. **Error Handling Centralizzato**
```javascript
// src/middleware/errorHandler.js
module.exports = (err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
```

### 3. **Logging**
```bash
npm install winston
```

### 4. **Testing**
```bash
npm install --save-dev jest supertest
```

### 5. **CI/CD**
GitHub Actions per test automatici prima del deploy

---

## 📚 Risorse per Approfondire

- **12-Factor App**: https://12factor.net/
- **REST API Best Practices**: https://restfulapi.net/
- **React Patterns**: https://reactpatterns.com/
- **Node.js Best Practices**: https://github.com/goldbergyoni/nodebestpractices

---

**Sei pronto per il salto di qualità! 🚀**
