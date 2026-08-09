const router = require('express').Router();
const ctrl = require('../controllers/favorites.controller');
const { requireAuth } = require('../middleware/auth.middleware');

router.get('/', requireAuth, ctrl.list);
router.post('/', requireAuth, ctrl.add);
router.delete('/:hotelId', requireAuth, ctrl.remove);

module.exports = router;
