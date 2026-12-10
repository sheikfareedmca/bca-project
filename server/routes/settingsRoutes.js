const express = require('express');
const controller = require('../controllers/settingsController');

const router = express.Router();

router.get('/public', controller.getPublicSettings);
router.get('/meta', controller.getMeta);

module.exports = router;
