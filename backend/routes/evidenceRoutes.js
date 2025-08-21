// routes/evidenceRoutes.js
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getAllEvidenceByTicketId,
  getEvidencePathsByTicketId,
  uploadEvidence,
  downloadEvidence
} from '../controllers/evidenceController.js';

const router = express.Router();

// Get __dirname equivalent for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use your existing uploads directory
const uploadsPath = path.resolve(__dirname, '../uploads');

// Ensure uploads directory exists (just in case)
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
  console.log('Created uploads directory:', uploadsPath);
}

console.log('Using uploads directory:', uploadsPath);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Use your existing uploads folder
    cb(null, uploadsPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const filename = file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname);
    console.log('Generated filename:', filename);
    cb(null, filename);
  },
});

// Add file filter and size limits
const upload_evidence = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files at once
  },
  fileFilter: function (req, file, cb) {
    console.log('Processing file:', file.originalname, 'Type:', file.mimetype);
    // Accept all file types - you can add restrictions here if needed
    cb(null, true);
  }
});

// Error handling middleware for multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error('Multer error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 50MB.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Too many files. Maximum is 10 files.' });
    }
    return res.status(400).json({ message: 'File upload error: ' + err.message });
  }
  next(err);
};

// GET full evidence info
router.get('/evidence/:ticketId', getAllEvidenceByTicketId);

// GET only FilePath
router.get('/evidence-paths/:ticketId', getEvidencePathsByTicketId);

// POST upload evidence files (API route)
router.post('/upload_evidence', upload_evidence.array('evidenceFiles'), handleMulterError, uploadEvidence);

// GET download evidence file
router.get('/download_evidence/:filename', downloadEvidence);

export default router;