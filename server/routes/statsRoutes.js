const express = require('express');
const controller = require('../controllers/statsController');

const router = express.Router();

router.get('/home', controller.getHomeStats);

module.exports = router;
