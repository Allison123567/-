let questions = [];
let currentQuestion = null;
let currentIndex = 0;
let selectedOptions = [];
let answered = false;
let wrongQuestions = [];
let history = [];
let practiceMode = 'all';
let wrongIndices = [];
let explanations = {};

function init() {
    loadQuestions();
    loadData();
    updateWrongCount();
    showProgressInfo();
}

function showProgressInfo() {
    const savedProgress = localStorage.getItem('practiceProgress');
    const infoDiv = document.getElementById('progress-info');
    const lastProgress = document.getElementById('last-progress');

    if (savedProgress && questions.length > 0) {
        const progress = JSON.parse(savedProgress);
        if (progress.questionCount === questions.length && progress.lastIndex < questions.length) {
            lastProgress.textContent = '第 ' + (progress.lastIndex + 1) + ' 题 / 共 ' + questions.length + ' 题 (' + progress.time + ')';
            infoDiv.style.display = 'flex';
            return;
        }
    }
    infoDiv.style.display = 'none';
}

function resetProgress() {
    localStorage.removeItem('practiceProgress');
    showProgressInfo();
    alert('进度已重置，将从第1题开始');
}

function loadQuestions() {
    try {
        const data = document.getElementById('questions-data');
        if (data) {
            questions = JSON.parse(data.textContent);
        }
    } catch (e) {
        questions = [];
    }
    document.getElementById('question-count').textContent = '共 ' + questions.length + ' 题';
}

function loadData() {
    const savedWrong = localStorage.getItem('wrongQuestions');
    const savedHistory = localStorage.getItem('practiceHistory');
    const customQuestions = localStorage.getItem('customQuestions');
    const savedExplanations = localStorage.getItem('explanations');

    if (savedWrong) wrongQuestions = JSON.parse(savedWrong);
    if (savedHistory) history = JSON.parse(savedHistory);
    if (savedExplanations) explanations = JSON.parse(savedExplanations);
    if (customQuestions) {
        const custom = JSON.parse(customQuestions);
        questions = [...questions, ...custom];
        document.getElementById('question-count').textContent = '共 ' + questions.length + ' 题';
    }
}

function saveData() {
    localStorage.setItem('wrongQuestions', JSON.stringify(wrongQuestions));
    localStorage.setItem('practiceHistory', JSON.stringify(history));
    localStorage.setItem('explanations', JSON.stringify(explanations));
}

function getExplanation(qId) {
    if (explanations[qId]) return explanations[qId];
    const q = questions.find(q => q.id === qId);
    return q ? q.explanation : '';
}

function saveExplanation(qId, text) {
    explanations[qId] = text;
    saveData();
}

function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');

    if (page === 'home') {
        updateWrongCount();
    } else if (page === 'practice') {
        startPractice();
    } else if (page === 'wrong') {
        showWrongList();
    } else if (page === 'stats') {
        showStats();
    }
}

function updateWrongCount() {
    const badge = document.getElementById('wrong-count');
    if (wrongQuestions.length > 0) {
        badge.textContent = wrongQuestions.length;
        badge.classList.add('show');
    } else {
        badge.classList.remove('show');
    }
}

function startPractice() {
    practiceMode = 'all';
    // Load saved progress
    const savedProgress = localStorage.getItem('practiceProgress');
    if (savedProgress) {
        const progress = JSON.parse(savedProgress);
        if (progress.questionCount === questions.length && progress.lastIndex < questions.length) {
            currentIndex = progress.lastIndex;
        } else {
            currentIndex = 0;
        }
    } else {
        currentIndex = 0;
    }

    if (questions.length === 0) {
        alert('题库为空，请先导入题目');
        showPage('home');
        return;
    }
    showQuestion();
}

function saveProgress() {
    localStorage.setItem('practiceProgress', JSON.stringify({
        lastIndex: currentIndex,
        questionCount: questions.length,
        time: new Date().toLocaleString()
    }));
}

function practiceWrong() {
    if (wrongQuestions.length === 0) {
        alert('没有错题');
        return;
    }
    practiceMode = 'wrong';
    wrongIndices = [...Array(wrongQuestions.length).keys()];
    currentIndex = 0;
    showPage('practice');
    showQuestion();
}

function isMultiChoice() {
    return currentQuestion && currentQuestion.answer.length > 1;
}

