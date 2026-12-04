if (process.env.ANTHROPIC_API_KEY) {
  module.exports = require('./llmAgent');
} else {
  module.exports = require('./placeholderPlanner');
}
