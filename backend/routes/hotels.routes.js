const router = require('express').Router();
const ctrl = require('../controllers/hotels.controller');

router.get('/', ctrl.list);
router.get('/categories', ctrl.categories);
router.get('/:slug', ctrl.getBySlug);
router.get('/:slug/similar', ctrl.similar);

module.exports = router;