function showQuestion() {
    let q;
    if (practiceMode === 'all') {
        if (currentIndex >= questions.length) {
            alert('练习完成！');
            showPage('home');
            return;
        }
        q = questions[currentIndex];
    } else {
        if (currentIndex >= wrongIndices.length) {
            alert('错题重做完成！');
            showPage('home');
            return;
        }
        q = wrongQuestions[wrongIndices[currentIndex]];
    }

    currentQuestion = q;
    selectedOptions = [];
    answered = false;

    const typeLabel = isMultiChoice() ? '（多选）' : '（单选）';
    document.getElementById('question-number').textContent =
        (practiceMode === 'all' ? '第 ' + (currentIndex + 1) + ' 题' : '错题 ' + (currentIndex + 1) + '/' + wrongIndices.length) + typeLabel;

    document.getElementById('question-text').textContent = q.question;

    const optionsHtml = q.options.map((opt, i) => {
        const label = opt.charAt(0);
        const text = opt.substring(2);
        return '<div class="option" data-index="' + i + '" onclick="selectOption(' + i + ')">' +
            '<div class="option-label">' + label + '</div>' +
            '<div class="option-text">' + text + '</div>' +
            '</div>';
    }).join('');
    document.getElementById('options').innerHTML = optionsHtml;

    // Hide explanation section
    const expSection = document.getElementById('explanation-section');
    expSection.style.display = 'none';

    document.getElementById('btn-submit').style.display = 'block';
    document.getElementById('btn-next').style.display = 'none';

    const progress = practiceMode === 'all'
        ? ((currentIndex) / questions.length * 100)
        : ((currentIndex) / wrongIndices.length * 100);
    document.getElementById('progress-fill').style.width = progress + '%';
    document.getElementById('progress-text').textContent =
        practiceMode === 'all'
            ? (currentIndex + 1) + '/' + questions.length
            : (currentIndex + 1) + '/' + wrongIndices.length;
}

function selectOption(index) {
    if (answered) return;

    if (isMultiChoice()) {
        const idx = selectedOptions.indexOf(index);
        if (idx > -1) {
            selectedOptions.splice(idx, 1);
        } else {
            selectedOptions.push(index);
        }
    } else {
        selectedOptions = [index];
    }

    document.querySelectorAll('.option').forEach((opt, i) => {
        opt.classList.toggle('selected', selectedOptions.includes(i));
    });
}

function submitAnswer() {
    if (selectedOptions.length === 0) {
        alert('请选择一个选项');
        return;
    }

    answered = true;

    const selectedLetters = selectedOptions.map(i => currentQuestion.options[i].charAt(0)).sort().join('');
    const correctLetters = currentQuestion.answer.split('').sort().join('');
    const isCorrect = selectedLetters === correctLetters;

    const correctIndices = currentQuestion.options
        .map((opt, i) => currentQuestion.answer.includes(opt.charAt(0)) ? i : -1)
        .filter(i => i > -1);

    document.querySelectorAll('.option').forEach((opt, i) => {
        opt.classList.add('disabled');
        if (correctIndices.includes(i)) opt.classList.add('correct');
        if (selectedOptions.includes(i) && !correctIndices.includes(i)) opt.classList.add('wrong');
    });

    // Show explanation section
    const expSection = document.getElementById('explanation-section');
    expSection.style.display = 'block';

    // Show correct answer
    document.getElementById('correct-answer').textContent = '正确答案：' + currentQuestion.answer;

    // Load existing explanation
    const existingExp = getExplanation(currentQuestion.id);
    document.getElementById('explanation-input').value = existingExp;

    document.getElementById('btn-submit').style.display = 'none';
    document.getElementById('btn-next').style.display = 'block';

    // Record in history
    history.push({
        question: currentQuestion.question,
        answer: selectedLetters,
        correct: currentQuestion.answer,
        isCorrect: isCorrect,
        time: new Date().toLocaleString()
    });

    if (!isCorrect) {
        const exists = wrongQuestions.find(w => w.id === currentQuestion.id);
        if (!exists) {
            wrongQuestions.push({...currentQuestion});
        }
    } else {
        wrongQuestions = wrongQuestions.filter(w => w.id !== currentQuestion.id);
    }

    saveData();
}

function saveCurrentExplanation() {
    const text = document.getElementById('explanation-input').value.trim();
    saveExplanation(currentQuestion.id, text);
    alert('解析已保存');
}

function nextQuestion() {
    currentIndex++;
    saveProgress();
    showQuestion();
}

