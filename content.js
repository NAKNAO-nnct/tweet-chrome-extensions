(() => {
  "use strict";

  const TWEET_URL_PATTERN = /\/([^/]+)\/status\/(\d+)/;

  let collecting = false;
  let collectedUrls = new Set();
  let observer = null;

  // --- UI Elements ---
  const container = document.createElement("div");
  container.id = "tweet-collector-container";

  const startBtn = document.createElement("button");
  startBtn.id = "tweet-collector-start";
  startBtn.textContent = "▶ 収集開始";

  const stopBtn = document.createElement("button");
  stopBtn.id = "tweet-collector-stop";
  stopBtn.textContent = "■ 収集停止";
  stopBtn.style.display = "none";

  const counter = document.createElement("span");
  counter.id = "tweet-collector-counter";
  counter.textContent = "0 件";
  counter.style.display = "none";

  container.appendChild(startBtn);
  container.appendChild(stopBtn);
  container.appendChild(counter);
  document.body.appendChild(container);

  // --- Result Modal ---
  const overlay = document.createElement("div");
  overlay.id = "tweet-collector-overlay";

  const modal = document.createElement("div");
  modal.id = "tweet-collector-modal";

  const modalTitle = document.createElement("h2");
  modalTitle.textContent = "収集したツイートURL";

  const textarea = document.createElement("textarea");
  textarea.id = "tweet-collector-textarea";
  textarea.readOnly = true;

  const btnRow = document.createElement("div");
  btnRow.id = "tweet-collector-btn-row";

  const copyBtn = document.createElement("button");
  copyBtn.className = "tweet-collector-modal-btn";
  copyBtn.textContent = "コピー";

  const closeBtn = document.createElement("button");
  closeBtn.className = "tweet-collector-modal-btn tweet-collector-close-btn";
  closeBtn.textContent = "閉じる";

  btnRow.appendChild(copyBtn);
  btnRow.appendChild(closeBtn);
  modal.appendChild(modalTitle);
  modal.appendChild(textarea);
  modal.appendChild(btnRow);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  // --- URL Collection ---
  function extractTweetUrls(root) {
    const anchors = root.querySelectorAll('a[href]');
    let newCount = 0;
    for (const a of anchors) {
      try {
        const href = a.getAttribute("href") || "";
        const match = href.match(TWEET_URL_PATTERN);
        if (match) {
          const canonical = `https://x.com/${match[1]}/status/${match[2]}`;
          if (!collectedUrls.has(canonical)) {
            collectedUrls.add(canonical);
            newCount++;
          }
        }
      } catch {
        // ignore malformed URLs
      }
    }
    if (newCount > 0) updateCounter();
  }

  function updateCounter() {
    counter.textContent = `${collectedUrls.size} 件`;
  }

  function startCollecting() {
    collecting = true;
    collectedUrls = new Set();

    startBtn.style.display = "none";
    stopBtn.style.display = "";
    counter.style.display = "";
    updateCounter();

    // Collect existing tweets
    extractTweetUrls(document);

    // Observe DOM changes for newly loaded tweets
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            extractTweetUrls(node);
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopCollecting() {
    collecting = false;

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    startBtn.style.display = "";
    stopBtn.style.display = "none";
    counter.style.display = "none";

    showResults();
  }

  function showResults() {
    const urls = Array.from(collectedUrls).sort();
    textarea.value = urls.join("\n");
    overlay.classList.add("visible");
  }

  function hideResults() {
    overlay.classList.remove("visible");
  }

  // --- Event Handlers ---
  startBtn.addEventListener("click", startCollecting);
  stopBtn.addEventListener("click", stopCollecting);

  copyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(textarea.value).then(() => {
      copyBtn.textContent = "コピーしました!";
      setTimeout(() => {
        copyBtn.textContent = "コピー";
      }, 1500);
    });
  });

  closeBtn.addEventListener("click", hideResults);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) hideResults();
  });
})();
