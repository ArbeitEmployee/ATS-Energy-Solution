const express = require('express');
const router = express.Router();
const uploadDocument = require('../middleware/uploadDocument');
const { protect } = require('../middleware/auth');
const {
  getCareerJobs,
  createCareerJob,
  updateCareerJob,
  deleteCareerJob,
  submitCareerApplication,
  getCareerApplications,
  updateApplicationStatus,
  deleteApplication,
  downloadOrViewResume
} = require('../controllers/careerController');

// Public & Admin job postings
router.route('/jobs')
  .get(getCareerJobs)
  .post(protect, createCareerJob);

router.route('/jobs/:id')
  .put(protect, updateCareerJob)
  .delete(protect, deleteCareerJob);

// Public application submission with Cloudinary PDF/document upload
router.post(
  '/apply',
  uploadDocument.fields([
    { name: 'resume', maxCount: 1 },
    { name: 'documents', maxCount: 3 }
  ]),
  submitCareerApplication
);

// Admin application management
router.route('/applications')
  .get(protect, getCareerApplications);

router.route('/applications/:id')
  .delete(protect, deleteApplication);

router.route('/applications/:id/status')
  .put(protect, updateApplicationStatus);

router.get('/applications/:id/resume', protect, downloadOrViewResume);

module.exports = router;
