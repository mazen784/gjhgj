document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = 'login.html';
        return;
    }

    // Apply saved theme settings
    const savedSettings = JSON.parse(localStorage.getItem('siteSettings')) || {};
    if (savedSettings.theme) {
        document.body.className = savedSettings.theme;
    }

    // Get grade from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const grade = urlParams.get('grade');

    if (!grade) {
        console.error('No grade parameter found in URL');
        return;
    }

    // Get grade title
    const gradeTitle = document.getElementById('gradeTitle');
    const gradeTitles = {
        'prim1': 'الصف الأول الابتدائي',
        'prim2': 'الصف الثاني الابتدائي',
        'prim3': 'الصف الثالث الابتدائي',
        'prim4': 'الصف الرابع الابتدائي', 
        'prim5': 'الصف الخامس الابتدائي',
        'prim6': 'الصف السادس الابتدائي',
        'prep1': 'الصف الأول الاعدادي',
        'prep2': 'الصف الثاني الاعدادي',
        'prep3': 'الصف الثالث الاعدادي',
        'sec1': 'الصف الأول الثانوي',
        'sec2': 'الصف الثاني الثانوي',
        'sec3': 'الصف الثالث الثانوي'
    };

    // Handle custom stages
    if (grade.startsWith('custom')) {
        const customStages = JSON.parse(localStorage.getItem('customStages')) || [];
        const customIndex = parseInt(grade.replace('custom', ''));
        if (customStages[customIndex]) {
            gradeTitle.textContent = `المتغيبون عن امتحانات ${customStages[customIndex].name}`;
        }
    } else {
        gradeTitle.textContent = `المتغيبون عن امتحانات ${gradeTitles[grade] || 'الطلاب'}`;
    }

    function updateAbsencesTable() {
        const absencesTableBody = document.getElementById('absencesTableBody');
        const students = JSON.parse(localStorage.getItem(`students-${grade}`)) || [];
        const absences = JSON.parse(localStorage.getItem(`absences-${grade}`)) || [];

        // Sort absences by date with most recent first
        const sortedAbsences = absences.sort((a, b) => {
            const dateA = new Date(a.date.split('/').reverse().join('-'));
            const dateB = new Date(b.date.split('/').reverse().join('-'));
            return dateB - dateA;
        });

        if (absences.length === 0) {
            absencesTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-absences">
                        <i class="fas fa-calendar-times"></i>
                        لا يوجد متغيبون عن الامتحانات
                    </td>
                </tr>
            `;
            return;
        }

        absencesTableBody.innerHTML = sortedAbsences.map((absence, index) => {
            // Find the student's original index in the students array
            const studentIndex = students.findIndex(student => 
                student.name === absence.studentName
            );

            return `
                <tr>
                    <td>م ${index + 1}</td>
                    <td>${absence.studentName}</td>
                    <td>
                        <span class="${isMultipleAbsences(sortedAbsences, absence) ? 'absence-highlight' : ''}">
                            الامتحان ${absence.examNumber}
                        </span>
                    </td>
                    <td>${absence.date}</td>
                    <td>
                        <div class="student-actions">
                            <button class="student-action-btn edit-btn" data-index="${studentIndex}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="student-action-btn delete-btn" data-index="${studentIndex}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        // Add event listeners for edit and delete buttons
        addActionListeners();
    }

    function addActionListeners() {
        // Edit button handler
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const studentIndex = btn.dataset.index;
                const students = JSON.parse(localStorage.getItem(`students-${grade}`)) || [];
                
                // Redirect to exams page and focus on the specific student
                const studentId = studentIndex + 1; // Convert to 1-based index
                window.location.href = `exams.html?grade=${grade}&focusStudent=${studentId}`;
            });
        });

        // Delete button handler
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const studentIndex = btn.dataset.index;
                const students = JSON.parse(localStorage.getItem(`students-${grade}`)) || [];
                
                if (confirm('هل أنت متأكد من حذف هذا الطالب؟')) {
                    // Remove student's name
                    students[studentIndex].name = '';
                    localStorage.setItem(`students-${grade}`, JSON.stringify(students));
                    
                    // Remove student's absences
                    const absences = JSON.parse(localStorage.getItem(`absences-${grade}`)) || [];
                    const updatedAbsences = absences.filter(absence => 
                        absence.studentName !== students[studentIndex].name
                    );
                    localStorage.setItem(`absences-${grade}`, JSON.stringify(updatedAbsences));
                    
                    // Refresh table
                    updateAbsencesTable();
                    
                    showToast("تم حذف الطالب بنجاح", "#dc3545");
                }
            });
        });
    }

    // Check if a student has multiple absences
    function isMultipleAbsences(absences, currentAbsence) {
        return absences.filter(absence => 
            absence.studentName === currentAbsence.studentName
        ).length > 1;
    }

    // Toast notification function
    function showToast(message, backgroundColor) {
        if (typeof Toastify === 'function') {
            Toastify({
                text: message,
                duration: 3000,
                gravity: "top",
                position: 'right',
                backgroundColor: backgroundColor
            }).showToast();
        }
    }

    // Initialize table
    updateAbsencesTable();
});