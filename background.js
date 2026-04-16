// Background service worker for Clicky Navigation Assistant

const sessions = new Map();

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const tabId = sender.tab?.id || msg.tabId;
  if (!tabId) return;

  if (msg.type === "GET_SESSION_STATE") {
    const session = sessions.get(tabId) || null;
    sendResponse({ session });
    return true;
  }

  if (msg.type === "START_ASSISTANT") {
    let session = sessions.get(tabId);
    if (!session) {
      session = {
        active: true,
        goal: msg.goal || "",
        completedSteps: [],
        lastStepNumber: null,
      };
      sessions.set(tabId, session);
    } else {
      session.active = true;
      if (msg.goal) session.goal = msg.goal;
    }

    requestNextStep(tabId, session).then((step) => {
      chrome.tabs.sendMessage(tabId, { type: "NEXT_STEP", step });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "STEP_ACTION") {
    const session = sessions.get(tabId);
    if (!session) return;

    session.completedSteps.push({
      stepNumber: msg.stepNumber,
      actionType: msg.actionType,
      wasCorrect: msg.wasCorrect,
      timestamp: Date.now(),
    });

    if (msg.isLastStep) {
      session.active = false;
      chrome.tabs.sendMessage(tabId, { type: "ASSISTANT_DONE" });
      sendResponse({ done: true });
      return true;
    }

    requestNextStep(tabId, session).then((step) => {
      chrome.tabs.sendMessage(tabId, { type: "NEXT_STEP", step });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "USER_FEEDBACK") {
    const session = sessions.get(tabId);
    if (!session) return;

    session.lastFeedback = {
      feedback: msg.feedback,
      stepNumber: msg.currentStepNumber,
      timestamp: Date.now(),
    };

    if (msg.feedback === "done") {
      session.active = false;
      chrome.tabs.sendMessage(tabId, { type: "ASSISTANT_DONE" });
      sendResponse({ done: true });
      return true;
    }

    requestNextStep(tabId, session).then((step) => {
      chrome.tabs.sendMessage(tabId, { type: "NEXT_STEP", step });
      sendResponse({ ok: true });
    });
    return true;
  }
});

async function requestNextStep(tabId, session) {
  // Placeholder: here you will call Gemini with PAGE_URL, PAGE_TITLE, USER_GOAL, COMPLETED_STEPS, DOM_SNAPSHOT
  // For now, return a dummy step so the extension is loadable.
  const stepNumber = (session.lastStepNumber || 0) + 1;
  session.lastStepNumber = stepNumber;

  return {
    step_number: stepNumber,
    instruction: "Demo: click anywhere on the page",
    voice_text: "For now, this is just a demo. Click anywhere on the page.",
    selector: "body",
    selector_fallback: "html",
    element_description: "entire page body",
    action_type: "click",
    type_value: null,
    scroll_direction: null,
    expected_result: "A demo step is marked complete",
    is_last_step: false,
    confidence: 0.5,
    fallback_instruction:
      "Just click anywhere on the page to simulate following the assistant step.",
  };
}

