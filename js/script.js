// --- 変数定義とDOM要素取得 ---
let allPrompts = [];
const likedPrompts = new Set(JSON.parse(localStorage.getItem('likedPrompts') || '[]'));
const subjects = {
    'elementary': ['校務', '国語', '算数', '理科', '社会', '生活', '音楽', '図画工作', '家庭', '体育', '道徳', '総合', '特別活動', '外国語'],
    'junior-high': ['校務', '国語', '数学', '理科', '社会', '英語', '音楽', '美術', '保健体育', '技術・家庭', '道徳', '総合', '特別活動'],
    'high': ['校務', '国語', '数学', '理科', '地理歴史', '公民', '英語', '保健体育', '芸術', '家庭', '情報', '探究', '特別活動']
};
const subjectIcons = {
    '校務': 'fa-solid fa-briefcase', '国語': 'fa-solid fa-book-open', '算数': 'fa-solid fa-calculator',
    '数学': 'fa-solid fa-square-root-variable', '理科': 'fa-solid fa-flask-vial', '社会': 'fa-solid fa-earth-asia',
    '地理歴史': 'fa-solid fa-landmark-flag', '公民': 'fa-solid fa-scale-balanced', '生活': 'fa-solid fa-seedling',
    '音楽': 'fa-solid fa-music', '図画工作': 'fa-solid fa-palette', '美術': 'fa-solid fa-image',
    '家庭': 'fa-solid fa-utensils', '技術・家庭': 'fa-solid fa-computer-mouse', '体育': 'fa-solid fa-person-running',
    '保健体育': 'fa-solid fa-heart-pulse', '道徳': 'fa-solid fa-hands-holding-child', '総合': 'fa-solid fa-puzzle-piece',
    '特別活動': 'fa-solid fa-users', '外国語': 'fa-solid fa-language', '英語': 'fa-solid fa-language',
    '情報': 'fa-solid fa-laptop-code', '探究': 'fa-solid fa-magnifying-glass-chart', '芸術': 'fa-solid fa-paint-brush'
};
const elementColors = { '人物': '#3b82f6', '内容': '#10b981', '形式や語調': '#f97316', '制約': '#ef4444', '例': '#84cc16' };

const subjectMenu = document.getElementById('subject-menu');
const promptDisplay = document.getElementById('prompt-display');
const schoolSelector = document.getElementById('school-selector');
const submitPromptModal = document.getElementById('submit-prompt-modal');
const submitPromptForm = document.getElementById('submit-prompt-form');

let currentSchool = 'elementary';
let currentSubject = 'all';

// --- 画面描画系の関数 ---
function renderSubjects() {
    const subjectsForSchool = subjects[currentSchool] || [];
    subjectMenu.innerHTML = '';
    const allButton = document.createElement('button');
    allButton.dataset.subject = 'all';
    allButton.className = `subject-btn w-full`;
    allButton.innerHTML = `<i class="fa-solid fa-layer-group w-5 text-center text-gray-400"></i><span>すべて</span>`;
    subjectMenu.appendChild(allButton);
    subjectsForSchool.forEach(subject => {
        const button = document.createElement('button');
        const iconClass = subjectIcons[subject] || 'fa-solid fa-question-circle';
        button.dataset.subject = subject;
        button.className = 'subject-btn w-full';
        button.innerHTML = `<i class="${iconClass} w-5 text-center text-gray-400"></i><span>${subject}</span>`;
        subjectMenu.appendChild(button);
    });
    if (!subjectsForSchool.includes(currentSubject)) currentSubject = 'all';
    updateActiveSubjectButton();
}

