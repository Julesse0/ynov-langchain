const sidebar = document.getElementById("sidebar");
const content = document.getElementById("content");

let examples = [];
let activeId = null;

async function init() {
  const res = await fetch("/api/examples");
  examples = await res.json();
  renderSidebar();
}

function renderSidebar() {
  const langchain = examples.filter((e) => e.category === "langchain");
  const crewai = examples.filter((e) => e.category === "crewai");

  let html = "";

  if (langchain.length) {
    html += `<div class="nav-section-title">LangChain</div>`;
    langchain.forEach((e) => {
      html += `<button class="nav-item" data-id="${e.id}">${e.title}</button>`;
    });
  }

  if (crewai.length) {
    html += `<div class="nav-section-title" style="margin-top:0.5rem">CrewAI</div>`;
    crewai.forEach((e) => {
      html += `<button class="nav-item" data-id="${e.id}">${e.title}</button>`;
    });
  }

  sidebar.innerHTML = html;
  sidebar.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => selectExample(btn.dataset.id));
  });
}

function selectExample(id) {
  activeId = id;
  sidebar.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
  const btn = sidebar.querySelector(`[data-id="${id}"]`);
  if (btn) btn.classList.add("active");

  const ex = examples.find((e) => e.id === id);
  if (!ex) return;

  const badgeClass = ex.category === "crewai" ? "badge-crewai" : "badge-langchain";
  const badgeLabel = ex.category === "crewai" ? "CrewAI" : "LangChain";

  const inputsHtml = (ex.inputs || [])
    .map((inp) => {
      const tag =
        inp.type === "textarea"
          ? `<textarea name="${inp.name}" placeholder="${inp.placeholder || ""}" rows="${inp.rows || 3}"></textarea>`
          : `<input type="text" name="${inp.name}" placeholder="${inp.placeholder || ""}" />`;
      return `<div class="input-group"><label>${inp.label}</label>${tag}</div>`;
    })
    .join("");

  const extraBtns =
    id === "conversation-memory"
      ? `<button class="reset-btn" onclick="resetMemory()">Reset memory</button>`
      : "";

  content.innerHTML = `
    <div class="example-panel">
      <div class="example-title">${ex.title} <span class="example-badge ${badgeClass}">${badgeLabel}</span></div>
      <p class="example-description">${ex.description}</p>

      <div class="code-section">
        <div class="section-heading">Source code</div>
        <div class="code-block">
          <button class="copy-btn" onclick="copyCode()">Copy</button>
          <pre><code id="code-display">${escapeHtml(ex.code)}</code></pre>
        </div>
      </div>

      <div class="form-section">
        <div class="section-heading">Try it</div>
        <form id="example-form" onsubmit="return false;">
          ${inputsHtml}
          <div class="btn-row">
            <button class="run-btn" id="run-btn" onclick="runExample('${ex.id}')">
              <span class="spinner"></span>
              <span class="btn-label">Run</span>
            </button>
            ${extraBtns}
          </div>
        </form>
      </div>

      <div class="output-section">
        <div class="section-heading">Output</div>
        <div class="output-box empty" id="output-box">Click "Run" to see the result</div>
      </div>
    </div>
  `;
}

async function runExample(id) {
  const ex = examples.find((e) => e.id === id);
  if (!ex) return;

  const form = document.getElementById("example-form");
  const btn = document.getElementById("run-btn");
  const outputBox = document.getElementById("output-box");

  const inputs = {};
  form.querySelectorAll("input, textarea").forEach((el) => {
    inputs[el.name] = el.value;
  });

  btn.classList.add("loading");
  btn.disabled = true;
  outputBox.className = "output-box empty";
  outputBox.textContent = "Running…";

  try {
    if (ex.isStreaming) {
      await runStreaming(id, inputs, outputBox);
    } else {
      const res = await fetch(`/api/run/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inputs),
      });

      const data = await res.json();

      if (!res.ok || data.success === false) {
        throw new Error(data.error || "Unknown error");
      }

      renderOutput(id, data, outputBox);
    }
  } catch (err) {
    outputBox.className = "output-box error";
    outputBox.textContent = "Error: " + err.message;
  } finally {
    btn.classList.remove("loading");
    btn.disabled = false;
  }
}

async function runStreaming(id, inputs, outputBox) {
  outputBox.className = "output-box";
  outputBox.textContent = "";

  const res = await fetch(`/api/stream/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inputs),
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value);
    const lines = text.split("\n").filter((l) => l.startsWith("data: "));
    for (const line of lines) {
      const payload = line.slice(6);
      if (payload === "[DONE]") return;
      try {
        const { content, error } = JSON.parse(payload);
        if (error) throw new Error(error);
        if (content) outputBox.textContent += content;
      } catch (e) {
        if (e.message !== "Unexpected end of JSON input") {
          throw e;
        }
      }
    }
  }
}

