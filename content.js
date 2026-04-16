// Content script for Clicky Navigation Assistant

let currentStep = null;

function ensureSidebar() {
  if (document.getElementById("clicky-sidebar")) return;

  const container = document.createElement("div");
  container.id = "clicky-sidebar";
  container.style.position = "fixed";
  container.style.top = "0";
  container.style.right = "0";
  container.style.width = "320px";
  container.style.height = "100vh";
  container.style.zIndex = "2147483647";
  container.style.background = "rgba(15, 23, 42, 0.96)";
  container.style.color = "#f9fafb";
  container.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  container.style.boxShadow = "0 0 30px rgba(15,23,42,0.7)";
  container.style.display = "flex";
  container.style.flexDirection = "column";
  container.style.borderLeft = "1px solid rgba(148, 163, 184, 0.4)";

  container.innerHTML = `
    <div style="padding: 14px 16px; border-bottom: 1px solid rgba(148, 163, 184, 0.4); display:flex; align-items:center; justify-content:space-between;">
      <div style="font-weight:600; font-size:14px;">Clicky Assistant</div>
      <button id="clicky-end" style="background:transparent;border:none;color:#e5e7eb;font-size:12px;cursor:pointer;">End</button>
    </div>
    <div style="padding:12px 16px; flex:1; overflow:auto;">
      <div id="clicky-instruction" style="font-size:13px; line-height:1.4; margin-bottom:8px; color:#e5e7eb;">
        Waiting for first step...
      </div>
      <div id="clicky-voice" style="font-size:12px; color:#9ca3af; margin-bottom:12px;"></div>
      <div style="display:flex; gap:8px; margin-bottom:8px;">
        <button id="clicky-done" style="flex:1; padding:6px 8px; border-radius:6px; border:none; background:#22c55e; color:white; font-size:12px; cursor:pointer;">This worked</button>
        <button id="clicky-stuck" style="flex:1; padding:6px 8px; border-radius:6px; border:1px solid #f97316; background:transparent; color:#f97316; font-size:12px; cursor:pointer;">I'm stuck</button>
      </div>
      <div style="font-size:11px; color:#6b7280;">
        Follow the highlighted instruction, then confirm if it worked or not.
      </div>
    </div>
  `;

  document.body.appendChild(container);

  document.getElementById("clicky-end")?.addEventListener("click", () => {
    container.remove();
    chrome.runtime.sendMessage({ type: "USER_FEEDBACK", feedback: "done", currentStepNumber: currentStep?.step_number || null });
  });

  document.getElementById("clicky-done")?.addEventListener("click", () => {
    chrome.runtime.sendMessage({
      type: "USER_FEEDBACK",
      feedback: "done",
      currentStepNumber: currentStep?.step_number || null,
    });
  });

  document.getElementById("clicky-stuck")?.addEventListener("click", () => {
    chrome.runtime.sendMessage({
      type: "USER_FEEDBACK",
      feedback: "stuck",
      currentStepNumber: currentStep?.step_number || null,
    });
  });
}

function setStep(step) {
  currentStep = step;
  ensureSidebar();
  const instrEl = document.getElementById("clicky-instruction");
  const voiceEl = document.getElementById("clicky-voice");
  if (instrEl && voiceEl && step) {
    instrEl.textContent = step.instruction;
    voiceEl.textContent = step.voice_text || "";
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "ENSURE_SIDEBAR") {
    ensureSidebar();
  }
  if (msg.type === "NEXT_STEP") {
    setStep(msg.step);
  }
  if (msg.type === "ASSISTANT_DONE") {
    const instrEl = document.getElementById("clicky-instruction");
    const voiceEl = document.getElementById("clicky-voice");
    if (instrEl) instrEl.textContent = "Great, this task is marked as complete.";
    if (voiceEl) voiceEl.textContent = "You can close this sidebar or start a new task from the extension.";
  }
});

document.addEventListener("click", (e) => {
  if (!currentStep) return;
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  const expected =
    document.querySelector(currentStep.selector) ||
    document.querySelector(currentStep.selector_fallback);

  if (!expected) return;

  const clickedInsideExpected = expected === target || expected.contains(target);

  chrome.runtime.sendMessage({
    type: "STEP_ACTION",
    stepNumber: currentStep.step_number,
    actionType: "click",
    wasCorrect: clickedInsideExpected,
    isLastStep: Boolean(currentStep.is_last_step),
  });
});

