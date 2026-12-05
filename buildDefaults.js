const PUBLIC_DEFAULTS = {
  DEFAULT_ONEDRIVE_CLIENT_ID: "3729fc1c-0af2-4bec-9376-d7ac4f0ff806",
  DEFAULT_ONEDRIVE_AUTHORITY: "https://login.microsoftonline.com/common",
};

function getBuildDefaults(env = process.env) {
  return {
    DEFAULT_ONEDRIVE_CLIENT_ID:
      env.ONEDRIVE_CLIENT_ID || PUBLIC_DEFAULTS.DEFAULT_ONEDRIVE_CLIENT_ID,
    DEFAULT_ONEDRIVE_AUTHORITY:
      env.ONEDRIVE_AUTHORITY || PUBLIC_DEFAULTS.DEFAULT_ONEDRIVE_AUTHORITY,
  };
}

module.exports = {
  PUBLIC_DEFAULTS,
  getBuildDefaults,
};
