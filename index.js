import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs';
import fsp from 'fs/promises';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
const upload = multer({ dest: 'uploads/' }); // simpan file sementara di folder uploads/

// Init Gemini Client
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

app.use(express.json());

// --- 1. Generate Text ---
app.post('/generate-text', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const result = await model.generateContent(prompt);
    res.json({ output: result.response.text() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 2. Generate from Image ---
app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image file is required' });

  const prompt = req.body.prompt || 'Describe the image';
  const image = {
    inlineData: {
      data: fs.readFileSync(req.file.path).toString('base64'),
      mimeType: req.file.mimetype,
    },
  };

  try {
    const result = await model.generateContent([prompt, image]);
    res.json({ output: result.response.text() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await fsp.unlink(req.file.path); // hapus file temp
  }
});

// --- 3. Generate from Document ---
app.post('/generate-from-document', upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Document file is required' });

  const buffer = fs.readFileSync(req.file.path);
  const documentPart = {
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: req.file.mimetype,
    },
  };

  try {
    const result = await model.generateContent(['Analyze this document:', documentPart]);
    res.json({ output: result.response.text() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await fsp.unlink(req.file.path);
  }
});

// --- 4. Generate from Audio ---
app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Audio file is required' });

  const buffer = fs.readFileSync(req.file.path);
  const audioPart = {
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: req.file.mimetype,
    },
  };

  try {
    const result = await model.generateContent(['Transcribe the following audio:', audioPart]);
    res.json({ output: result.response.text() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await fsp.unlink(req.file.path);
  }
});

// --- Server Listen ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
