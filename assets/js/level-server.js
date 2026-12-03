// Placeholder for a future level service. No level data is sent or stored.
var LevelServer = {
  submit: function (level) {
    return Promise.resolve({ saved: false, message: 'Server publishing is not available yet. Your level code is ready to copy below.', level: level });
  }
};
