const router = require("express").Router();

router.use("/health", require("../modules/health/health.routes"));
router.use("/chat", require("../modules/chat/chat.routes"));

module.exports = router;
