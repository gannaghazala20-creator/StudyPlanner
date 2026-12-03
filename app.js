// ===== Fresh Empty State (Wipes Old Browser Storage Automatically) =====
const STORAGE_KEY = 'studyPlannerState_v3';
localStorage.removeItem('studyPlannerState');

const EMPTY_DATA = {
  tasks: [],
  projects: [],
  pomodoroCount: 0
};

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || JSON.parse(JSON.stringify(EMPTY_DATA));

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderAll();
}

// ===== Navigation =====
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// ===== Reset All Student Data =====
document.getElementById('resetDemoBtn').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('studyPlannerState');
  state = JSON.parse(JSON.stringify(EMPTY_DATA));
  renderAll();
});

// ===== Sound Alert ("تن تن") using Web Audio API =====
function playTinTinSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration + 0.02);
    };

    playTone(880, 0, 0.16);
    playTone(1174.66, 0.22, 0.24);
  } catch (err) {
    console.warn('تعذر تشغيل صوت التنبيه:', err);
  }
}

// ===== 1. Dashboard =====
function renderDashboard() {
  const total = state.tasks.length;
  const done = state.tasks.filter(t => t.status === 'مكتملة').length;
  const rate = total ? Math.round((done / total) * 100) : 0;

  document.getElementById('dashTotalTasks').textContent = total;
  document.getElementById('dashCompletionRate').textContent = `${rate}%`;
  document.getElementById('dashProgressFill').style.width = `${rate}%`;
  document.getElementById('dashTotalProjects').textContent = state.projects.length;
  document.getElementById('dashPomodoroCount').textContent = state.pomodoroCount;

  const today = new Date().toISOString().split('T')[0];
  const upcoming = state.tasks.filter(t => t.status !== 'مكتملة');
  const upcomingList = document.getElementById('dashUpcomingList');
  upcomingList.innerHTML = upcoming.length
    ? upcoming.map(t => {
        const isLate = t.deadline < today;
        return `<li>
          <div><strong>${t.title}</strong><br><small class="muted">${t.subject} • ${t.deadline}</small></div>
          <span class="badge ${isLate ? 'badge-urgent' : 'badge-in-progress'}">${isLate ? 'متأخرة' : t.status}</span>
        </li>`;
      }).join('')
    : '<li class="muted">لا توجد مهام مسجلة حالياً.</li>';

  const projList = document.getElementById('dashProjectsList');
  projList.innerHTML = state.projects.length
    ? state.projects.map(p => {
        const pDone = p.tasks.filter(t => t.done).length;
        const pTotal = p.tasks.length;
        const pRate = pTotal ? Math.round((pDone / pTotal) * 100) : 0;
        return `<li>
          <div><strong>${p.name}</strong><br><small class="muted">الأعضاء: ${p.members.join('، ')}</small></div>
          <span class="badge badge-done">${pRate}% مكتمل</span>
        </li>`;
      }).join('')
    : '<li class="muted">لا توجد مشاريع جماعية مسجلة حالياً.</li>';
}

// ===== 2. Tasks & Assignments =====
let currentFilter = 'all';

document.getElementById('taskForm').addEventListener('submit', e => {
  e.preventDefault();
  const newTask = {
    id: Date.now(),
    subject: document.getElementById('taskSubject').value.trim(),
    title: document.getElementById('taskTitle').value.trim(),
    deadline: document.getElementById('taskDeadline').value,
    status: document.getElementById('taskStatus').value
  };
  state.tasks.push(newTask);
  e.target.reset();
  saveState();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

function updateTaskStatus(id, status) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.status = status;
    saveState();
  }
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
}

