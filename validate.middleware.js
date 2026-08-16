const { validationResult } = require('express-validator');

// Place after a chain of express-validator rules on a route. If any
// rule failed, responds 400 with all field errors; otherwise calls next().
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorList = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return res.status(400).json({
      success: false,
      message: errorList[0].message,
      errors: errorList,
    });
  }
  next();
};

module.exports = validate;
