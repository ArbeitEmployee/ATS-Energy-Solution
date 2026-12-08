const mongoose = require('mongoose');

const JobPostingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  department: { type: String, required: true, trim: true },
  employmentType: {
    type: String,
    enum: ['Full-Time', 'Part-Time', 'Contract', 'Internship'],
    default: 'Full-Time'
  },
  location: { type: String, default: 'Dhaka, Bangladesh', trim: true },
  experience: { type: String, default: '', trim: true },
  salaryRange: { type: String, default: 'Negotiable', trim: true },
  deadline: { type: String, default: '', trim: true },
  description: { type: String, default: '' },
  requirements: [{ type: String }],
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('JobPosting', JobPostingSchema);
