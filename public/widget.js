(function () {
  var target = document.getElementById("tokentrim-widget");
  if (!target) return;

  var script = document.currentScript;
  var origin = "https://tokentrim-bay.vercel.app";
  if (script && script.src) {
    try {
      origin = new URL(script.src).origin;
    } catch {
      // keep default origin
    }
  }

  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed/widget-frame";
  iframe.title = "TokenTrim LLM Cost Estimator";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "720px";
  iframe.style.height = "290px";
  iframe.style.border = "1px solid #e2e8f0";
  iframe.style.borderRadius = "16px";
  iframe.loading = "lazy";
  target.appendChild(iframe);
})();
