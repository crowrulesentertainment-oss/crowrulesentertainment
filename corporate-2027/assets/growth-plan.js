(() => {
  "use strict";
  const STORAGE_KEY = "crowrules-growth-ideas-2027-v1";
  const CHECK_KEY = "crowrules-growth-checklist-2027-v1";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  let ideas = [];
  try { ideas = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); if (!Array.isArray(ideas)) ideas = []; } catch (_) { ideas = []; }
  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas)); } catch (_) { alert("This browser could not save the idea board. Export a backup before leaving."); } };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const form = $("#idea-form"), list = $("#idea-list"), count = $("#idea-count"), filter = $("#idea-filter"), search = $("#idea-search");
  const render = () => {
    if (!list) return;
    const query = (search?.value || "").trim().toLowerCase();
    const selected = filter?.value || "All";
    const visible = ideas.filter(item => (selected === "All" || item.brand === selected) && (!query || [item.title,item.details,item.category,item.brand].join(" ").toLowerCase().includes(query)));
    if (count) count.textContent = ideas.length + (ideas.length === 1 ? " IDEA" : " IDEAS");
    if (!visible.length) {
      list.innerHTML = '<div class="idea-empty">' + (ideas.length ? "No ideas match this filter. Try another division or search." : "Your board is ready. Add a starter prompt or capture a new idea.") + '</div>';
      return;
    }
    list.innerHTML = visible.map(item => '<article class="idea-item" data-id="' + escapeHTML(item.id) + '"><div class="idea-item-top"><div><h4>' + escapeHTML(item.title) + '</h4><div class="idea-meta"><span class="idea-tag">' + escapeHTML(item.brand) + '</span><span class="idea-tag">' + escapeHTML(item.category) + '</span><span class="idea-tag priority-' + escapeHTML(item.priority.toLowerCase()) + '">' + escapeHTML(item.priority) + ' priority</span></div></div></div>' + (item.details ? '<p>' + escapeHTML(item.details) + '</p>' : '') + '<div class="idea-item-actions"><label class="visually-hidden" for="status-' + escapeHTML(item.id) + '">Idea status</label><select id="status-' + escapeHTML(item.id) + '" data-status="' + escapeHTML(item.id) + '">' + ["Backlog","Exploring","Ready to test","On hold"].map(status => '<option ' + (item.status === status ? "selected" : "") + '>' + status + '</option>').join("") + '</select><span class="idea-tag">Added ' + escapeHTML(item.created || "today") + '</span><button type="button" class="idea-delete" data-delete="' + escapeHTML(item.id) + '">REMOVE ×</button></div></article>').join("");
  };
  const addIdea = (data) => {
    const item = { id: (window.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)), title: data.title, brand: data.brand, category: data.category, details: data.details || "", priority: data.priority || "Medium", status: data.status || "Backlog", created: new Date().toLocaleDateString() };
    ideas.unshift(item); save(); render();
  };
  form?.addEventListener("submit", event => {
    event.preventDefault();
    const title = $("#idea-title").value.trim();
    if (!title) return;
    addIdea({ title, brand: $("#idea-brand").value, category: $("#idea-category").value, details: $("#idea-details").value.trim(), priority: $("#idea-priority").value, status: $("#idea-status").value });
    form.reset(); $("#idea-title").focus();
  });
  $$(".starter-add").forEach(button => button.addEventListener("click", () => {
    addIdea({ title: button.dataset.starter, brand: button.dataset.brand, category: button.dataset.category, details: "Starter prompt — add a practical next step and define what success would look like.", priority: "Medium", status: "Backlog" });
    button.textContent = "ADDED TO YOUR BOARD ✓";
    window.setTimeout(() => { button.textContent = "＋ ADD TO IDEA BOARD"; }, 1800);
  }));
  filter?.addEventListener("change", render);
  search?.addEventListener("input", render);
  list?.addEventListener("change", event => {
    const id = event.target.dataset.status;
    if (!id) return;
    const item = ideas.find(entry => entry.id === id);
    if (item) { item.status = event.target.value; save(); }
  });
  list?.addEventListener("click", event => {
    const id = event.target.dataset.delete;
    if (!id) return;
    ideas = ideas.filter(item => item.id !== id); save(); render();
  });
  $("#export-ideas")?.addEventListener("click", () => {
    const payload = { exportedAt: new Date().toISOString(), title: "CrowRules Entertainment 2027 Growth Ideas", ideas };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob), anchor = document.createElement("a");
    anchor.href = url; anchor.download = "crowrules-2027-growth-ideas.json"; anchor.click(); URL.revokeObjectURL(url);
  });
  $("#clear-ideas")?.addEventListener("click", () => {
    if (!ideas.length || !confirm("Clear all saved ideas from this browser? Export a backup first if you need one.")) return;
    ideas = []; save(); render();
  });
  const checklist = $$(".review-checks input");
  let checked = [];
  try { checked = JSON.parse(localStorage.getItem(CHECK_KEY) || "[]"); } catch (_) { checked = []; }
  checklist.forEach((input,index) => {
    input.checked = Boolean(checked[index]);
    input.addEventListener("change", () => {
      checked[index] = input.checked;
      try { localStorage.setItem(CHECK_KEY, JSON.stringify(checked)); } catch (_) {}
    });
  });

  // First-90-days execution tracker (browser-local, separate from the idea board).
  const EXEC_KEY = "crowrules-growth-execution-2027-v1";
  const executionChecks = $("[data-execution-task]");
  let executionState = {};
  try { executionState = JSON.parse(localStorage.getItem(EXEC_KEY) || "{}"); if (!executionState || typeof executionState !== "object" || Array.isArray(executionState)) executionState = {}; } catch (_) { executionState = {}; }
  const updateExecution = () => {
    const complete = executionChecks.filter(input => input.checked).length;
    const percent = executionChecks.length ? Math.round(complete / executionChecks.length * 100) : 0;
    const value = $("#execution-progress-value"), fill = $("#execution-progress-fill"), bar = $("#execution-progress-bar");
    if (value) value.textContent = percent + "%";
    if (fill) fill.style.width = percent + "%";
    if (bar) bar.setAttribute("aria-valuenow", String(percent));
  };
  executionChecks.forEach(input => {
    input.checked = Boolean(executionState[input.dataset.executionTask]);
    input.addEventListener("change", () => {
      executionState[input.dataset.executionTask] = input.checked;
      try { localStorage.setItem(EXEC_KEY, JSON.stringify(executionState)); } catch (_) {}
      updateExecution();
    });
  });
  updateExecution();

  render();
})();
