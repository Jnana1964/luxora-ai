const router = require('express').Router();
const ctrl = require('../controllers/ai.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const aiLimit = require('../middleware/ai-limit.middleware');

router.use(optionalAuth);

router.post('/match', aiLimit('match'), ctrl.matchExplanation);
router.post('/itinerary', aiLimit('chat'), ctrl.itinerary);
router.post('/packing-list', aiLimit('chat'), ctrl.packingList);
router.post('/concierge', aiLimit('chat'), ctrl.concierge);

module.exports = router;