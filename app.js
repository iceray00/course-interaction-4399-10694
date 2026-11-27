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
  const DURATION = 1050;
  const STORE_KEY = 'gt-vh-course-hint-v4-4399-10694';

  const questions = [
    {
      id: '55674',
      text: '下列各式中，属于单项式的是（ ）',
      raw: '下列各式中，属于单项式的是（ ）',
      type: '单选',
      typeName: '单项式判断',
      created: '2026-11-19 14:20',
      creator: '教研员',
      hint: '先看各式中是否只含一个乘积项，再检查字母是否只出现在分母或根号中。',
      alternate: '先观察项的数量和运算关系，再排除含加减号、分母含字母的式子，最后核对系数与字母部分。',
      explanation: false,
    },
    {
      id: '55675',
      text: '单项式 -3a²b 的系数和次数分别是多少？',
      raw: '单项式-3a²b的系数和次数分别是多少？',
      type: '单选',
      typeName: '系数与次数',
      created: '2026-11-19 14:26',
      creator: '教研员',
      hint: '把数字因数与字母部分分开，系数看数字因数，次数把各字母指数相加。',
      alternate: '先找数字因数确定系数，再数每个字母的指数并求和，最后核对负号是否保留。',
      explanation: true,
    },
    {
      id: '55676',
      text: '若单项式 2xᵐy³ 的次数为 7，求 m 的值。',
      raw: '若单项式2xᵐy³的次数为7，求m的值。',
      type: '单选',
      typeName: '求单项式参数',
      created: '2026-11-19 14:33',
      creator: '教研员',
      hint: '先把单项式次数写成各字母指数之和，再代入已知次数建立等式。',
      alternate: '次数由所有字母指数相加得到，先列 m+3=7，再检查 m 是否符合指数条件。',
      explanation: false,
    },
    {
      id: '55677',
      text: '下列关于单项式的说法中，正确的是（ ）',
      raw: '下列关于单项式的说法中，正确的是（ ）',
      type: '多选',
      typeName: '单项式概念辨析',
      created: '2026-11-19 14:40',
      creator: '教研员',
      hint: '逐项检查是否只有一个乘积项，并区分系数、字母和指数的定义。',
      alternate: '先依据单项式定义排除含加减号的式子，再分别核对系数和次数的计算规则。',
      explanation: false,
    },
  ];

  const seedRecords = [
    {
      uid: 'card-10',
      number: 10,
      kind: '单选',
      time: 16 * 60 + 57,
      qid: '55674',
      text: '如图，点 C 在线段 AB 上，AC=4，AB=10，求 BC 的长。',
      typeName: '线段关系',
      hint: '先写出 AC+BC=AB，再把已知长度代入，最后检查结果是否小于 AB。',
      wrongbook: false,
      explanation: true,
      process: false,
      practice: false,
    },
    {
      uid: 'card-11',
      number: 11,
      kind: '单选',
      time: 19 * 60 + 20,
      qid: '55675',
      text: '点 P 从点 A 出发沿线段 AB 向点 B 运动，速度为每秒 2 个单位，AB=12。2 秒后 AP 的长是多少？',
      typeName: '动点问题',
      hint: '',
      wrongbook: false,
      explanation: true,
      process: true,
      practice: true,
    },
    {
      uid: 'card-12',
      number: 12,
      kind: 'AI讲练-单选 共2题',
      time: 19 * 60 + 44,
      qid: '55676',
      text: 'M 是线段 AB 的中点，AB=8。若点 N 在线段 MB 上，且 MN=1，求 AN 的长。',
      typeName: '线段中点',
      hint: '',
      wrongbook: true,
      explanation: true,
      process: false,
      practice: false,
    },
    {
      uid: 'card-13',
      number: 13,
      kind: '单选',
      time: 21 * 60 + 35,
      qid: '55677',
      text: '线段 AB=14，点 C 在直线 AB 上，AC=6。点 D 是 BC 的中点，求 AD 的长。',
      typeName: '分类讨论',
      hint: '',
      wrongbook: false,
      explanation: false,
      process: false,
      practice: false,
    },
  ];

  let records = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    records = Array.isArray(saved?.records) ? saved.records : [];
  } catch {
    records = [];
  }

  let playing = false;
  let playTimer = null;
  let currentTime = 0;
  let selectedQuestionId = null;
  let pickerMode = 'new';
  let currentUid = null;
  let draft = null;
  let baseline = '';
  let candidate = null;
  let undoStack = [];
  let confirmResolver = null;
  let toastTimer = null;
  let previewTimer = null;
  let previewPlaying = false;
  let previewTime = 0;

  const deepEqual = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const cloneDraft = () => draft && copy(draft);
  const isAiPractice = (record) => String(record?.kind || '').includes('AI讲练') || record?.aiPractice === true;
  const secondsToClock = (seconds) => {
    const safe = Math.max(0, Math.min(DURATION, Number(seconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };
  const secondsToMedia = (seconds) => {
    const safe = Math.max(0, Math.min(DURATION, Number(seconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const millis = Math.floor((safe % 1) * 1000);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  };
  const clockToSeconds = (clock) => {
    const match = String(clock).trim().match(/^(\d{1,3}):([0-5]\d)$/);
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  };
  const countChars = (value) => Array.from(String(value || '')).length;
  const questionFor = (qid) => questions.find((question) => question.id === qid) || null;
  const findRecord = (uid) => records.find((record) => record.uid === uid) || null;
  const dirty = () => Boolean(draft) && !deepEqual(draft, JSON.parse(baseline));

  function notify(message) {
    $('toast').textContent = message;
    $('toast').style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $('toast').style.display = 'none';
    }, 3200);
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

  function renderCards() {
    $('groupCount').textContent = String(records.length);
    $('interactionSummary').hidden = records.length === 0;
    $('interactionEmpty').hidden = records.length > 0;
    $('cards').hidden = records.length === 0;
    $('cards').innerHTML = records.map((record) => {
      const aiPractice = isAiPractice(record);
      const missingHint = aiPractice && record.wrongbook && !record.hint.trim();
      const hasHint = Boolean(record.hint.trim());
      const details = aiPractice ? `
        <div><span>讲解入口</span>${record.explanation ? '展示' : '不展示'}</div>
        <div><span>需要提交作答过程</span>${record.process ? '是' : '否'}</div>
        <div><span>题目ID</span>${esc(record.qid || '—')}</div>
        <div><span>LLM题目ID</span>${esc(record.llmId || '—')}</div>
        <div><span>需要加练</span>${record.practice ? '是' : '否'}</div>
        <div><span>自动加错题本</span>${record.wrongbook ? '是' : '否'}</div>
        <div><span>思路点拨</span>${hasHint ? `<button class="text-button hint-view" type="button" data-view-hint="${esc(record.uid)}">查看</button>` : `<em class="${missingHint ? 'missing-value' : ''}">—</em>`}</div>
      ` : `
        <div><span>自动加错题本</span>${record.wrongbook ? '是' : '否'}</div>
        <div><span>统计正确率</span>${record.explanation ? '是' : '否'}</div>
        <div><span>有等待态引导</span>否</div>
        <div><span>配置跳转</span>${record.explanation ? '是' : '否'}</div>
        <div><span>配置追问</span>否</div>
        <div><span>个性化片段</span>无</div>
      `;
      return `
        <article class="interaction-card ${missingHint ? 'attention' : ''}" data-uid="${esc(record.uid)}">
          <div class="card-head">
            <span class="card-index">${record.number}</span>
            <span class="card-kind"><svg><use href="#i-info"/></svg>${esc(record.kind)}</span>
            <span class="card-time">${secondsToClock(record.time)}</span>
            <div class="card-actions">
              <button data-edit="${esc(record.uid)}" aria-label="编辑交互"><svg><use href="#i-edit"/></svg></button>
              <button data-delete="${esc(record.uid)}" aria-label="删除交互"><svg><use href="#i-trash"/></svg></button>
            </div>
          </div>
          <div class="card-body">
            <p class="card-question">${esc(record.text)}</p>
            <div class="card-details">${details}</div>
          </div>
        </article>
      `;
    }).join('');
    $('markers').innerHTML = records.map((record) => `
      <button style="left:${Math.min(100, record.time / DURATION * 100)}%" data-locate="${esc(record.uid)}" aria-label="定位到第${record.number}条交互">${record.number}</button>
    `).join('');
  }

  function renderPlayback() {
    $('timeline').value = String(Math.min(DURATION, currentTime));
    $('playtime').textContent = `${secondsToMedia(currentTime)} / ${secondsToMedia(DURATION)}`;
    $('videoTimecode').textContent = secondsToMedia(currentTime);
    const icon = playing ? 'i-pause' : 'i-play';
    $('play').innerHTML = `<svg><use href="#${icon}"/></svg>`;
    $('stagePlay').innerHTML = `<svg><use href="#${icon}"/></svg>`;
    $('videoStage').classList.toggle('is-playing', playing);
  }

  function togglePlayback() {
    playing = !playing;
    clearInterval(playTimer);
    if (playing) {
      playTimer = setInterval(() => {
        currentTime = Math.min(DURATION, currentTime + 0.25);
        if (currentTime >= DURATION) {
          playing = false;
          clearInterval(playTimer);
        }
        renderPlayback();
      }, 250);
    }
    renderPlayback();
  }

  function seek(time) {
    currentTime = Math.max(0, Math.min(DURATION, Number(time) || 0));
    renderPlayback();
  }

  function renderFrameOptions() {
    $('frameSelect').innerHTML = Array.from({ length: 30 }, (_, index) =>
      `<option value="${index}">${String(index).padStart(2, '0')}f</option>`
    ).join('');
  }

  function updateFrameMeta() {
    const seconds = clockToSeconds($('popupTime').value);
    $('frameMeta').textContent = seconds === null
      ? '请输入“分:秒”格式'
      : `30 fps（00:${secondsToClock(seconds)}:${String(Number($('frameSelect').value) * 33).padStart(3, '0')}）`;
  }

  function renderQuestions() {
    const keyword = $('searchText').value.trim().toLowerCase();
    const ids = $('searchId').value.split(',').map((value) => value.trim()).filter(Boolean);
    const type = $('searchType').value;
    const filtered = questions.filter((question) => {
      const keywordMatch = !keyword || question.text.toLowerCase().includes(keyword) || question.raw.toLowerCase().includes(keyword);
      const idMatch = ids.length === 0 || ids.includes(question.id);
      const typeMatch = type === '全部' || question.type === type;
      return keywordMatch && idMatch && typeMatch;
    });
    $('questionRows').innerHTML = filtered.map((question) => `
      <tr data-qid="${esc(question.id)}" class="${selectedQuestionId === question.id ? 'selected' : ''}">
        <td class="radio-col"><input type="radio" name="questionSelect" value="${esc(question.id)}" ${selectedQuestionId === question.id ? 'checked' : ''} aria-label="选择题目 ${esc(question.id)}"></td>
        <td>${esc(question.id)}</td>
        <td class="question-cell">${esc(question.text)}</td>
        <td class="question-cell">${esc(question.raw)}</td>
        <td>${esc(question.type)}</td>
        <td>${esc(question.created)}</td>
        <td>${esc(question.creator)}</td>
      </tr>
    `).join('');
    $('questionEmpty').hidden = filtered.length > 0;
    $('addSelected').disabled = !selectedQuestionId;
  }

  function openPicker(mode = 'new') {
    pickerMode = mode;
    selectedQuestionId = mode === 'editor' && draft?.qid ? draft.qid : null;
    $('searchText').value = '';
    $('searchId').value = '';
    $('searchType').value = '全部';
    renderQuestions();
    setModal('pickerMask', true);
    setTimeout(() => $('searchText').focus(), 30);
  }

  function chooseQuestion(question) {
    if (!question) return;
    if (pickerMode === 'editor') {
      const changed = draft.qid !== question.id;
      draft.qid = question.id;
      draft.text = question.text;
      draft.typeName = question.typeName || draft.typeName || question.type;
      if (changed) {
        draft.hint = '';
        candidate = null;
        undoStack = [];
        $('hintCandidate').hidden = true;
        $('hintStatus').textContent = '';
      }
      setModal('pickerMask', false);
      renderEditor();
      if (changed) $('hintInput').focus();
      return;
    }
    setModal('pickerMask', false);
    openEditor(null, question);
  }

  function openEditor(uid = null, presetQuestion = null) {
    const existing = uid ? findRecord(uid) : null;
    currentUid = uid;
    if (existing) {
      draft = copy(existing);
    } else {
      const question = presetQuestion || questions[0];
      draft = {
        uid: `card-${Date.now()}`,
        number: records.reduce((max, record) => Math.max(max, record.number), 0) + 1,
        kind: 'AI讲练-单选',
        aiPractice: true,
        time: currentTime || 5 * 60 + 31,
        qid: question?.id || '',
        text: question?.text || '',
        typeName: question?.typeName || question?.type || '单项式判断',
        hint: '',
        wrongbook: true,
        explanation: false,
        process: false,
        practice: true,
      };
    }
    baseline = JSON.stringify(draft);
    candidate = null;
    undoStack = [];
    $('editorTitle').textContent = existing ? '编辑富文本题目交互' : '添加富文本题目交互';
    renderEditor();
    setModal('editorMask', true);
    $('editorScroll').scrollTop = 0;
    setTimeout(() => $('popupTime').focus(), 30);
  }

  function renderEditor() {
    const question = questionFor(draft.qid);
    $('questionId').value = draft.qid || '';
    $('questionPreview').textContent = draft.text || '请选择题目';
    $('questionStatus').textContent = question?.explanation ? '本题有讲解' : '本题暂无讲解';
    $('popupTime').value = secondsToClock(draft.time);
    $('frameSelect').value = String(Math.floor((draft.time % 1) * 30));
    $('typeName').value = draft.typeName || '';
    $('hintInput').value = draft.hint || '';
    $('hintCandidate').hidden = !candidate;
    $('candidateText').textContent = candidate?.text || '';
    $('undoHint').hidden = undoStack.length === 0;
    $('hintStatus').textContent = '';
    document.querySelectorAll('[name=answerProcess]').forEach((input) => {
      input.checked = input.value === 'yes' ? draft.process : input.value === 'no' ? !draft.process : false;
    });
    document.querySelectorAll('[name=explanation]').forEach((input) => {
      input.checked = input.value === 'yes' ? draft.explanation : input.value === 'no' ? !draft.explanation : false;
    });
    $('practiceSwitch').checked = draft.practice;
    $('practiceExtra').hidden = !draft.practice;
    $('timeError').textContent = '';
    $('nameError').textContent = '';
    $('hintError').textContent = '';
    $('hintInput').classList.remove('invalid');
    updateHintState();
    updateFrameMeta();
  }

  function updateHintState() {
    if (!draft) return;
    const length = countChars(draft.hint);
    $('hintCount').textContent = `${length}/80 字`;
    $('hintCount').classList.toggle('warn', length > 80);
  }

  function hintValidation() {
    const value = draft.hint.trim();
    if (!value) return '请填写思路点拨。';
    if (countChars(value) > 80) return '思路点拨不能超过 80 字。';
    if (/(答案(是|为)?|应选|故选|选择)\s*[：:]?\s*[A-D]/i.test(value)) {
      return '请提示关键条件和判断方法，不要直接写出答案。';
    }
    return '';
  }

  async function requestCloseEditor() {
    if (!draft) return;
    if ((dirty() || candidate) && !await askConfirm('放弃本次编辑？', '本次修改和尚未采用的候选不会保存。', '放弃修改', '继续编辑')) return;
    closeEditor();
  }

  function closeEditor() {
    draft = null;
    baseline = '';
    candidate = null;
    currentUid = null;
    setModal('editorMask', false);
  }

  function saveEditor() {
    if (!draft) return;
    $('timeError').textContent = '';
    $('nameError').textContent = '';
    $('hintError').textContent = '';
    $('hintInput').classList.remove('invalid');
    const time = clockToSeconds($('popupTime').value);
    if (time === null || time >= DURATION) {
      $('timeError').textContent = '请输入课程时长内的时间，格式为“分:秒”。';
      $('popupTime').focus();
      return;
    }
    if (!$('typeName').value.trim()) {
      $('nameError').textContent = '请填写题型名称。';
      $('typeName').focus();
      return;
    }
    const issue = hintValidation();
    if (issue) {
      $('hintError').textContent = issue;
      $('hintInput').classList.add('invalid');
      $('hintSection').scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('hintInput').focus();
      return;
    }
    draft.time = time;
    draft.typeName = $('typeName').value.trim();
    draft.process = document.querySelector('[name=answerProcess]:checked')?.value === 'yes';
    draft.explanation = document.querySelector('[name=explanation]:checked')?.value === 'yes';
    draft.practice = $('practiceSwitch').checked;
    draft.wrongbook = true;
    if (currentUid) {
      const index = records.findIndex((record) => record.uid === currentUid);
      if (index >= 0) records[index] = copy(draft);
    } else {
      records.push(copy(draft));
    }
    records.sort((left, right) => left.time - right.time);
    saveRecords();
    renderCards();
    closeEditor();
    notify('题目交互已保存，思路点拨已同步配置。');
  }

  function generateCandidate() {
    if (!draft) return;
    const question = questionFor(draft.qid);
    $('hintStatus').textContent = '正在生成…';
    $('generateHint').disabled = true;
    setTimeout(() => {
      $('generateHint').disabled = false;
      if (!draft) return;
      const text = question?.alternate || '先观察单项式的组成，再根据字母指数判断系数和次数，最后核对定义。';
      candidate = { text, qid: draft.qid };
      $('candidateText').textContent = text;
      $('hintCandidate').hidden = false;
      $('hintError').textContent = '';
      $('hintInput').classList.remove('invalid');
      $('hintStatus').textContent = '';
    }, 900);
  }

  function adoptCandidate() {
    if (!candidate || !draft) return;
    undoStack.push(draft.hint);
    draft.hint = candidate.text;
    $('hintInput').value = draft.hint;
    candidate = null;
    $('hintCandidate').hidden = true;
    $('undoHint').hidden = false;
    $('hintError').textContent = '';
    $('hintInput').classList.remove('invalid');
    $('hintStatus').textContent = '';
    updateHintState();
    $('hintInput').focus();
  }

  async function askConfirm(title, text, yesLabel = '确认', noLabel = '取消') {
    if (confirmResolver) return false;
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    $('confirmYes').textContent = yesLabel;
    $('confirmNo').textContent = noLabel;
    setModal('confirmMask', true);
    $('confirmNo').focus();
    return new Promise((resolve) => {
      confirmResolver = resolve;
    });
  }

  function resolveConfirm(value) {
    setModal('confirmMask', false);
    const resolver = confirmResolver;
    confirmResolver = null;
    resolver?.(value);
  }

  let vhStep = 1;
  let vhDraft = { wrongbook: false, hint: '' };
  let vhCandidate = null;
  let vhGenerateTimer = null;
  let vhUndoStack = [];
  let vhOptions = ['', ''];
  let vhAnswer = null;
  const VH_MIN_OPTIONS = 2;
  const VH_MAX_OPTIONS = 6;
  const VH_CANDIDATE = '先读清题目问的是什么，再逐个选项对照条件判断，最后回到题干核对。';
  const optionLetter = (index) => String.fromCharCode(65 + index);

  const VH_TOOLBAR = (() => {
    const icon = (path) => `<i><svg viewBox="0 0 24 24"><path d="${path}"/></svg></i>`;
    const text = (label, cls = '') => `<i class="t ${cls}">${label}</i>`;
    const pick = (label, width) => `<i class="pick" style="width:${width}px">${label}</i>`;
    const gap = '<em></em>';
    return [
      pick('正文', 80), pick('默认字号', 82), pick('1', 36), gap,
      text('B', 'b'), text('I', 'it'), text('U', 'u'), text('S', 's'), text('﹏'), text('•••'), gap,
      icon('M9 6h12M9 12h12M9 18h12M4 5v3M3.5 11H5l-1.5 2H5M3.5 16H5v3H3.5'),
      icon('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01'),
      icon('M4 5h13v15H4zM8 11l3 3 9-9'), gap,
      text('❝'), icon('M5 4h10l4 4v12H5zM12 17v-7m-3 3 3-3 3 3'), icon('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5'), text('√x'), gap,
      text('x<sub>2</sub>'), text('x<sup>2</sup>'), gap,
      icon('M3 5h18M11 10h10M11 14h10M3 19h18M7 9l-4 3 4 3'), icon('M3 5h18M11 10h10M11 14h10M3 19h18M3 9l4 3-4 3'), gap,
      icon('M4 4v16M8 8h8M8 14h12'), icon('M12 4v16M7 8h10M5 14h14'), icon('M5 9h14M5 15h14'), icon('M20 4v16M8 8h8M4 14h12'), gap,
      text('A', 'u drop'), `<i class="drop"><svg viewBox="0 0 24 24"><path d="M4 21h16M7 16l9-11 3 3-9 11H7z"/></svg></i>`, gap,
      icon('M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16'), gap,
      icon('M4 15l9-10 7 6-8 9H8zM9 20h11'), icon('M5 4h11v5H5zM16 6h3v6h-8v8'),
      icon('M9 7l-5 4 5 4M4 11h10a5 5 0 0 1 0 10h-3'), icon('M15 7l5 4-5 4M20 11H10a5 5 0 0 0 0 10h3'),
      icon('M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5'),
    ].join('');
  })();

  function renderVHPreview() {
    const mode = document.querySelector('[name=vhOptionContent]:checked')?.value || 'title';
    const style = document.querySelector('[name=vhOptionStyle]:checked')?.value || 'multi';
    const columns = style === 'multi' ? vhOptions.length : Number(style);
    $('vhPreviewType').textContent = $('vhQuestionType').value;
    $('vhPreviewOptions').style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    $('vhPreviewOptions').innerHTML = vhOptions.map((value, index) => {
      const content = value.trim();
      const label = mode === 'title' || !content ? optionLetter(index) : mode === 'both' ? `${optionLetter(index)}　${content}` : content;
      return `<span>${esc(label)}</span>`;
    }).join('');
  }

  function renderVHAnswer() {
    $('vhAnswerRow').hidden = !$('vhHasAnswer').checked;
    $('vhAnswerChoices').innerHTML = vhOptions.map((_, index) => `
      <label><input type="radio" name="vhAnswer" value="${index}" ${vhAnswer === index ? 'checked' : ''}>${optionLetter(index)}</label>
    `).join('');
  }

  function renderVHOptions() {
    const canAdd = vhOptions.length < VH_MAX_OPTIONS;
    const canDelete = vhOptions.length > VH_MIN_OPTIONS;
    $('vhOptions').innerHTML = vhOptions.map((value, index) => `
      <div class="vq-option">
        <div class="vq-option-head">
          <span class="required">选项 ${optionLetter(index)}</span>
          <div class="vq-option-actions">
            <button type="button" data-demo="拖动排序" aria-label="拖动排序"><svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg></button>
            <button type="button" data-vh-add="${index}" aria-label="在后面添加选项" ${canAdd ? '' : 'disabled'}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg></button>
            <button type="button" class="del" data-vh-del="${index}" aria-label="删除选项 ${optionLetter(index)}" ${canDelete ? '' : 'disabled'}><svg><use href="#i-trash"/></svg></button>
          </div>
        </div>
        <div class="vq-rich">
          <div class="vq-toolbar" aria-hidden="true">${VH_TOOLBAR}</div>
          <textarea data-vh-option="${index}" placeholder="请输入选项 ${optionLetter(index)} 的内容">${esc(value)}</textarea>
        </div>
      </div>
    `).join('');
    renderVHAnswer();
    renderVHPreview();
  }

  // 思路点拨依赖题目、选项和正确选项，没填完时返回要提示的那一句
  function vhHintBlocker() {
    if (!$('vhQuestionText').value.trim()) return '请先填写题目内容';
    if (vhOptions.some((value) => !value.trim())) return '请先填完选项内容';
    if ($('vhHasAnswer').checked && vhAnswer === null) return '请先选择正确选项';
    return '';
  }

  function setVHHintStatus(message, warn = false) {
    $('vhHintStatus').textContent = message;
    $('vhHintStatus').classList.toggle('warn', warn);
  }

  function clearVHHintWarning() {
    if ($('vhHintStatus').classList.contains('warn')) setVHHintStatus('');
  }

  function setVHHint(value) {
    $('vhHint').value = value;
    $('vhHintCount').textContent = `${countChars(value)}/80 字`;
    $('vhUndoHint').hidden = vhUndoStack.length === 0;
  }

  function resetVHCandidate() {
    clearTimeout(vhGenerateTimer);
    vhCandidate = null;
    vhUndoStack = [];
    $('vhUndoHint').hidden = true;
    $('vhGenerateHint').disabled = false;
    $('vhHintCandidate').hidden = true;
    $('vhCandidateText').textContent = '';
    setVHHintStatus('');
  }

  function generateVHCandidate() {
    const blocker = vhHintBlocker();
    if (blocker) {
      setVHHintStatus(blocker, true);
      return;
    }
    setVHHintStatus('正在生成…');
    $('vhGenerateHint').disabled = true;
    clearTimeout(vhGenerateTimer);
    vhGenerateTimer = setTimeout(() => {
      $('vhGenerateHint').disabled = false;
      if ($('vhMask').hidden) return;
      vhCandidate = { text: VH_CANDIDATE };
      $('vhCandidateText').textContent = vhCandidate.text;
      $('vhHintCandidate').hidden = false;
      $('vhHintError').textContent = '';
      $('vhHint').classList.remove('invalid');
      setVHHintStatus('');
    }, 900);
  }

  function adoptVHCandidate() {
    if (!vhCandidate) return;
    vhUndoStack.push($('vhHint').value);
    setVHHint(vhCandidate.text);
    vhCandidate = null;
    $('vhHintCandidate').hidden = true;
    $('vhHintError').textContent = '';
    $('vhHint').classList.remove('invalid');
    setVHHintStatus('');
    $('vhHint').focus();
  }

  function openHintView(uid) {
    const record = findRecord(uid);
    if (!record || !record.hint.trim()) return;
    $('hintViewText').textContent = record.hint.trim();
    setModal('hintViewMask', true);
    $('hintViewClose').focus();
  }

  function openVH() {
    $('toast').style.display = 'none';
    vhStep = 1;
    vhDraft = { wrongbook: false, hint: '' };
    $('vhWrongBook').checked = false;
    $('vhHint').value = '';
    $('vhHintCount').textContent = '0/80 字';
    $('vhHintError').textContent = '';
    resetVHCandidate();
    vhOptions = ['', ''];
    vhAnswer = null;
    $('vhQuestionText').value = '';
    $('vhHasAnswer').checked = true;
    renderVHOptions();
    $('vhHintBlock').hidden = false;
    $('vhHintRequiredDot').hidden = true;
    $('vhSummaryWrongbook').textContent = '未开启';
    renderVHStep();
    setModal('vhMask', true);
  }

  function renderVHStep() {
    document.querySelectorAll('.vh-step').forEach((step) => {
      const stepNumber = Number(step.dataset.step);
      step.classList.toggle('active', stepNumber === vhStep);
      step.classList.toggle('done', stepNumber < vhStep);
      if (stepNumber < vhStep) step.querySelector('span').textContent = '✓';
      else step.querySelector('span').textContent = String(stepNumber);
    });
    document.querySelectorAll('.vh-pane').forEach((pane) => {
      pane.hidden = Number(pane.dataset.pane) !== vhStep;
    });
    $('vhNext').textContent = vhStep === 3 ? '保存' : '下一步';
  }

  function nextVHStep() {
    if (vhStep === 1) {
      vhStep = 2;
      renderVHStep();
      return;
    }
    if (vhStep === 2) {
      if ($('vhWrongBook').checked && !$('vhHint').value.trim()) {
        $('vhHintError').textContent = '已开启错题本，请填写思路点拨。';
        $('vhHint').classList.add('invalid');
        $('vhHint').focus();
        return;
      }
      if (countChars($('vhHint').value) > 80) {
        $('vhHintError').textContent = '思路点拨不能超过 80 字。';
        return;
      }
      vhDraft.wrongbook = $('vhWrongBook').checked;
      vhDraft.hint = $('vhHint').value.trim();
      $('vhSummaryWrongbook').textContent = vhDraft.wrongbook
        ? '已开启，已配置思路点拨'
        : vhDraft.hint
          ? '未开启，已配置思路点拨'
          : '未开启';
      vhStep = 3;
      renderVHStep();
      return;
    }
    const question = questions[2];
    const enteredText = $('vhQuestionText').value.trim();
    const time = clockToSeconds($('vhTime').value) || currentTime;
    records.push({
      uid: `card-${Date.now()}`,
      number: records.reduce((max, record) => Math.max(max, record.number), 0) + 1,
      kind: '单选',
      aiPractice: false,
      time,
      qid: question.id,
      text: enteredText || question.text,
      typeName: '单项式判断',
      hint: vhDraft.hint,
      wrongbook: vhDraft.wrongbook,
      explanation: true,
      process: false,
      practice: false,
    });
    records.sort((left, right) => left.time - right.time);
    saveRecords();
    renderCards();
    setModal('vhMask', false);
    notify('虚拟人交互已保存，可在右侧交互列表查看。');
  }

  async function requestCloseVH() {
    const hasChanges = $('vhWrongBook').checked || $('vhHint').value.trim() || vhCandidate || vhStep > 1
      || $('vhQuestionText').value.trim() || vhOptions.some((value) => value.trim());
    if (hasChanges && !await askConfirm('放弃本次虚拟人交互？', '尚未保存的配置不会保留。', '放弃', '继续编辑')) return;
    resetVHCandidate();
    setModal('vhMask', false);
  }

  function formatPreviewTime(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const millis = Math.floor((safe % 1) * 1000);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }

  function parsePreviewTime(value) {
    const match = String(value).match(/^(\d+):([0-5]\d)(?:\.(\d{1,3}))?$/);
    if (!match) return 0;
    return Number(match[1]) * 60 + Number(match[2]) + Number(`0.${match[3] || '0'}`);
  }

  function stopPreviewPlayback() {
    clearInterval(previewTimer);
    previewTimer = null;
    previewPlaying = false;
  }

  function renderPreviewPlayback() {
    const range = $('previewTimeline');
    const time = $('previewTime');
    const play = $('previewPlay');
    if (!range || !time || !play) return;
    range.value = String(Math.min(840.073, previewTime));
    time.textContent = `${formatPreviewTime(previewTime)} / 14:00.073`;
    play.innerHTML = `<svg><use href="#i-${previewPlaying ? 'pause' : 'play'}"/></svg>`;
  }

  function togglePreviewPlayback() {
    previewPlaying = !previewPlaying;
    clearInterval(previewTimer);
    if (previewPlaying) {
      previewTimer = setInterval(() => {
        previewTime = Math.min(840.073, previewTime + 0.25);
        if (previewTime >= 840.073) stopPreviewPlayback();
        renderPreviewPlayback();
      }, 250);
    }
    renderPreviewPlayback();
  }

  function renderPreviewList() {
    const groups = [
      { title: '00:00', name: '单项式的概念与判断', cards: [{ n: 1, time: '02:26.070', rate: true, jump: true }] },
      { title: '04:09', name: '单项式的系数与次数', cards: [{ n: 2, time: '05:43.530', rate: true, jump: true }] },
      { title: '06:55', name: '系数与次数的应用及求参例题', cards: [
        { n: 3, time: '07:07.970', rate: true, jump: true },
        { n: 4, time: '09:04.840', rate: true, jump: true },
        { n: 5, time: '11:51.470', rate: true, jump: true },
      ] },
      { title: '13:03', name: '本课内容总结与收尾', cards: [{ n: 6, time: '13:50.660', rate: false, jump: false }] },
    ];
    return groups.map((group) => `
      <div class="preview-group">
        <button class="preview-group-title" data-preview-group="${group.cards[0].time}">
          <span>${group.title}&nbsp;&nbsp;${esc(group.name)}</span><svg><use href="#i-arrow"/></svg>
        </button>
        ${group.cards.map((card) => `
          <article class="preview-card" data-preview-seek="${card.time}">
            <div class="preview-card-head"><span class="card-index">${card.n}</span><span class="card-kind">⊙ 单选</span><span class="card-time">${card.time}</span></div>
            <div class="preview-card-details">
              <span>自动加错题本&nbsp; 否</span><span>统计正确率&nbsp; ${card.rate ? '是' : '否'}</span>
              <span>有等待态引导&nbsp; 否</span><span>配置跳转&nbsp; ${card.jump ? '是' : '否'}</span>
              <span>配置追问&nbsp; 否</span><span>个性化参数&nbsp; 否</span><span>思路点拨&nbsp; 否</span>
            </div>
          </article>
        `).join('')}
      </div>
    `).join('');
  }

  function openPreview() {
    previewTime = 0;
    stopPreviewPlayback();
    $('previewBody').innerHTML = `
      <div class="preview-layout">
        <div class="preview-player">
          <div class="preview-frame">
            <img src="lesson-poster-new.png" alt="单项式的认识视频预览">
          </div>
          <div class="preview-timeline"><input id="previewTimeline" type="range" min="0" max="840.073" step="0.033" value="0" aria-label="预览时间轴"></div>
          <div class="preview-controls">
            <button class="icon-button" id="previewPlay" aria-label="播放"><svg><use href="#i-play"/></svg></button>
            <span id="previewTime">00:00.000 / 14:00.073</span>
            <button class="icon-button" data-demo="预览后退十秒" aria-label="后退十秒"><svg><use href="#i-rewind"/></svg></button>
            <button class="icon-button" data-demo="预览前进十秒" aria-label="前进十秒"><svg><use href="#i-forward"/></svg></button>
            <div class="spacer"></div><button class="icon-button" data-demo="预览设置" aria-label="预览设置"><svg><use href="#i-settings"/></svg></button>
          </div>
        </div>
        <aside class="preview-interactions" aria-label="课程交互列表">${renderPreviewList()}</aside>
      </div>
    `;
    $('previewFooter').hidden = false;
    setModal('previewMask', true);
    $('previewPlay').onclick = togglePreviewPlayback;
    $('previewTimeline').oninput = (event) => { previewTime = Number(event.target.value); renderPreviewPlayback(); };
    $('previewBody').querySelectorAll('[data-preview-seek]').forEach((element) => {
      element.onclick = () => { previewTime = parsePreviewTime(element.dataset.previewSeek); renderPreviewPlayback(); };
    });
    renderPreviewPlayback();
  }

  function openFullQuestion() {
    if (!draft) return;
    $('previewFooter').hidden = true;
    const question = questionFor(draft.qid);
    $('previewBody').innerHTML = `
      <div class="question-preview" style="font-size:16px;line-height:1.9;padding:24px;background:#f7f8fa">
        ${esc(question?.raw || draft.text || '请选择题目')}
      </div>
    `;
    setModal('previewMask', true);
  }

  function checkNextStep() {
    const missing = records.find((record) => record.wrongbook && !record.hint.trim());
    if (missing) {
      openEditor(missing.uid);
      setTimeout(() => {
        $('hintSection').scrollIntoView({ block: 'center', behavior: 'smooth' });
        $('hintInput').focus();
      }, 120);
      notify(`第 ${missing.number} 条交互已开启错题本，请先补充思路点拨。`);
      return;
    }
    notify('交互配置检查通过，可进入课后练习。');
  }

  function deleteRecord(uid) {
    const record = findRecord(uid);
    if (!record) return;
    askConfirm('删除这条交互？', `第 ${record.number} 条交互及其思路点拨会从当前课程中移除。`, '删除', '取消').then((confirmed) => {
      if (!confirmed) return;
      records = records.filter((item) => item.uid !== uid);
      saveRecords();
      renderCards();
      notify('已删除当前交互。');
    });
  }

  function bindEvents() {
    $('play').onclick = togglePlayback;
    $('stagePlay').onclick = (event) => {
      event.stopPropagation();
      togglePlayback();
    };
    $('videoStage').onclick = togglePlayback;
    $('rewind').onclick = () => seek(currentTime - 10);
    $('forward').onclick = () => seek(currentTime + 10);
    $('timeline').oninput = (event) => seek(event.target.value);

    $('addQuestion').onclick = () => openPicker('new');
    $('addVH').onclick = openVH;
    $('moreButton').onclick = (event) => {
      event.stopPropagation();
      $('moreMenu').hidden = !$('moreMenu').hidden;
    };
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.more-button') && !event.target.closest('.more-menu')) {
        $('moreMenu').hidden = true;
      }
    });

    $('searchQuestions').onclick = renderQuestions;
    $('resetSearch').onclick = () => {
      $('searchText').value = '';
      $('searchId').value = '';
      $('searchType').value = '全部';
      selectedQuestionId = null;
      renderQuestions();
    };
    $('searchText').oninput = renderQuestions;
    $('searchId').oninput = renderQuestions;
    $('searchType').onchange = renderQuestions;

    $('questionRows').onclick = (event) => {
      const row = event.target.closest('tr[data-qid]');
      if (!row) return;
      selectedQuestionId = row.dataset.qid;
      renderQuestions();
    };
    $('addSelected').onclick = () => chooseQuestion(questionFor(selectedQuestionId));
    $('createRichText').onclick = () => {
      setModal('pickerMask', false);
      openEditor(null, questions[0]);
    };

    $('chooseQuestion').onclick = () => openPicker('editor');
    $('popupTime').oninput = updateFrameMeta;
    $('frameSelect').onchange = updateFrameMeta;
    $('hintInput').oninput = () => {
      draft.hint = $('hintInput').value;
      $('hintError').textContent = '';
      $('hintInput').classList.remove('invalid');
      if (candidate && candidate.qid !== draft.qid) candidate = null;
      updateHintState();
    };
    $('generateHint').onclick = generateCandidate;
    $('clearHint').onclick = () => {
      if (!draft) return;
      undoStack.push(draft.hint);
      draft.hint = '';
      $('hintInput').value = '';
      $('undoHint').hidden = false;
      updateHintState();
      $('hintStatus').textContent = '';
    };
    $('undoHint').onclick = () => {
      if (!undoStack.length) return;
      draft.hint = undoStack.pop() || '';
      $('hintInput').value = draft.hint;
      $('undoHint').hidden = undoStack.length === 0;
      updateHintState();
    };
    $('adoptHint').onclick = adoptCandidate;
    $('discardHint').onclick = () => {
      candidate = null;
      $('hintCandidate').hidden = true;
      $('hintStatus').textContent = '';
    };
    $('saveQuestion').onclick = saveEditor;
    $('practiceSwitch').onchange = (event) => {
      $('practiceExtra').hidden = !event.target.checked;
    };
    $('closeEditor').onclick = requestCloseEditor;
    $('interactionForm').onsubmit = (event) => {
      event.preventDefault();
      saveEditor();
    };

    $('vhWrongBook').onchange = (event) => {
      $('vhSummaryWrongbook').textContent = event.target.checked ? '已开启' : '未开启';
      $('vhHintRequiredDot').hidden = !event.target.checked;
      $('vhHintError').textContent = '';
      $('vhHint').classList.remove('invalid');
    };
    $('vhHint').oninput = () => {
      $('vhHintCount').textContent = `${countChars($('vhHint').value)}/80 字`;
      $('vhHintError').textContent = '';
      $('vhHint').classList.remove('invalid');
    };
    $('vhGenerateHint').onclick = generateVHCandidate;
    document.querySelectorAll('[data-toolbar]').forEach((bar) => { bar.innerHTML = VH_TOOLBAR; });
    $('vhQuestionText').oninput = clearVHHintWarning;
    $('vhQuestionType').onchange = renderVHPreview;
    $('vhHasAnswer').onchange = () => {
      renderVHAnswer();
      clearVHHintWarning();
    };
    document.querySelectorAll('[name=vhOptionContent], [name=vhOptionStyle]').forEach((input) => {
      input.onchange = renderVHPreview;
    });
    $('vhOptions').oninput = (event) => {
      const field = event.target.closest('[data-vh-option]');
      if (!field) return;
      vhOptions[Number(field.dataset.vhOption)] = field.value;
      renderVHPreview();
      clearVHHintWarning();
    };
    $('vhOptions').onclick = (event) => {
      const add = event.target.closest('[data-vh-add]');
      const del = event.target.closest('[data-vh-del]');
      if (add && vhOptions.length < VH_MAX_OPTIONS) {
        const index = Number(add.dataset.vhAdd);
        vhOptions.splice(index + 1, 0, '');
        if (vhAnswer !== null && vhAnswer > index) vhAnswer += 1;
        renderVHOptions();
      } else if (del && vhOptions.length > VH_MIN_OPTIONS) {
        const index = Number(del.dataset.vhDel);
        vhOptions.splice(index, 1);
        if (vhAnswer === index) vhAnswer = null;
        else if (vhAnswer !== null && vhAnswer > index) vhAnswer -= 1;
        renderVHOptions();
      }
    };
    $('vhAnswerChoices').onchange = (event) => {
      vhAnswer = Number(event.target.value);
      clearVHHintWarning();
    };
    $('vhClearHint').onclick = () => {
      vhUndoStack.push($('vhHint').value);
      setVHHint('');
      setVHHintStatus('');
    };
    $('vhUndoHint').onclick = () => {
      if (!vhUndoStack.length) return;
      setVHHint(vhUndoStack.pop() || '');
    };
    $('vhAdoptHint').onclick = adoptVHCandidate;
    $('vhDiscardHint').onclick = () => {
      vhCandidate = null;
      $('vhHintCandidate').hidden = true;
      setVHHintStatus('');
    };
    $('vhNext').onclick = nextVHStep;
    $('vhCancel').onclick = requestCloseVH;
    $('closeVH').onclick = requestCloseVH;

    $('coursePreview').onclick = openPreview;
    $('nextStep').onclick = checkNextStep;
    $('confirmNo').onclick = () => resolveConfirm(false);
    $('confirmYes').onclick = () => resolveConfirm(true);
    $('fullscreen').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => notify('请使用浏览器全屏功能。'));
    };

    $('summaryToggle').onclick = () => {
      $('cards').hidden = !$('cards').hidden;
    };

    document.addEventListener('click', (event) => {
      const close = event.target.closest('[data-close]');
      if (close) {
        if (close.dataset.close === 'previewMask') stopPreviewPlayback();
        setModal(close.dataset.close, false);
        return;
      }
      const edit = event.target.closest('[data-edit]');
      if (edit) {
        openEditor(edit.dataset.edit);
        return;
      }
      const viewHint = event.target.closest('[data-view-hint]');
      if (viewHint) {
        openHintView(viewHint.dataset.viewHint);
        return;
      }
      const hint = event.target.closest('[data-hint]');
      if (hint) {
        openEditor(hint.dataset.hint);
        setTimeout(() => {
          $('hintSection').scrollIntoView({ block: 'center', behavior: 'smooth' });
          $('hintInput').focus();
        }, 150);
        return;
      }
      const remove = event.target.closest('[data-delete]');
      if (remove) {
        deleteRecord(remove.dataset.delete);
        return;
      }
      const locate = event.target.closest('[data-locate]');
      if (locate) {
        const record = findRecord(locate.dataset.locate);
        if (record) seek(record.time);
        return;
      }
      const demo = event.target.closest('[data-demo]');
      if (demo) notify(`${demo.dataset.demo}未连接线上服务，本原型保留交互入口。`);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!$('confirmMask').hidden) {
        resolveConfirm(false);
        return;
      }
      if (!$('hintViewMask').hidden) {
        setModal('hintViewMask', false);
        return;
      }
      if (!$('previewMask').hidden) {
        stopPreviewPlayback();
        setModal('previewMask', false);
        return;
      }
      if (!$('vhMask').hidden) {
        requestCloseVH();
        return;
      }
      if (!$('pickerMask').hidden) {
        setModal('pickerMask', false);
        return;
      }
      if (!$('editorMask').hidden) requestCloseEditor();
    });
  }

  function init() {
    renderFrameOptions();
    renderCards();
    renderPlayback();
    bindEvents();
  }

  init();
})();
