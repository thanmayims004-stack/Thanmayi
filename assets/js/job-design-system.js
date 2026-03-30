const copyPromptButton = document.getElementById("copyPromptButton");
const promptText = document.getElementById("promptText");
const copyStatus = document.getElementById("copyStatus");

function setStatus(message) {
  if (!copyStatus) return;
  copyStatus.textContent = message;
}

async function copyToClipboard(text) {
  // Prefer modern clipboard API when available.
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  // Fallback: select text and use execCommand (older browser compatibility).
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(promptText);
  selection.removeAllRanges();
  selection.addRange(range);
  document.execCommand("copy");
  selection.removeAllRanges();
}

if (copyPromptButton && promptText) {
  copyPromptButton.addEventListener("click", async () => {
    try {
      await copyToClipboard(promptText.value);
      setStatus("Copied prompt to clipboard.");
    } catch (err) {
      setStatus("Could not copy prompt. Please copy manually.");
    }
  });
}

