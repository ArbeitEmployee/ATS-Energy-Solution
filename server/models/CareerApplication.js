const mongoose = require('mongoose');

const UploadedDocumentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  originalName: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  size: { type: Number, default: 0 }
}, { _id: false });

const CareerApplicationSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', default: null },
  jobType: { type: String, required: true, trim: true },
  coverLetter: { type: String, default: '' },
  resume: { type: UploadedDocumentSchema, required: true },
  supportingDocs: [UploadedDocumentSchema],
  status: {
    type: String,
    enum: ['new', 'reviewed', 'shortlisted', 'rejected'],
    default: 'new'
  },
  adminNotes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('CareerApplication', CareerApplicationSchema);
