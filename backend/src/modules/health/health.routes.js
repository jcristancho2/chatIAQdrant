const router = require("express").Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "SaaS Base API"
  });
});

module.exports = router;
