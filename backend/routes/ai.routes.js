const router = require('express').Router();
const ctrl = require('../controllers/ai.controller');

router.post('/match', ctrl.matchExplanation);
router.post('/itinerary', ctrl.itinerary);
router.post('/packing-list', ctrl.packingList);
router.post('/concierge', ctrl.concierge);

module.exports = router;