function showWrongList() {
    const list = document.getElementById('wrong-list');
    const empty = document.getElementById('empty-wrong');

    if (wrongQuestions.length === 0) {
        list.innerHTML = '';
        empty.style.display = 'block';
        return;
    }

    empty.style.display = 'none';
    list.innerHTML = wrongQuestions.map((q, i) =>
        '<div class="wrong-item" onclick="reviewWrong(' + i + ')">' +
        '<div class="question-preview">' + q.question.substring(0, 60) + '...</div>' +
        '<div class="meta">正确答案：' + q.answer + ' | ' + (q.category || '') + '</div>' +
        '</div>'
    ).join('');
}

function reviewWrong(index) {
    wrongIndices = [index];
    currentIndex = 0;
    practiceMode = 'wrong';
    showPage('practice');
    showQuestion();
}

function showStats() {
    const total = history.length;
    const correct = history.filter(h => h.isCorrect).length;
    const accuracy = total > 0 ? Math.round(correct / total * 100) : 0;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-correct').textContent = correct;
    document.getElementById('stat-accuracy').textContent = accuracy + '%';
    document.getElementById('stat-wrong').textContent = wrongQuestions.length;

    const historyList = document.getElementById('history-list');
    if (history.length === 0) {
        historyList.innerHTML = '<div class="empty-state"><p>暂无练习记录</p></div>';
        return;
    }

    const recent = history.slice(-20).reverse();
    historyList.innerHTML = recent.map(h =>
        '<div class="history-item">' +
        '<div class="question-preview">' + h.question.substring(0, 50) + '...</div>' +
        '<div class="meta">' + h.time + ' | 你的答案：' + h.answer + ' | ' +
        (h.isCorrect ? '✓ 正确' : '✗ 错误 (正确答案：' + h.correct + ')') + '</div>' +
        '</div>'
    ).join('');
}

function clearHistory() {
    if (confirm('确定要清除所有练习记录吗？')) {
        history = [];
        wrongQuestions = [];
        saveData();
        showStats();
        updateWrongCount();
    }
}

function importFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (!Array.isArray(data)) throw new Error('格式错误：需要JSON数组');

            let count = 0;
            const custom = JSON.parse(localStorage.getItem('customQuestions') || '[]');
            data.forEach(q => {
                if (q.question && q.options && q.answer) {
                    q.id = 'custom_' + Date.now() + '_' + count;
                    // Save explanation if provided
                    if (q.explanation) {
                        explanations[q.id] = q.explanation;
                    }
                    custom.push(q);
                    count++;
                }
            });
            localStorage.setItem('customQuestions', JSON.stringify(custom));
            saveData();

            questions = [...questions, ...data.filter(q => q.question && q.options && q.answer)];
            document.getElementById('question-count').textContent = '共 ' + questions.length + ' 题';

            const result = document.getElementById('import-result');
            result.className = 'import-result success';
            result.textContent = '成功导入 ' + count + ' 道题目';
        } catch (err) {
            const result = document.getElementById('import-result');
            result.className = 'import-result error';
            result.textContent = '导入失败：' + err.message;
        }
    };
    reader.readAsText(file);
}

function importManual() {
    const input = document.getElementById('manual-input').value.trim();
    if (!input) {
        alert('请输入题目数据');
        return;
    }

    try {
        const data = JSON.parse(input);
        if (!Array.isArray(data)) throw new Error('格式错误：需要JSON数组');

        let count = 0;
        const custom = JSON.parse(localStorage.getItem('customQuestions') || '[]');
        data.forEach(q => {
            if (q.question && q.options && q.answer) {
                q.id = 'custom_' + Date.now() + '_' + count;
                if (q.explanation) {
                    explanations[q.id] = q.explanation;
                }
                custom.push(q);
                count++;
            }
        });
        localStorage.setItem('customQuestions', JSON.stringify(custom));
        saveData();

        questions = [...questions, ...data.filter(q => q.question && q.options && q.answer)];
        document.getElementById('question-count').textContent = '共 ' + questions.length + ' 题';

        const result = document.getElementById('import-result');
        result.className = 'import-result success';
        result.textContent = '成功导入 ' + count + ' 道题目';
        document.getElementById('manual-input').value = '';
    } catch (err) {
        const result = document.getElementById('import-result');
        result.className = 'import-result error';
        result.textContent = '导入失败：' + err.message;
    }
}

function changeBank() {
    document.getElementById('question-count').textContent = '共 ' + questions.length + ' 题';
}

init();