function renderTasks() {
  const today = new Date().toISOString().split('T')[0];
  let filtered = state.tasks;
  if (currentFilter === 'urgent') {
    filtered = state.tasks.filter(t => t.status !== 'مكتملة' && t.deadline <= today);
  } else if (currentFilter !== 'all') {
    filtered = state.tasks.filter(t => t.status === currentFilter);
  }

  const container = document.getElementById('tasksContainer');
  container.innerHTML = filtered.length
    ? filtered.map(t => `
      <div class="task-item">
        <div>
          <h4>${t.title}</h4>
          <small class="muted">المادة: ${t.subject} | موعد التسليم: ${t.deadline}</small>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <select onchange="updateTaskStatus(${t.id}, this.value)">
            <option value="لم تبدأ" ${t.status === 'لم تبدأ' ? 'selected' : ''}>لم تبدأ</option>
            <option value="قيد التنفيذ" ${t.status === 'قيد التنفيذ' ? 'selected' : ''}>قيد التنفيذ</option>
            <option value="مكتملة" ${t.status === 'مكتملة' ? 'selected' : ''}>مكتملة</option>
          </select>
          <button class="btn-danger-sm" onclick="deleteTask(${t.id})">حذف</button>
        </div>
      </div>
    `).join('')
    : '<p class="muted">لا توجد مهام مضافة بعد.</p>';
}

// ===== 3. Group Projects =====
document.getElementById('projectForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('projectName').value.trim();
  const members = document.getElementById('projectMembers').value
    .split('،').join(',').split(',').map(m => m.trim()).filter(Boolean);
  if (!name || !members.length) return;
  state.projects.push({
    id: Date.now(),
    name,
    members,
    tasks: []
  });
  e.target.reset();
  saveState();
});

function addProjectTask(projectId, e) {
  e.preventDefault();
  const title = e.target.querySelector('.pt-title').value.trim();
  const owner = e.target.querySelector('.pt-owner').value;
  const project = state.projects.find(p => p.id === projectId);
  if (project && title) {
    project.tasks.push({ id: Date.now(), title, owner, done: false });
    saveState();
  }
}

function toggleProjectTask(projectId, taskId) {
  const project = state.projects.find(p => p.id === projectId);
  const task = project?.tasks.find(t => t.id === taskId);
  if (task) {
    task.done = !task.done;
    saveState();
  }
}