function renderOutput(id, data, box) {
  box.className = "output-box";

  if (id === "structured-output") {
    box.innerHTML = `<pre>${escapeHtml(JSON.stringify(data.output, null, 2))}</pre>`;
    return;
  }

  if (id === "conversation-memory") {
    let turnsHtml = "";
    if (data.turns?.length) {
      turnsHtml = `<div class="turns-section"><div class="section-heading">Conversation history (${data.totalTurns} turns)</div>`;
      data.turns.forEach((t) => {
        turnsHtml += `<div class="turn">
          <div class="turn-user">${escapeHtml(t.user)}</div>
          <div class="turn-assistant">${escapeHtml(t.assistant)}</div>
        </div>`;
      });
      turnsHtml += `</div>`;
    }
    box.innerHTML = `${escapeHtml(data.output)}${turnsHtml}`;
    return;
  }

  if (id === "agents-tools") {
    let stepsHtml = "";
    if (data.steps?.length) {
      stepsHtml = `<div class="steps-section"><div class="section-heading">Tool calls</div>`;
      data.steps.forEach((s) => {
        stepsHtml += `<div class="step">
          <span class="step-tool">${escapeHtml(s.tool)}</span>
          <div class="step-io">Input: ${escapeHtml(String(s.input))}</div>
          <div class="step-io">Output: ${escapeHtml(s.output)}</div>
        </div>`;
      });
      stepsHtml += `</div>`;
    }
    box.innerHTML = `${escapeHtml(data.output)}${stepsHtml}`;
    return;
  }

  if (id === "rag") {
    let chunksHtml = "";
    if (data.chunks?.length) {
      chunksHtml = `<div class="chunks-section"><div class="section-heading">Retrieved chunks (${data.chunks.length} of ${data.totalChunks})</div>`;
      data.chunks.forEach((c) => {
        chunksHtml += `<div class="chunk">${escapeHtml(c)}</div>`;
      });
      chunksHtml += `</div>`;
    }
    box.innerHTML = `${escapeHtml(data.output)}${chunksHtml}`;
    return;
  }

  if (id === "crew-multi-agent") {
    if (Array.isArray(data.output)) {
      let html = "";
      data.output.forEach((step, i) => {
        html += `<div class="crew-step">
          <div class="crew-step-header">
            <span class="crew-agent-badge">${escapeHtml(step.agent)}</span>
            <span class="crew-task-label">Step ${i + 1}</span>
          </div>
          <div class="crew-step-body">${escapeHtml(step.result)}</div>
        </div>`;
      });
      box.innerHTML = html;
      return;
    }
  }

  box.textContent = data.output ?? JSON.stringify(data, null, 2);
}

async function resetMemory() {
  const form = document.getElementById("example-form");
  const sessionId = form.querySelector('[name="sessionId"]')?.value || "default";
  await fetch("/api/reset-memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
  const box = document.getElementById("output-box");
  box.className = "output-box empty";
  box.textContent = "Memory cleared. Start a new conversation.";
}

function copyCode() {
  const code = document.getElementById("code-display")?.textContent;
  if (code) navigator.clipboard.writeText(code);
  const btn = document.querySelector(".copy-btn");
  if (btn) {
    btn.textContent = "Copied!";
    setTimeout(() => (btn.textContent = "Copy"), 1500);
  }
}

function escapeHtml(str) {
  const el = document.createElement("span");
  el.textContent = str;
  return el.innerHTML;
}

init();