function renderPrompts() {
    promptDisplay.innerHTML = '';
    const filteredPrompts = allPrompts.filter(p => p.school === currentSchool && (currentSubject === 'all' || p.subject === currentSubject));

    // Sort by likes (descending)
    filteredPrompts.sort((a, b) => (b.likes || 0) - (a.likes || 0));

    if (filteredPrompts.length === 0) {
        promptDisplay.innerHTML = `<div class="bg-white rounded-lg border shadow-sm p-8 text-center text-gray-500"><i class="fas fa-folder-open text-5xl mb-4 text-gray-300"></i><p class="font-semibold text-lg">プロンプトが見つかりません</p><p class="text-sm mt-1">他の校種や教科を選択、または投稿してください。</p></div>`;
        return;
    }
    filteredPrompts.forEach(p => {
        const card = document.createElement('div');
        card.className = 'prompt-card bg-white rounded-lg shadow-sm overflow-hidden mb-6';
        const isLiked = likedPrompts.has(p.id);
        const legendHtml = p.elements && p.elements.length > 0 && p.elements[0] !== '' ? `<div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600 mt-4 pt-4 border-t border-gray-100"><strong class="font-semibold text-gray-500">要素:</strong>${p.elements.map(el => `<span class="flex items-center"><span class="legend-dot" style="background-color: ${elementColors[el] || '#ccc'};"></span>${el}</span>`).join('')}</div>` : '';
        card.innerHTML = `
            <div class="p-5 md:p-6">
                <div class="flex justify-between items-start mb-2 gap-2">
                    <span class="text-sm font-semibold text-sky-700 bg-sky-100 px-3 py-1 rounded-full flex-shrink-0">${p.subject}</span>
                    <div class="flex items-center gap-3">
                        <div class="flex items-center gap-1.5 text-gray-500">
                            <button class="like-btn ${isLiked ? 'liked' : ''}" data-prompt-id="${p.id}" title="いいね！"><i class="far fa-heart text-xl text-pink-500 transition-transform duration-200 hover:scale-125"></i><i class="fas fa-heart text-xl text-pink-500 transition-transform duration-200 hover:scale-125"></i></button>
                            <span class="like-count font-semibold text-sm" id="like-count-${p.id}">${p.likes || 0}</span>
                        </div>
                    </div>
                </div>
                <h3 class="text-xl font-bold text-gray-800">${p.title}</h3>
                <p class="text-gray-600 text-sm mt-2 mb-4">${p.description}</p>
                <div class="bg-slate-800 rounded-lg p-4 relative group">
                    <div class="prompt-text-container max-h-48 overflow-y-auto"><pre class="text-white font-mono text-sm whitespace-pre-wrap" id="prompt-text-${p.id}">${p.prompt}</pre></div>
                    <button class="copy-btn absolute top-3 right-3 bg-slate-600 hover:bg-slate-500 text-white rounded-full w-10 h-10 flex items-center justify-center transition-all duration-200 opacity-50 group-hover:opacity-100" data-prompt-id="${p.id}" title="コピー"><i class="fas fa-copy text-lg"></i><i class="fas fa-check text-lg"></i></button>
                </div>
                ${legendHtml}
            </div>`;
        promptDisplay.appendChild(card);
    });
}

function updateActiveSubjectButton() { document.querySelectorAll('#subject-menu .subject-btn').forEach(btn => btn.classList.remove('active')); const activeBtn = document.querySelector(`#subject-menu .subject-btn[data-subject="${currentSubject}"]`); if (activeBtn) activeBtn.classList.add('active'); }
function updateActiveSchoolButton() { document.querySelectorAll('#school-selector .school-tab').forEach(btn => btn.classList.remove('active', 'bg-white', 'text-blue-600', 'font-semibold')); const activeBtn = document.querySelector(`#school-selector .school-tab[data-school="${currentSchool}"]`); if (activeBtn) activeBtn.classList.add('active', 'bg-white', 'text-blue-600', 'font-semibold'); }

// --- イベント処理系の関数 ---
function handleCardClick(e) {
    const copyBtn = e.target.closest('.copy-btn');
    if (copyBtn) {
        const promptId = copyBtn.dataset.promptId;
        const text = document.getElementById(`prompt-text-${promptId}`)?.innerText;
        if (text) {
            navigator.clipboard.writeText(text).then(() => {
                copyBtn.classList.add('copied');
                setTimeout(() => copyBtn.classList.remove('copied'), 1500);
            });
        }
    }
    const likeBtn = e.target.closest('.like-btn');
    if (likeBtn) {
        handleLikeClick(likeBtn);
    }
}

