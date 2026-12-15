// Run tests as a phone behind UTC so date formatting can't pass by accident on a UTC+ machine.
module.exports = () => {
  process.env.TZ = 'America/Los_Angeles';
};
