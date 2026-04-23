const messageEl = document.querySelector("[data-role='message']");
const confirmButton = document.querySelector("[data-role='confirm']");

function setMessage(text, type = "normal") {
  messageEl.textContent = text;
  messageEl.dataset.state = type;
}

async function runErase() {
  setMessage("삭제 중입니다...");
  confirmButton.disabled = true;

  try {
    const response = await window.eraserApi.runErase();

    if (response.errorCount > 0) {
      setMessage("삭제 중 오류가 발생했습니다.", "error");
      return;
    }

    if (response.removedCount > 0) {
      setMessage(`${response.removedCount}개가 삭제되었습니다.`, "success");
      return;
    }

    if (response.skippedCount > 0) {
      setMessage("삭제된 항목이 없습니다.", "warning");
      return;
    }

    setMessage("삭제할 항목이 없습니다.", "warning");
  } catch (error) {
    if (error.message.includes("eraser.config")) {
      setMessage("eraser.config를 찾을 수 없습니다.", "error");
      return;
    }

    setMessage("삭제 중 오류가 발생했습니다.", "error");
  } finally {
    confirmButton.disabled = false;
    confirmButton.focus();
  }
}

confirmButton.addEventListener("click", () => {
  window.close();
});

runErase();
