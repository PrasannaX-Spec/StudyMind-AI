const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');
const { protect } = require('../middleware/authMiddleware');
const Note = require('../models/Note');
const Subject = require('../models/Subject');

const router = express.Router();

// Multer memory storage configuration (up to 50MB as per PRD)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// @desc    Ingest study material (file upload or pasted text) & extract text
// @route   POST /api/upload
// @access  Private
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    const { subjectId, title, pastedText } = req.body;
    let extractedText = '';
    let fileName = title || 'Custom Text Study Note';

    // 1. Validate subject
    if (!subjectId) {
      return res.status(400).json({ success: false, message: 'Please provide a subject ID' });
    }
    const subject = await Subject.findOne({ _id: subjectId, user: req.user.id });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    // 2. Extract text from upload OR use pasted text
    if (req.file) {
      fileName = title || req.file.originalname;
      const mimeType = req.file.mimetype;

      if (mimeType === 'application/pdf') {
        // PDF Text Extraction
        try {
          const pdfData = await pdfParse(req.file.buffer);
          extractedText = pdfData.text;

          // Check if PDF has no/very little text (scanned PDF)
          if (!extractedText || extractedText.trim().length < 50) {
            return res.status(400).json({
              success: false,
              message: 'This PDF appears to be scanned or contains no indexable text. Please paste the text manually or upload a text-based PDF.'
            });
          }
        } catch (pdfErr) {
          return res.status(400).json({
            success: false,
            message: `Failed to parse PDF file: ${pdfErr.message}`
          });
        }
      } else if (mimeType.startsWith('image/')) {
        // Image OCR with Tesseract
        try {
          const ocrResult = await Tesseract.recognize(
            req.file.buffer,
            'eng',
            { logger: m => console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`) }
          );
          extractedText = ocrResult.data.text;
        } catch (ocrErr) {
          return res.status(400).json({
            success: false,
            message: `OCR image extraction failed: ${ocrErr.message}`
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Unsupported file type. Please upload a PDF or an Image (JPG/PNG).'
        });
      }
    } else if (pastedText) {
      // Pasted Text
      extractedText = pastedText;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please upload a file or paste custom study text.'
      });
    }

    // 3. Create note in DB with raw text (ready for AI summarization in Step 4)
    const note = await Note.create({
      subject: subjectId,
      user: req.user.id,
      title: fileName,
      rawText: extractedText,
      summary: '' // summary will be generated in Step 4
    });

    res.status(200).json({
      success: true,
      message: 'Content ingested and text extracted successfully!',
      note: {
        id: note._id,
        title: note.title,
        subject: note.subject,
        rawTextLength: extractedText.length,
        rawTextPreview: extractedText.substring(0, 500) + (extractedText.length > 500 ? '...' : '')
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
