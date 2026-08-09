const router = require('express').Router();
const ctrl = require('../controllers/reviews.controller');
const { requireAuth } = require('../middleware/auth.middleware');

router.get('/hotel/:hotelId', ctrl.listForHotel);
router.post('/', requireAuth, ctrl.create);

module.exports = router;
