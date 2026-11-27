(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const countChars = (value) => Array.from(String(value || '')).length;
  const STORE_KEY = 'gt-exercise-hint-v2-4399-10694';

  const questions = [
    {
      id: '27329',
      llm: '82455',
      text: '2 + 3 = ?',
      type: '单选',
      created: '2026-11-19 19:36',
      creator: 'Theta dev自动化专用',
      candidate: '先看清是把两个数合起来，再从较大的数接着往后数，最后再数一遍核对。',
    },
    {
      id: '27319',
      llm: '82446',
      text: 'Choose the greeting.',
      type: '单选',
      created: '2026-11-19 18:31',
      creator: 'Theta dev自动化专用',
      candidate: '先想清楚 greeting 指见面时的问候，再逐个看选项是不是打招呼的话，最后排除告别和感谢用语。',
    },
    {
      id: '27318',
      llm: '82445',
      text: '1 + 1 = ?',
      type: '单选',
      created: '2026-11-19 18:31',
      creator: 'Theta dev自动化专用',
      candidate: '先看清是两个数合在一起，再用手指或小物件数一数，最后核对结果。',
    },
    {
      id: '27316',
      llm: '82443',
      text: '如图,下列四个数中,比数轴上点A表示的数小的数是( )...',
      type: '单选',
      created: '2026-11-19 16:57',
      creator: 'admin',
      candidate: '先在数轴上找到点 A 的位置，再记住数轴上越靠左的数越小，最后逐个比较选项。',
    },
    {
      id: '27307',
      llm: '82434',
      text: 'Choose the greeting.',
      type: '单选',
      created: '2026-11-19 14:56',
      creator: 'Theta dev自动化专用',
      candidate: '先想清楚 greeting 指见面时的问候，再逐个看选项是不是打招呼的话，最后排除告别和感谢用语。',
    },
  ];
  const THUMB = '<span class="ex-thumb"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="16" height="15" rx="2"/><path d="m3 15 4-4 4 4 3-3 2 2"/><circle cx="19" cy="19" r="3"/></svg></span>';
  const questionFor = (id) => questions.find((question) => question.id === id);
  const newRecord = (question) => ({ qid: question.id, hint: '', process: false, explanation: true });

  let records = [newRecord(questions[0]), newRecord(questions[1])];
  let queue = [];
  let queueIndex = 0;
  let picked = new Set();
  let draft = null;
  let candidate = null;
  let undoStack = [];
  let toastTimer = null;
  let generateTimer = null;

  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (Array.isArray(stored?.records)) records = stored.records.filter((record) => questionFor(record.qid));
  } catch {
    // 读不到本地存储时用初始数据
  }

  function notify(message) {
    $('toast').textContent = message;
    $('toast').style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $('toast').style.display = 'none';
    }, 2200);
  }

  function setModal(id, open) {
    $(id).hidden = !open;
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ records }));
    } catch {
      notify('当前浏览器未允许本地存储，本次修改仅在页面内保留。');
    }
  }

  function renderRows() {
    $('exRows').innerHTML = records.map((record, index) => {
      const question = questionFor(record.qid);
      return `
      <tr>
        <td><button class="ex-drag" type="button" data-demo="拖动排序" aria-label="拖动排序">⠿</button></td>
        <td><div class="ex-ops">
          <button class="text-button" type="button" data-config="${esc(record.qid)}">编辑配置</button>
          <button class="text-button" type="button" data-demo="编辑解析/讲解">编辑解析/讲解</button>
          <button class="text-button" type="button" data-demo="编辑题干">编辑题干</button>
          <button class="text-button danger" type="button" data-remove="${esc(record.qid)}">删除</button>
        </div></td>
        <td>${index + 1}</td>
        <td>${esc(record.qid)}</td>
        <td>${esc(question.llm)}</td>
        <td>${esc(question.text)}</td>
        <td>--</td>
        <td>${esc(question.type)}</td>
        <td>${THUMB}</td>
      </tr>`;
    }).join('');
    $('exTotal').textContent = records.length;
  }

  function renderPicker() {
    const text = $('exSearchText').value.trim().toLowerCase();
    const ids = $('exSearchId').value.split(',').map((value) => value.trim()).filter(Boolean);
    const type = $('exSearchType').value;
    const filtered = questions.filter((question) => (
      (!text || question.text.toLowerCase().includes(text))
      && (!ids.length || ids.includes(question.id))
      && (type === '全部' || question.type === type)
    ));
    $('exPickRows').innerHTML = filtered.map((question) => {
      const added = records.some((record) => record.qid === question.id);
      return `
      <tr data-pick="${esc(question.id)}" class="${added ? 'added' : picked.has(question.id) ? 'selected' : ''}">
        <td class="radio-col"><input type="checkbox" ${added ? 'checked disabled' : picked.has(question.id) ? 'checked' : ''} aria-label="选择题目 ${esc(question.id)}"></td>
        <td>${esc(question.id)}</td>
        <td>${esc(question.text)}</td>
        <td>${THUMB}</td>
        <td>${esc(question.type)}</td>
        <td>${esc(question.created)}</td>
        <td>${esc(question.creator)}</td>
      </tr>`;
    }).join('');
    $('exPickEmpty').hidden = filtered.length > 0;
    $('exSelectedCount').textContent = picked.size;
    $('exCheckAll').checked = picked.size > 0 && questions.every((question) => picked.has(question.id) || records.some((record) => record.qid === question.id));
  }

  function openPicker() {
    picked = new Set();
    $('exSearchText').value = '';
    $('exSearchId').value = '';
    $('exSearchType').value = '全部';
    renderPicker();
    setModal('exPickerMask', true);
  }

  function addPicked() {
    if (!picked.size) {
      notify('请先选择题目');
      return;
    }
    const added = questions.filter((question) => picked.has(question.id));
    added.forEach((question) => records.push(newRecord(question)));
    saveRecords();
    renderRows();
    setModal('exPickerMask', false);
    openQueue(added.map((question) => question.id));
  }

  function openQueue(ids) {
    queue = ids;
    queueIndex = 0;
    openConfig(queue[0]);
  }

  function updateHintState() {
    $('exHintCount').textContent = `${countChars($('exHint').value)}/80 字`;
  }

  function clearHintError() {
    $('exHintError').textContent = '';
    $('exHint').classList.remove('invalid');
  }

  function resetCandidate() {
    clearTimeout(generateTimer);
    candidate = null;
    $('exGenerate').disabled = false;
    $('exCandidate').hidden = true;
    $('exHintStatus').textContent = '';
  }

  function openConfig(qid) {
    const record = records.find((item) => item.qid === qid);
    if (!record) return;
    draft = copy(record);
    undoStack = [];
    resetCandidate();
    clearHintError();
    $('exQuestion').textContent = questionFor(qid).text;
    $('exHint').value = draft.hint;
    $('exUndo').hidden = true;
    document.querySelectorAll('[name=exProcess]').forEach((input) => {
      input.checked = (input.value === 'yes') === draft.process;
    });
    document.querySelectorAll('[name=exExplanation]').forEach((input) => {
      input.checked = (input.value === 'yes') === draft.explanation;
    });
    $('exStep').textContent = `${queueIndex + 1} / ${queue.length}`;
    updateHintState();
    setModal('exMask', true);
    $('exScroll').scrollTop = 0;
  }

  function closeConfig() {
    resetCandidate();
    draft = null;
    setModal('exMask', false);
  }

  function hintValidation() {
    const value = $('exHint').value.trim();
    if (!value) return '请填写思路点拨。';
    if (countChars(value) > 80) return '思路点拨不能超过 80 字。';
    if (/(答案(是|为)?|应选|故选|选择)\s*[：:]?\s*[A-D]/i.test(value)) {
      return '请提示关键条件和判断方法，不要直接写出答案。';
    }
    return '';
  }

  function saveConfig() {
    if (!draft) return;
    clearHintError();
    const issue = hintValidation();
    if (issue) {
      $('exHintError').textContent = issue;
      $('exHint').classList.add('invalid');
      $('exHintSection').scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('exHint').focus();
      return;
    }
    draft.hint = $('exHint').value.trim();
    draft.process = document.querySelector('[name=exProcess]:checked')?.value === 'yes';
    draft.explanation = document.querySelector('[name=exExplanation]:checked')?.value === 'yes';
    const index = records.findIndex((record) => record.qid === draft.qid);
    if (index >= 0) records[index] = copy(draft);
    saveRecords();
    renderRows();
    if (queueIndex < queue.length - 1) {
      queueIndex += 1;
      openConfig(queue[queueIndex]);
      return;
    }
    closeConfig();
    notify('题目配置已保存。');
  }

  function generateCandidate() {
    if (!draft) return;
    const qid = draft.qid;
    $('exHintStatus').textContent = '正在生成…';
    $('exGenerate').disabled = true;
    generateTimer = setTimeout(() => {
      $('exGenerate').disabled = false;
      if (!draft || draft.qid !== qid) return;
      candidate = questionFor(qid).candidate;
      $('exCandidateText').textContent = candidate;
      $('exCandidate').hidden = false;
      $('exHintStatus').textContent = '';
      clearHintError();
    }, 900);
  }

  function setHint(value) {
    undoStack.push($('exHint').value);
    $('exHint').value = value;
    $('exUndo').hidden = false;
    clearHintError();
    updateHintState();
  }

  function finish() {
    const missing = records.find((record) => !record.hint.trim());
    if (missing) {
      openQueue([missing.qid]);
      notify(`第 ${records.indexOf(missing) + 1} 题还没有思路点拨，请先补充。`);
      return;
    }
    notify('习题课已保存。');
  }

  $('exAdd').onclick = openPicker;
  $('exFinish').onclick = finish;
  $('exAddSelected').onclick = addPicked;
  $('exSearch').onclick = renderPicker;
  $('exReset').onclick = () => {
    $('exSearchText').value = '';
    $('exSearchId').value = '';
    $('exSearchType').value = '全部';
    renderPicker();
  };
  $('exCheckAll').onchange = (event) => {
    picked = new Set(event.target.checked
      ? questions.filter((question) => !records.some((record) => record.qid === question.id)).map((question) => question.id)
      : []);
    renderPicker();
  };
  $('exClose').onclick = closeConfig;
  $('exSave').onclick = saveConfig;
  $('exForm').onsubmit = (event) => {
    event.preventDefault();
    saveConfig();
  };
  $('exHint').oninput = () => {
    clearHintError();
    updateHintState();
  };
  $('exGenerate').onclick = generateCandidate;
  $('exClear').onclick = () => {
    if ($('exHint').value) setHint('');
  };
  $('exUndo').onclick = () => {
    if (!undoStack.length) return;
    $('exHint').value = undoStack.pop();
    $('exUndo').hidden = undoStack.length === 0;
    updateHintState();
  };
  $('exAdopt').onclick = () => {
    if (!candidate) return;
    setHint(candidate);
    candidate = null;
    $('exCandidate').hidden = true;
    $('exHint').focus();
  };
  $('exDiscard').onclick = () => {
    candidate = null;
    $('exCandidate').hidden = true;
  };

  document.addEventListener('click', (event) => {
    const close = event.target.closest('[data-close]');
    if (close) {
      setModal(close.dataset.close, false);
      return;
    }
    const config = event.target.closest('[data-config]');
    if (config) {
      openQueue([config.dataset.config]);
      return;
    }
    const pick = event.target.closest('[data-pick]');
    if (pick && !pick.classList.contains('added')) {
      const id = pick.dataset.pick;
      if (picked.has(id)) picked.delete(id);
      else picked.add(id);
      renderPicker();
      return;
    }
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      records = records.filter((record) => record.qid !== remove.dataset.remove);
      saveRecords();
      renderRows();
      return;
    }
    const demo = event.target.closest('[data-demo]');
    if (demo) notify(`${demo.dataset.demo}未连接线上服务，本原型保留交互入口。`);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!$('exMask').hidden) closeConfig();
    else if (!$('exPickerMask').hidden) setModal('exPickerMask', false);
  });

  renderRows();
})();
