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
  const STORE_KEY = 'gt-exercise-hint-v1-4399-10694';

  const questions = [
    {
      id: '55674',
      text: '下列各式中，属于单项式的是（ ）',
      type: '单选',
      candidate: '先观察项的数量和运算关系，再排除含加减号、分母含字母的式子，最后核对系数与字母部分。',
    },
    {
      id: '55675',
      text: '单项式 -3a²b 的系数和次数分别是多少？',
      type: '单选',
      candidate: '先找数字因数确定系数，再数每个字母的指数并求和，最后核对负号是否保留。',
    },
    {
      id: '55676',
      text: '若单项式 2xᵐy³ 的次数为 7，求 m 的值。',
      type: '单选',
      candidate: '次数由所有字母指数相加得到，先列 m+3=7，再检查 m 是否符合指数条件。',
    },
  ];
  const questionFor = (id) => questions.find((question) => question.id === id);
  const newRecord = (question) => ({ qid: question.id, hint: '', process: false, explanation: true });

  let records = [newRecord(questions[0])];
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
        <td>${esc(question.text)}</td>
        <td>${esc(question.type)}</td>
        <td>${record.hint ? `<button class="text-button hint-view" type="button" data-view-hint="${esc(record.qid)}">查看</button>` : '<em class="missing-value">—</em>'}</td>
      </tr>`;
    }).join('');
    $('exEmpty').hidden = records.length > 0;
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

  function addQuestion() {
    const next = questions.find((question) => !records.some((record) => record.qid === question.id));
    if (!next) {
      notify('示例题目已全部添加。');
      return;
    }
    records.push(newRecord(next));
    saveRecords();
    renderRows();
    openConfig(next.id);
  }

  $('exAdd').onclick = addQuestion;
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
      openConfig(config.dataset.config);
      return;
    }
    const viewHint = event.target.closest('[data-view-hint]');
    if (viewHint) {
      $('hintViewText').textContent = records.find((record) => record.qid === viewHint.dataset.viewHint)?.hint || '';
      setModal('hintViewMask', true);
      $('hintViewClose').focus();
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
    if (!$('hintViewMask').hidden) setModal('hintViewMask', false);
    else if (!$('exMask').hidden) closeConfig();
  });

  renderRows();
})();
