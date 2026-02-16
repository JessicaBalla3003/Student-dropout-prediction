// ===== Predict Page Logic =====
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

    const form = document.getElementById('predictionForm');
    const spinner = document.getElementById('loadingSpinner');
    const formAlert = document.getElementById('formAlert');
    const formAlertText = document.getElementById('formAlertText');

    // Gemini API Key
    const GEMINI_API_KEY = 'AIzaSyBTvmllSa7atJDbEJx0sF-XvILP0ynWqhA';

    // Form submission
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Collect form data
        const data = {
            name: document.getElementById('studentName').value.trim(),
            studentId: document.getElementById('studentId').value.trim() || 'N/A',
            attendance: document.getElementById('attendance').value,
            gpa: document.getElementById('gpa').value,
            backlogs: document.getElementById('backlogs').value,
            participationScore: document.getElementById('participationScore').value,
            familyIncome: document.getElementById('familyIncome').value,
            scholarshipStatus: document.getElementById('scholarshipStatus').value,
            parentEducation: document.getElementById('parentEducation').value,
            disciplinaryRecords: document.getElementById('disciplinaryRecords').value
        };

        // Validate
        const errors = validateForm(data);
        if (errors.length > 0) {
            showAlert(errors.join('. '));
            return;
        }

        // Show spinner
        spinner.classList.add('active');

        try {
            const result = await callGeminiAPI(data);

            // Save to student list
            const studentRecord = {
                ...data,
                risk_score: result.risk_score,
                risk_category: result.risk_category,
                key_factors: result.key_factors,
                intervention_plan: result.intervention_plan,
                timestamp: new Date().toISOString()
            };

            // Store in localStorage
            const students = JSON.parse(localStorage.getItem('dropguard_students') || '[]');
            students.unshift(studentRecord);
            localStorage.setItem('dropguard_students', JSON.stringify(students));

            // Store current result for result page
            sessionStorage.setItem('dropguard_result', JSON.stringify(studentRecord));

            // Navigate to result
            window.location.href = 'result.html';

        } catch (err) {
            spinner.classList.remove('active');
            showAlert('AI Analysis failed: ' + err.message);
        }
    });

    // ===== Gemini API Call =====
    async function callGeminiAPI(studentData) {
        const prompt = `You are an expert educational data analyst. Analyze the following student data and predict their dropout risk.

Student Data:
- Attendance: ${studentData.attendance}%
- GPA: ${studentData.gpa}/10
- Number of Backlogs: ${studentData.backlogs}
- Family Income Category: ${studentData.familyIncome}
- Scholarship Status: ${studentData.scholarshipStatus}
- Parent Education Level: ${studentData.parentEducation}
- Disciplinary Record Count: ${studentData.disciplinaryRecords}
- Participation Score: ${studentData.participationScore}/100

Based on this data, provide a dropout risk assessment. Consider:
1. Academic performance (GPA, backlogs, attendance)
2. Socio-economic factors (family income, scholarship, parent education)
3. Behavioral factors (disciplinary records, participation)

Risk Score Thresholds:
- 0-40: Low Risk (student is performing well)
- 41-70: Medium Risk (needs monitoring)
- 71-100: High Risk (immediate intervention needed)

You MUST respond with ONLY a valid JSON object in this exact format (no markdown, no backticks, no explanation before or after):
{
  "risk_score": <number between 0 and 100>,
  "risk_category": "<Low or Medium or High>",
  "key_factors": ["<factor 1>", "<factor 2>", "<factor 3>"],
  "intervention_plan": ["<action 1>", "<action 2>", "<action 3>", "<action 4>"]
}

Ensure risk_category matches the score: 0-40=Low, 41-70=Medium, 71-100=High.`;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.3,
                    topP: 0.8,
                    maxOutputTokens: 1024
                }
            })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error?.message || `API returned ${response.status}`);
        }

        const result = await response.json();

        // Extract text from response
        const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('No response from AI model');

        // Parse JSON from response - handle possible markdown wrapping
        let jsonStr = text.trim();
        // Remove markdown code block if present
        jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
        jsonStr = jsonStr.trim();

        let parsed;
        try {
            parsed = JSON.parse(jsonStr);
        } catch (e) {
            // Try to extract JSON from the text
            const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('Failed to parse AI response as JSON');
            }
        }

        // Validate structure
        if (typeof parsed.risk_score !== 'number' || !parsed.risk_category || !Array.isArray(parsed.key_factors)) {
            throw new Error('AI response missing required fields');
        }

        // Enforce thresholds
        parsed.risk_score = Math.max(0, Math.min(100, Math.round(parsed.risk_score)));
        if (parsed.risk_score <= 40) parsed.risk_category = 'Low';
        else if (parsed.risk_score <= 70) parsed.risk_category = 'Medium';
        else parsed.risk_category = 'High';

        return parsed;
    }

    // ===== Validation =====
    function validateForm(data) {
        const errors = [];

        // Clear previous errors
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        document.querySelectorAll('.error-text').forEach(el => el.remove());

        if (!data.name) {
            errors.push('Student name is required');
            markError('studentName');
        }
        if (!data.attendance || data.attendance < 0 || data.attendance > 100) {
            errors.push('Attendance must be 0–100');
            markError('attendance');
        }
        if (!data.gpa || data.gpa < 0 || data.gpa > 10) {
            errors.push('GPA must be 0–10');
            markError('gpa');
        }
        if (data.backlogs === '' || data.backlogs < 0 || data.backlogs > 20) {
            errors.push('Backlogs must be 0–20');
            markError('backlogs');
        }
        if (!data.participationScore || data.participationScore < 0 || data.participationScore > 100) {
            errors.push('Participation score must be 0–100');
            markError('participationScore');
        }
        if (!data.familyIncome) {
            errors.push('Family income category is required');
            markError('familyIncome');
        }
        if (!data.scholarshipStatus) {
            errors.push('Scholarship status is required');
            markError('scholarshipStatus');
        }
        if (!data.parentEducation) {
            errors.push('Parent education level is required');
            markError('parentEducation');
        }
        if (data.disciplinaryRecords === '' || data.disciplinaryRecords < 0 || data.disciplinaryRecords > 10) {
            errors.push('Disciplinary records must be 0–10');
            markError('disciplinaryRecords');
        }

        return errors;
    }

    function markError(fieldId) {
        const field = document.getElementById(fieldId);
        field.classList.add('input-error');
    }

    function showAlert(message) {
        formAlertText.textContent = message;
        formAlert.classList.add('show');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => formAlert.classList.remove('show'), 6000);
    }
})();
