/** Run every test far from Lagos, so a time shown in the phone's own zone fails a test. */
module.exports = () => {
  process.env.TZ = 'America/Los_Angeles';
};
