const router = require('express').Router();
const ctrl = require('../controllers/bookings.controller');
const { requireAuth } = require('../middleware/auth.middleware');

router.post('/', requireAuth, ctrl.create);
router.get('/mine', requireAuth, ctrl.myBookings);
router.get('/:ref', requireAuth, ctrl.getByRef);

module.exports = router;
