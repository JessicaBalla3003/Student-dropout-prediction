// ===== Dashboard Logic =====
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

    // Get student data from localStorage
    function getStudents() {
        try {
            return JSON.parse(localStorage.getItem('dropguard_students') || '[]');
        } catch { return []; }
    }

    const students = getStudents();

    // Update stats
    const lowCount = students.filter(s => s.risk_category === 'Low').length;
    const medCount = students.filter(s => s.risk_category === 'Medium').length;
    const highCount = students.filter(s => s.risk_category === 'High').length;

    document.getElementById('totalStudents').textContent = students.length;
    document.getElementById('lowRiskCount').textContent = lowCount;
    document.getElementById('medRiskCount').textContent = medCount;
    document.getElementById('highRiskCount').textContent = highCount;

    // Show table or empty state
    if (students.length > 0) {
        document.getElementById('emptyState').style.display = 'none';
        document.getElementById('tableWrapper').style.display = 'block';
        renderTable(students);
        renderCharts(students, lowCount, medCount, highCount);
    }

    function renderTable(students) {
        const tbody = document.getElementById('studentsTableBody');
        tbody.innerHTML = students.map((s, i) => {
            const catClass = s.risk_category.toLowerCase();
            return `
        <tr>
          <td><strong>${escapeHtml(s.name)}</strong></td>
          <td>${s.gpa}</td>
          <td>${s.attendance}%</td>
          <td>${s.risk_score}</td>
          <td><span class="mini-badge ${catClass}">${s.risk_category}</span></td>
          <td>
            <button class="btn-secondary-custom" style="padding:6px 12px; font-size:0.78rem" onclick="viewResult(${i})">View</button>
            <button class="btn-danger-custom" style="font-size:0.78rem; padding:6px 12px" onclick="deleteStudent(${i})">✕</button>
          </td>
        </tr>`;
        }).join('');
    }

    // View a student result
    window.viewResult = function (index) {
        const students = getStudents();
        if (students[index]) {
            sessionStorage.setItem('dropguard_result', JSON.stringify(students[index]));
            window.location.href = 'result.html';
        }
    };

    // Delete a student
    window.deleteStudent = function (index) {
        if (!confirm('Remove this student prediction?')) return;
        const students = getStudents();
        students.splice(index, 1);
        localStorage.setItem('dropguard_students', JSON.stringify(students));
        location.reload();
    };

    // ===== Charts =====
    function renderCharts(students, low, med, high) {
        const chartFont = { family: "'Inter', sans-serif" };
        const gridColor = 'rgba(255,255,255,0.06)';
        const tickColor = '#64748b';

        Chart.defaults.color = tickColor;
        Chart.defaults.font.family = "'Inter', sans-serif";

        // 1) Pie Chart - Risk Distribution
        new Chart(document.getElementById('riskPieChart'), {
            type: 'doughnut',
            data: {
                labels: ['Low Risk', 'Medium Risk', 'High Risk'],
                datasets: [{
                    data: [low, med, high],
                    backgroundColor: [
                        'rgba(34, 197, 94, 0.8)',
                        'rgba(234, 179, 8, 0.8)',
                        'rgba(239, 68, 68, 0.8)'
                    ],
                    borderColor: [
                        'rgba(34, 197, 94, 1)',
                        'rgba(234, 179, 8, 1)',
                        'rgba(239, 68, 68, 1)'
                    ],
                    borderWidth: 2,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 16, usePointStyle: true, pointStyleWidth: 12, font: { size: 12 } }
                    }
                }
            }
        });

        // 2) Bar Chart - Attendance vs Risk
        const lowStudents = students.filter(s => s.risk_category === 'Low');
        const medStudents = students.filter(s => s.risk_category === 'Medium');
        const highStudents = students.filter(s => s.risk_category === 'High');

        const avgAttendance = (arr) => arr.length ? Math.round(arr.reduce((a, s) => a + Number(s.attendance), 0) / arr.length) : 0;

        new Chart(document.getElementById('attendanceBarChart'), {
            type: 'bar',
            data: {
                labels: ['Low Risk', 'Medium Risk', 'High Risk'],
                datasets: [{
                    label: 'Avg Attendance %',
                    data: [avgAttendance(lowStudents), avgAttendance(medStudents), avgAttendance(highStudents)],
                    backgroundColor: [
                        'rgba(34, 197, 94, 0.6)',
                        'rgba(234, 179, 8, 0.6)',
                        'rgba(239, 68, 68, 0.6)'
                    ],
                    borderColor: [
                        'rgba(34, 197, 94, 1)',
                        'rgba(234, 179, 8, 1)',
                        'rgba(239, 68, 68, 1)'
                    ],
                    borderWidth: 2,
                    borderRadius: 8,
                    barThickness: 50
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: { color: gridColor },
                        ticks: { callback: v => v + '%' }
                    },
                    x: { grid: { display: false } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });

        // 3) Line Chart - GPA Trend
        const sortedStudents = [...students].reverse(); // show oldest first
        new Chart(document.getElementById('gpaTrendChart'), {
            type: 'line',
            data: {
                labels: sortedStudents.map(s => s.name.length > 10 ? s.name.substring(0, 10) + '…' : s.name),
                datasets: [{
                    label: 'GPA',
                    data: sortedStudents.map(s => s.gpa),
                    borderColor: 'rgba(99, 102, 241, 1)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: sortedStudents.map(s => {
                        if (s.risk_category === 'High') return 'rgba(239, 68, 68, 1)';
                        if (s.risk_category === 'Medium') return 'rgba(234, 179, 8, 1)';
                        return 'rgba(34, 197, 94, 1)';
                    }),
                    pointBorderColor: '#0f0f23',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 10,
                        grid: { color: gridColor },
                        ticks: { stepSize: 2 }
                    },
                    x: { grid: { display: false } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
})();
