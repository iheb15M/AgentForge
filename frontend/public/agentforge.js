/** Chat bubble script for websites. */
(function () {
  var script = document.currentScript
  if (!script || !(script instanceof HTMLScriptElement)) return

  var token = script.getAttribute("data-token")
  if (!token) {
    console.error("AgentForge: add a data-token attribute to the script tag.")
    return
  }
  if (window.__agentforgeBubble) return
  window.__agentforgeBubble = true

  var origin = new URL(script.src, window.location.href).origin
  var open = script.hasAttribute("data-open")

  var root = document.createElement("div")
  root.setAttribute("data-agentforge", "bubble")
  root.style.cssText =
    "position:fixed;right:20px;bottom:20px;z-index:2147483000;font-family:DM Sans,ui-sans-serif,system-ui,sans-serif;"

  var panel = document.createElement("div")
  panel.style.cssText =
    "display:" +
    (open ? "block" : "none") +
    ";width:min(380px,calc(100vw - 32px));height:min(560px,calc(100vh - 108px));margin-bottom:12px;overflow:hidden;border:1px solid #353B45;border-radius:16px;background:#090A0C;box-shadow:0 16px 40px rgba(0,0,0,0.45);"

  var frame = document.createElement("iframe")
  frame.src = origin + "/embed/" + encodeURIComponent(token)
  frame.title = "Agent chat"
  frame.style.cssText = "width:100%;height:100%;border:0;background:#090A0C;"
  panel.appendChild(frame)

  var launcher = document.createElement("button")
  launcher.type = "button"
  launcher.setAttribute("aria-label", open ? "Close chat" : "Open chat")
  launcher.style.cssText =
    "display:flex;align-items:center;justify-content:center;width:56px;height:56px;margin-left:auto;border:0;border-radius:999px;background:#E1FF4E;color:#0A0B0D;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,0.35);"
  launcher.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7A2.5 2.5 0 0 1 16.5 16H12l-4.2 3.2A.8.8 0 0 1 6.5 18.5V16H7.5A2.5 2.5 0 0 1 5 13.5v-7Z" fill="currentColor"/></svg>'

  /** Match the launcher color to the agent theme. */
  function paint(color) {
    launcher.style.background = color
    var ink = contrast(color)
    launcher.style.color = ink
  }

  /** Pick dark or light icon color. */
  function contrast(hex) {
    var raw = String(hex).replace("#", "")
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return "#0A0B0D"
    var r = parseInt(raw.slice(0, 2), 16)
    var g = parseInt(raw.slice(2, 4), 16)
    var b = parseInt(raw.slice(4, 6), 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? "#0A0B0D" : "#FFFFFF"
  }

  launcher.addEventListener("click", function () {
    open = !open
    panel.style.display = open ? "block" : "none"
    launcher.setAttribute("aria-label", open ? "Close chat" : "Open chat")
  })

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return
    var data = event.data
    if (!data || data.type !== "agentforge:theme" || typeof data.theme_color !== "string") return
    paint(data.theme_color)
  })

  root.appendChild(panel)
  root.appendChild(launcher)

  /** Add the bubble to the page. */
  function mount() {
    document.body.appendChild(root)
  }

  if (document.body) mount()
  else document.addEventListener("DOMContentLoaded", mount)
})()