function handleLikeClick(button) {
    const promptId = button.dataset.promptId;
    const countSpan = document.getElementById(`like-count-${promptId}`);
    let currentLikes = parseInt(countSpan.textContent, 10);

    // Update local state
    if (likedPrompts.has(promptId)) {
        // Unlike
        countSpan.textContent = currentLikes > 0 ? currentLikes - 1 : 0;
        button.classList.remove('liked');
        likedPrompts.delete(promptId);
        // Update data model (in memory)
        const p = allPrompts.find(p => p.id === promptId);
        if (p) p.likes = Math.max(0, (p.likes || 0) - 1);
    } else {
        // Like
        countSpan.textContent = currentLikes + 1;
        button.classList.add('liked');
        likedPrompts.add(promptId);
        // Update data model (in memory)
        const p = allPrompts.find(p => p.id === promptId);
        if (p) p.likes = (p.likes || 0) + 1;
    }

    // Save to LocalStorage
    localStorage.setItem('likedPrompts', JSON.stringify(Array.from(likedPrompts)));
}

function handlePromptSubmit(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('submit-prompt-btn');
    const originalBtnHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<div class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>`;

    const promptData = {
        id: "user-" + new Date().getTime(),
        school: document.getElementById('submit-school').value,
        subject: document.getElementById('submit-subject').value,
        title: document.getElementById('submit-title').value,
        description: document.getElementById('submit-description').value,
        prompt: document.getElementById('submit-prompt').value,
        elements: [],
        likes: 0
    };

    // Simulate network delay
    setTimeout(() => {
        allPrompts.push(promptData);
        showToast('プロンプトが投稿されました！(ローカルのみ)');
        closeSubmitModal();
        submitPromptForm.reset();
        renderPrompts();

        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
    }, 800);
}

function openSubmitModal() { submitPromptModal.classList.remove('opacity-0', 'pointer-events-none'); submitPromptModal.querySelector('.modal-content').classList.remove('scale-95'); }
function closeSubmitModal() { submitPromptModal.classList.add('opacity-0', 'pointer-events-none'); submitPromptModal.querySelector('.modal-content').classList.add('scale-95'); }
function showToast(message, isError = false) { const toast = document.createElement('div'); toast.className = 'toast'; if (isError) toast.style.backgroundColor = '#ef4444'; toast.textContent = message; document.getElementById('toast-container').appendChild(toast); setTimeout(() => toast.classList.add('show'), 10); setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000); }

// --- 初期化処理 ---
function init() {
    // Load data from global variable (defined in data.js)
    if (typeof INITIAL_PROMPTS !== 'undefined') {
        allPrompts = INITIAL_PROMPTS;
    } else {
        console.error("INITIAL_PROMPTS not found.");
        allPrompts = [];
    }

    schoolSelector.addEventListener('click', e => { const target = e.target.closest('.school-tab'); if (!target) return; currentSchool = target.dataset.school; currentSubject = 'all'; updateActiveSchoolButton(); renderSubjects(); renderPrompts(); });
    subjectMenu.addEventListener('click', e => { const target = e.target.closest('.subject-btn'); if (!target) return; currentSubject = target.dataset.subject; updateActiveSubjectButton(); renderPrompts(); });
    promptDisplay.addEventListener('click', handleCardClick);
    document.getElementById('show-submit-modal-btn').addEventListener('click', openSubmitModal);
    document.getElementById('close-submit-modal-btn').addEventListener('click', closeSubmitModal);
    submitPromptModal.addEventListener('click', (e) => { if (e.target === submitPromptModal) closeSubmitModal(); });
    submitPromptForm.addEventListener('submit', handlePromptSubmit);

    renderSubjects();
    updateActiveSchoolButton();
    renderPrompts();
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