function renderProjects() {
  const container = document.getElementById('projectsContainer');
  container.innerHTML = state.projects.length
    ? state.projects.map(p => {
        const memberStats = p.members.map(m => {
          const mTasks = p.tasks.filter(t => t.owner === m);
          const mDone = mTasks.filter(t => t.done).length;
          const pct = mTasks.length ? Math.round((mDone / mTasks.length) * 100) : 0;
          return `<span class="badge badge-in-progress">${m}: ${pct}% (${mDone}/${mTasks.length})</span>`;
        }).join(' ');

        return `
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
              <h3>${p.name}</h3>
              <div>${memberStats}</div>
            </div>

            <form onsubmit="addProjectTask(${p.id}, event)" class="grid-form" style="margin-bottom:14px;">
              <input type="text" class="pt-title" placeholder="مهمة جديدة في المشروع" required />
              <select class="pt-owner">
                ${p.members.map(m => `<option value="${m}">${m}</option>`).join('')}
              </select>
              <button type="submit" class="btn-primary">إضافة مهمة للعضو</button>
            </form>

            <ul class="simple-list">
              ${p.tasks.map(t => `
                <li>
                  <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                    <input type="checkbox" style="width:auto;" ${t.done ? 'checked' : ''} onchange="toggleProjectTask(${p.id}, ${t.id})" />
                    <span style="${t.done ? 'text-decoration:line-through; opacity:0.6;' : ''}">${t.title} — <strong>${t.owner}</strong></span>
                  </label>
                  <span class="badge ${t.done ? 'badge-done' : 'badge-not-started'}">${t.done ? 'تم التسليم' : 'قيد العمل'}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        `;
      }).join('')
    : '<p class="muted">لا توجد مشاريع جماعية مضافة بعد.</p>';
}

// ===== 4. Doctor Discussion Prep =====
document.getElementById('generateQuestionsBtn').addEventListener('click', () => {
  const proj = document.getElementById('discProjectName').value.trim() || 'المشروع';
  const role = document.getElementById('discUserRole').value.trim() || 'الجزء المسؤول عنه الطالب';

  const questions = [
    `ما الهدف الرئيسي من (${role}) داخل مشروع (${proj})؟`,
    `ما أبرز التحديات التي واجهتك أثناء تنفيذ (${role}) وكيف تغلبت عليها؟`,
    `لماذا اخترت هذه الطريقة أو الأداة تحديداً في (${role}) دون غيرها؟`
  ];

  document.getElementById('questionsList').innerHTML = questions.map((q, idx) => `
    <div class="question-box">
      <p>${idx + 1}. ${q}</p>
      <textarea rows="2" placeholder="اكتب إجابتك هنا للمراجعة..."></textarea>
    </div>
  `).join('');

  document.getElementById('quizContainer').innerHTML = `
    <div class="question-box">
      <p>سؤال تدريبي سريع: عند سؤال الدكتور عن سبب اختيارك لـ (${role})، ما أفضل أسلوب للإجابة؟</p>
      <label style="display:block; margin:6px 0;"><input type="radio" name="quiz1" value="1" style="width:auto;"> ربط الاختيار بأهداف المشروع والنتائج العملية</label>
      <label style="display:block; margin:6px 0;"><input type="radio" name="quiz1" value="0" style="width:auto;"> الاكتفاء بقول إنه كان أسهل خيار</label>
    </div>
    <button class="btn-primary" onclick="evaluateReadiness()">تقييم الاستعداد</button>
  `;
});

function evaluateReadiness() {
  const answers = [...document.querySelectorAll('#questionsList textarea')].map(t => t.value.trim());
  const answeredCount = answers.filter(a => a.length > 10).length;
  const quizCorrect = document.querySelector('input[name="quiz1"]:checked')?.value === '1';

  const score = Math.round(((answeredCount / 3) * 70) + (quizCorrect ? 30 : 0));
  const resultBox = document.getElementById('readinessResult');
  resultBox.classList.remove('hidden');
  resultBox.innerHTML = `
    <h4>نسبة استعدادك للمناقشة: ${score}%</h4>
    <p>${score >= 80 ? 'ممتاز! أنت جاهز للمناقشة بثقة.' : 'تحتاج لمراجعة إجاباتك المكتوبة والتأكد من ربط دورك بأهداف المشروع.'}</p>
  `;
}

// ===== 5. Pomodoro Timer =====
let timerSeconds = 25 * 60;
let timerInterval = null;
let currentMode = 'work';

const modeDurations = { work: 25 * 60, short: 5 * 60, long: 15 * 60 };
const modeLabels = { work: 'وقت التركيز', short: 'استراحة قصيرة', long: 'استراحة طويلة' };

function updateTimerDisplay() {
  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${mins}:${secs}`;
  document.getElementById('completedSessions').textContent = state.pomodoroCount;
}

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    document.getElementById('startPauseBtn').textContent = 'بدء';
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    timerSeconds = modeDurations[currentMode];
    document.getElementById('timerStatusText').textContent = modeLabels[currentMode];
    updateTimerDisplay();
  });
});

document.getElementById('startPauseBtn').addEventListener('click', () => {
  const btn = document.getElementById('startPauseBtn');
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.textContent = 'استكمال';
  } else {
    btn.textContent = 'إيقاف مؤقت';
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        btn.textContent = 'بدء';
        if (currentMode === 'work') {
          state.pomodoroCount++;
          saveState();
        }
        playTinTinSound();
        alert('انتهت الجلسة!');
      }
    }, 1000);
  }
});

document.getElementById('resetTimerBtn').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById('startPauseBtn').textContent = 'بدء';
  timerSeconds = modeDurations[currentMode];
  updateTimerDisplay();
});

function renderAll() {
  renderDashboard();
  renderTasks();
  renderProjects();
  updateTimerDisplay();
}

renderAll();
