// ===== Result Page Logic =====
(function () {
    // Auth guard
    if (sessionStorage.getItem('dropguard_auth') !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        sessionStorage.removeItem('dropguard_auth');
        sessionStorage.removeItem('dropguard_user');
        window.location.href = 'index.html';
    });

    // Get result data
    const resultStr = sessionStorage.getItem('dropguard_result');
    if (!resultStr) {
        window.location.href = 'dashboard.html';
        return;
    }

    const result = JSON.parse(resultStr);

    // Determine risk color
    let riskColor, riskClass;
    if (result.risk_category === 'Low') {
        riskColor = '#22c55e';
        riskClass = 'low';
    } else if (result.risk_category === 'Medium') {
        riskColor = '#eab308';
        riskClass = 'medium';
    } else {
        riskColor = '#ef4444';
        riskClass = 'high';
    }

    // Animate the risk circle
    const riskCircle = document.getElementById('riskCircle');
    const scoreValue = document.getElementById('scoreValue');
    const riskBadge = document.getElementById('riskBadge');
    const studentNameDisplay = document.getElementById('studentNameDisplay');

    // Set student name
    studentNameDisplay.textContent = `📋 ${result.name}`;

    // Set risk circle color
    riskCircle.style.setProperty('--risk-color', riskColor);
    scoreValue.style.color = riskColor;

    // Animate score counting
    let currentScore = 0;
    const targetScore = result.risk_score;
    const duration = 1500;
    const startTime = performance.now();

    function animateScore(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        currentScore = Math.round(eased * targetScore);

        scoreValue.textContent = currentScore;
        riskCircle.style.setProperty('--risk-pct', currentScore);

        if (progress < 1) {
            requestAnimationFrame(animateScore);
        }
    }
    requestAnimationFrame(animateScore);

    // Set risk badge
    const riskIcons = { Low: '✅', Medium: '⚠️', High: '🚨' };
    riskBadge.className = `risk-badge ${riskClass}`;
    riskBadge.innerHTML = `${riskIcons[result.risk_category]} ${result.risk_category} Risk`;

    // Render key factors
    const factorsList = document.getElementById('factorsList');
    if (result.key_factors && result.key_factors.length > 0) {
        factorsList.innerHTML = result.key_factors.map(f =>
            `<span class="factor-tag">⚡ ${escapeHtml(f)}</span>`
        ).join('');
    } else {
        factorsList.innerHTML = '<p style="color:var(--text-muted); font-size:0.88rem">No specific risk factors identified.</p>';
    }

    // Render intervention plan
    const interventionList = document.getElementById('interventionList');
    if (result.intervention_plan && result.intervention_plan.length > 0) {
        interventionList.innerHTML = result.intervention_plan.map((item, i) =>
            `<li>
        <span class="step-num">${i + 1}</span>
        <span>${escapeHtml(item)}</span>
      </li>`
        ).join('');
    } else {
        interventionList.innerHTML = '<li>No specific interventions recommended at this time.</li>';
    }

    // Render student data summary
    const dataSummary = document.getElementById('dataSummary');
    const summaryFields = [
        { label: 'Attendance', value: `${result.attendance}%`, icon: '📅' },
        { label: 'GPA', value: `${result.gpa} / 10`, icon: '📊' },
        { label: 'Backlogs', value: result.backlogs, icon: '📝' },
        { label: 'Family Income', value: result.familyIncome, icon: '💰' },
        { label: 'Scholarship', value: result.scholarshipStatus, icon: '🎓' },
        { label: 'Parent Education', value: result.parentEducation, icon: '👨‍👩‍👧' },
        { label: 'Disciplinary Records', value: result.disciplinaryRecords, icon: '⚖️' },
        { label: 'Participation', value: `${result.participationScore}/100`, icon: '🏆' }
    ];

    dataSummary.innerHTML = summaryFields.map(f =>
        `<div style="padding:10px 14px; background:rgba(255,255,255,0.03); border-radius:8px; display:flex; align-items:center; gap:10px">
      <span style="font-size:1.2rem">${f.icon}</span>
      <div>
        <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px">${f.label}</div>
        <div style="font-weight:600; font-size:0.92rem; color:var(--text-primary)">${escapeHtml(String(f.value))}</div>
      </div>
    </div>`
    ).join('');

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
})();
