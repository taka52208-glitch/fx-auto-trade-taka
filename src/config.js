const config = {
  get apiUrl() {
    return localStorage.getItem("fx_api_url") || window.location.origin;
  },
  get wsUrl() {
    return (
      localStorage.getItem("fx_ws_url") ||
      this.apiUrl.replace(/^http/, "ws")
    );
  },
  setApiUrl(url) {
    if (url) {
      localStorage.setItem("fx_api_url", url);
      localStorage.setItem("fx_ws_url", url.replace(/^http/, "ws"));
    } else {
      localStorage.removeItem("fx_api_url");
      localStorage.removeItem("fx_ws_url");
    }
  },
};

export default config;
