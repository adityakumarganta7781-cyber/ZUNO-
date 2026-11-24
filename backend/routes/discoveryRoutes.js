
const express = require("express");
const protect = require("../middleware/auth");
const discoveryController = require("../controllers/discoveryController");

const router = express.Router();

router.use(protect);

router.get("/", discoveryController.discoverStudents);

router.get("/requests", (req, res, next) => {
  if (typeof discoveryController.getConnectionRequests !== "function") {
    return res.status(501).json({
      success: false,
      message: "Connection requests controller is not implemented"
    });
  }

  return discoveryController.getConnectionRequests(req, res, next);
});

router.get("/connections", (req, res, next) => {
  if (typeof discoveryController.getMyConnections !== "function") {
    return res.status(501).json({
      success: false,
      message: "Connections controller is not implemented"
    });
  }

  return discoveryController.getMyConnections(req, res, next);
});

router.get("/students/:userId", (req, res, next) => {
  if (typeof discoveryController.getStudentProfile !== "function") {
    return res.status(501).json({
      success: false,
      message: "Student profile controller is not implemented"
    });
  }

  return discoveryController.getStudentProfile(req, res, next);
});

router.post("/connect/:userId", (req, res, next) => {
  if (typeof discoveryController.sendConnectionRequest !== "function") {
    return res.status(501).json({
      success: false,
      message: "Connection request controller is not implemented"
    });
  }

  return discoveryController.sendConnectionRequest(req, res, next);
});

router.patch("/requests/:connectionId", (req, res, next) => {
  if (typeof discoveryController.respondToRequest !== "function") {
    return res.status(501).json({
      success: false,
      message: "Respond to request controller is not implemented"
    });
  }

  return discoveryController.respondToRequest(req, res, next);
});

router.delete("/requests/:connectionId", (req, res, next) => {
  if (typeof discoveryController.cancelConnectionRequest !== "function") {
    return res.status(501).json({
      success: false,
      message: "Cancel request controller is not implemented"
    });
  }

  return discoveryController.cancelConnectionRequest(req, res, next);
});

router.delete("/connections/:connectionId", (req, res, next) => {
  if (typeof discoveryController.removeConnection !== "function") {
    return res.status(501).json({
      success: false,
      message: "Remove connection controller is not implemented"
    });
  }

  return discoveryController.removeConnection(req, res, next);
});

module.exports = router;
