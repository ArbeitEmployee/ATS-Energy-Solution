const express = require('express');
const router = express.Router();
const { getAllSettings, getSettingByKey, upsertSetting } = require('../controllers/settingController');
const { protect } = require('../middleware/auth');

router.get('/', getAllSettings);

// Resolve Google Maps shortlinks / share URLs into embeddable iframe URLs
router.post('/resolve-map', protect, async (req, res) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) {
      return res.json({ success: true, mapUrl: '', embedUrl: '' });
    }
    if (rawUrl.includes('/maps/embed') || rawUrl.includes('output=embed')) {
      return res.json({ success: true, mapUrl: rawUrl, embedUrl: rawUrl });
    }

    let finalUrl = rawUrl;
    if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(rawUrl)) {
      const response = await fetch(rawUrl, { redirect: 'follow' });
      if (response?.url) {
        finalUrl = response.url;
      }
    }

    // Extract coordinates (@lat,lng) or place name from Google Maps URL
    const coordMatch = finalUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const placeMatch = finalUrl.match(/\/maps\/place\/([^/]+)/);
    let query = '';
    if (placeMatch && placeMatch[1]) {
      query = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
    } else if (coordMatch) {
      query = `${coordMatch[1]},${coordMatch[2]}`;
    } else {
      query = finalUrl;
    }

    const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
    return res.json({ success: true, mapUrl: rawUrl, embedUrl });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.route('/:key')
  .get(getSettingByKey)
  .put(protect, upsertSetting);

module.exports = router;
