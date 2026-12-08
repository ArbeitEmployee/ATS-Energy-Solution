const path = require('path');
const JobPosting = require('../models/JobPosting');
const CareerApplication = require('../models/CareerApplication');
const { cloudinary, getCorrectedTimestamp, syncTimeOffset } = require('../config/cloudinary');
const { uploadFileToCloudinary } = require('../utils/cloudinaryUpload');

// ==================== JOB POSTINGS (CMS) ====================

exports.getCareerJobs = async (req, res) => {
  try {
    const includeInactive = req.query.all === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    const jobs = await JobPosting.find(filter).sort({ order: 1, createdAt: -1 });
    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCareerJob = async (req, res) => {
  try {
    const job = await JobPosting.create(req.body);
    res.status(201).json({ success: true, message: 'Job posting created successfully', data: job });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateCareerJob = async (req, res) => {
  try {
    const job = await JobPosting.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job posting not found' });
    }
    res.json({ success: true, message: 'Job posting updated successfully', data: job });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteCareerJob = async (req, res) => {
  try {
    const job = await JobPosting.findByIdAndDelete(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job posting not found' });
    }
    res.json({ success: true, message: 'Job posting deleted successfully' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ==================== CAREER APPLICATIONS ====================

exports.submitCareerApplication = async (req, res) => {
  try {
    const { fullName, email, phone, jobId, jobType, coverLetter } = req.body;

    if (!fullName || !email || !phone || !jobType) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, phone, and job type/position are required.'
      });
    }

    const resumeFile = req.files?.resume?.[0];
    if (!resumeFile) {
      return res.status(400).json({
        success: false,
        message: 'Please attach your CV / Resume (PDF or DOC/DOCX).'
      });
    }

    // Upload primary CV/Resume to Cloudinary
    const uploadedResume = await uploadFileToCloudinary(resumeFile, 'atsenergybd/careers/resumes');

    // Upload any optional supporting documents (certificates, portfolio, cover letter PDF, etc.)
    const extraFiles = req.files?.documents || [];
    const uploadedDocs = extraFiles.length > 0
      ? await Promise.all(
          extraFiles.map((file) => uploadFileToCloudinary(file, 'atsenergybd/careers/documents'))
        )
      : [];

    const application = await CareerApplication.create({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      jobId: jobId || null,
      jobType: jobType.trim(),
      coverLetter: coverLetter || '',
      resume: uploadedResume,
      supportingDocs: uploadedDocs
    });

    res.status(201).json({
      success: true,
      message: 'Your application and documents have been submitted successfully!',
      data: application
    });
  } catch (error) {
    console.error('Career application error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to submit application'
    });
  }
};

exports.getCareerApplications = async (req, res) => {
  try {
    const applications = await CareerApplication.find()
      .populate('jobId', 'title department')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: applications.length, data: applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const updatePayload = {};
    if (req.body.status) updatePayload.status = req.body.status;
    if (req.body.adminNotes !== undefined) updatePayload.adminNotes = req.body.adminNotes;

    const application = await CareerApplication.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true, runValidators: true }
    );
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    res.json({ success: true, data: application });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteApplication = async (req, res) => {
  try {
    const application = await CareerApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Best-effort cleanup of Cloudinary files
    const docsToDelete = [
      application.resume,
      ...(application.supportingDocs || [])
    ].filter((doc) => doc && doc.publicId);

    if (docsToDelete.length > 0) {
      try {
        await syncTimeOffset();
        const timestamp = getCorrectedTimestamp();
        await Promise.allSettled(
          docsToDelete.map((doc) => {
            const isImage = doc.mimeType?.startsWith('image/') || doc.originalName?.match(/\.(jpe?g|png|webp)$/i);
            return cloudinary.uploader.destroy(doc.publicId, {
              resource_type: isImage ? 'image' : 'raw',
              timestamp
            });
          })
        );
      } catch (cloudErr) {
        console.warn('Cloudinary cleanup warning:', cloudErr.message);
      }
    }

    await CareerApplication.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Application deleted successfully' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.downloadOrViewResume = async (req, res) => {
  try {
    const application = await CareerApplication.findById(req.params.id);
    if (!application || !application.resume?.url) {
      return res.status(404).json({ success: false, message: 'Resume not found' });
    }

    const mode = req.query.mode === 'view' ? 'inline' : 'attachment';
    const fileName = (application.resume.originalName || 'resume.pdf').replace(/"/g, '');
    const mimeType = application.resume.mimeType || 'application/pdf';
    const isImage = mimeType.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(fileName);
    const resourceType = isImage ? 'image' : 'raw';
    const ext = path.extname(fileName).replace('.', '').toLowerCase();

    let fetchUrl = application.resume.url;
    if (application.resume.publicId) {
      await syncTimeOffset();
      fetchUrl = cloudinary.utils.private_download_url(
        application.resume.publicId,
        ext || (isImage ? 'jpg' : 'pdf'),
        {
          resource_type: resourceType,
          type: 'upload',
          expires_at: getCorrectedTimestamp() + 300
        }
      );
    }

    const upstream = await fetch(fetchUrl, { signal: AbortSignal.timeout(25000) });
    if (!upstream.ok) {
      return res.status(502).json({
        success: false,
        message: `Failed to fetch resume from storage (HTTP ${upstream.status})`
      });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${mode}; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.length);
    return res.send(buffer);
  } catch (error) {
    console.error('Resume stream error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
