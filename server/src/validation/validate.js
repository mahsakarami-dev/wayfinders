// Checks data against our JSON Schemas
const Ajv = require('ajv/dist/2020'); // JSON Schema draft 2020-12
const addFormats = require('ajv-formats'); // adds formats like "date"

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const schemas = {
  planRequest: ajv.compile(require('./planRequest.schema.json')),
  agentPlan: ajv.compile(require('./agentPlan.schema.json')), 
  evalRun: ajv.compile(require('./evalRun.schema.json')), 
};

// either returns null if the data is valid, or a list of readable problems
function validate(schemaName, data) {
  const check = schemas[schemaName];
  if (check(data)) {
    return null;
  }

  return check.errors.map((error) => {
    // "/constraints/cuisines/0" -> "constraints.cuisines.0"
    let field = error.instancePath.slice(1).replace(/\//g, '.');
    if (field === '') field = 'body';

    if (error.params.additionalProperty) {
      return `${field}: unknown field "${error.params.additionalProperty}"`;
    }
    return `${field}: ${error.message}`;
  });
}

module.exports = validate;
