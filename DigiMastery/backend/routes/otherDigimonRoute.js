const express = require("express");
const router = express.Router();
const otherDigimonController = require("../controllers/otherDigimonController.js");

// Todas las rutas apuntan directamente a las funciones
router.get("/", otherDigimonController.getAllOtherDigimons);
router.post("/", otherDigimonController.createOtherDigimon);
router.get("/:id", otherDigimonController.getOtherDigimonById);
router.put("/:id", otherDigimonController.updateOtherDigimon);
router.delete("/:id", otherDigimonController.deleteOtherDigimon);

module.exports = router;
