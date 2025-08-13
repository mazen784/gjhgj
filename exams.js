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

    // Get URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const grade = urlParams.get('grade');
    const focusStudentId = urlParams.get('focusStudent');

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
            gradeTitle.textContent = `امتحانات ${customStages[customIndex].name}`;
        }
    } else {
        gradeTitle.textContent = `امتحانات ${gradeTitles[grade] || 'الطلاب'}`;
    }

    function updateExamsTable() {
        const examsTableBody = document.getElementById('examsTableBody');
        const students = JSON.parse(localStorage.getItem(`students-${grade}`)) || [];
        const exams = JSON.parse(localStorage.getItem(`exams-${grade}`)) || {};
        const totals = JSON.parse(localStorage.getItem(`exam-totals-${grade}`)) || {};

        // Load saved total scores
        Array.from({length: 8}, (_, i) => i + 1).forEach(examNum => {
            const totalInput = document.querySelector(`.total-score-input[data-exam="${examNum}"]`);
            if (totalInput) {
                totalInput.value = totals[examNum] || '';
            }
        });

        examsTableBody.innerHTML = students.map((student, index) => {
            if (!student.name) return ''; // Skip empty cells

            const studentExams = exams[index + 1] || {};
            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${student.name}</td>
                    ${Array.from({length: 8}, (_, i) => i + 1).map(examNum => `
                        <td>
                            <input type="text" 
                                   class="exam-score" 
                                   data-student="${index + 1}" 
                                   data-exam="${examNum}" 
                                   value="${studentExams[examNum] || ''}"
                                   oninput="this.value = this.value.replace(/[^0-9]/g, '')"
                                   maxlength="3">
                        </td>
                    `).join('')}
                </tr>
            `;
        }).join('');

        // Add event listeners for total score inputs
        document.querySelectorAll('.total-score-input').forEach(input => {
            input.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/[^0-9]/g, '');
                const examNum = e.target.dataset.exam;
                const totals = JSON.parse(localStorage.getItem(`exam-totals-${grade}`)) || {};
                
                if (e.target.value === '') {
                    delete totals[examNum];
                } else {
                    totals[examNum] = e.target.value;
                }
                
                localStorage.setItem(`exam-totals-${grade}`, JSON.stringify(totals));
            });
        });

        // Add event listeners for score inputs
        document.querySelectorAll('.exam-score').forEach(input => {
            input.addEventListener('change', (e) => {
                const studentId = e.target.dataset.student;
                const examNum = e.target.dataset.exam;
                const score = e.target.value;
                const totalScore = document.querySelector(`.total-score-input[data-exam="${examNum}"]`).value;

                // Validate score
                if (score && totalScore && parseInt(score) > parseInt(totalScore)) {
                    e.target.value = '';
                    showToast(`الدرجة يجب أن تكون أقل من أو تساوي ${totalScore}`, "#dc3545");
                    return;
                }

                // Save score
                const exams = JSON.parse(localStorage.getItem(`exams-${grade}`)) || {};
                if (!exams[studentId]) exams[studentId] = {};
                
                if (score === '') {
                    delete exams[studentId][examNum];
                    if (Object.keys(exams[studentId]).length === 0) {
                        delete exams[studentId];
                    }
                } else {
                    exams[studentId][examNum] = score;
                }
                
                localStorage.setItem(`exams-${grade}`, JSON.stringify(exams));
                
                // Check for absence
                if (score === '0') {
                    const absences = JSON.parse(localStorage.getItem(`absences-${grade}`)) || [];
                    const student = students[studentId - 1];
                    const absence = {
                        studentId: parseInt(studentId),
                        studentName: student.name,
                        examNumber: examNum,
                        date: new Date().toLocaleDateString('ar-EG')
                    };
                    absences.push(absence);
                    localStorage.setItem(`absences-${grade}`, JSON.stringify(absences));
                }
                
                showToast("تم حفظ الدرجة بنجاح", "#28a745");
            });
        });

        // If we have a student to focus on, call the focus function
        if (focusStudentId) {
            focusOnStudent(focusStudentId);
        }
    }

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

    // Function to focus on a specific student after table is updated
    function focusOnStudent(studentId) {
        if (!studentId) return;

        const studentRow = document.querySelector(`input.exam-score[data-student="${studentId}"]`)?.closest('tr');
        if (studentRow) {
            studentRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            studentRow.classList.add('highlight');

            // Remove highlight after 3 seconds
            setTimeout(() => {
                studentRow.classList.remove('highlight');
            }, 3000);

            // Focus the first exam score input for the student
            const firstExamInput = studentRow.querySelector('input.exam-score');
            if (firstExamInput) {
                firstExamInput.focus();
            }
        }
    }

    // Add search functionality
    const searchInput = document.getElementById('examStudentSearch');
    const examsTableBody = document.getElementById('examsTableBody');
    let matchedRows = [];

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.trim();
            const rows = Array.from(examsTableBody.getElementsByTagName('tr'));
            
            // Clear previous highlights
            matchedRows.forEach(row => {
                row.classList.remove('highlight');
            });
            matchedRows = [];

            // Restore original order if search is empty
            if (!searchTerm) {
                rows.sort((a, b) => {
                    const aIndex = parseInt(a.cells[0].textContent);
                    const bIndex = parseInt(b.cells[0].textContent);
                    return aIndex - bIndex;
                });
                
                rows.forEach(row => {
                    examsTableBody.appendChild(row);
                });
                return;
            }

            // Find exact matches
            const matches = rows.filter(row => {
                const studentNumber = row.cells[0].textContent;
                const studentName = row.cells[1].textContent;
                
                // Check if searching for a number
                if (/^\d+$/.test(searchTerm)) {
                    return studentNumber === searchTerm;
                }
                
                // Check for exact character match in name
                return studentName.includes(searchTerm);
            });

            if (matches.length > 0) {
                // Move matches to top and highlight them
                matches.forEach(row => {
                    examsTableBody.insertBefore(row, examsTableBody.firstChild);
                    row.classList.add('highlight');
                    matchedRows.push(row);
                });
            } else {
                // Show "no results" toast notification
                showToast("لم يتم العثور على الطالب", "#dc3545");
                
                // Restore original order
                rows.sort((a, b) => {
                    const aIndex = parseInt(a.cells[0].textContent);
                    const bIndex = parseInt(b.cells[0].textContent);
                    return aIndex - bIndex;
                });
                
                rows.forEach(row => {
                    examsTableBody.appendChild(row);
                });
            }
        });
    }

    // Add student grades functionality
    const studentGradesBtn = document.querySelector('.student-grades-btn');
    const studentGradesModal = document.getElementById('studentGradesModal');
    const showGradesBtn = document.querySelector('.show-grades-btn');
    const gradesDisplay = document.getElementById('gradesDisplay');
    const specificExamsContainer = document.getElementById('specificExamsContainer');

    if (studentGradesBtn) {
        studentGradesBtn.addEventListener('click', () => {
            if (studentGradesModal) {
                studentGradesModal.style.display = 'block';
                resetGradesModal();
            }
        });
    }

    // Handle exam selection radio buttons
    document.querySelectorAll('input[name="examSelection"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'specific') {
                specificExamsContainer.style.display = 'block';
            } else {
                specificExamsContainer.style.display = 'none';
            }
        });
    });

    // Show grades button handler
    if (showGradesBtn) {
        showGradesBtn.addEventListener('click', () => {
            const selectedOption = document.querySelector('input[name="examSelection"]:checked').value;
            let selectedExams = [];

            if (selectedOption === 'specific') {
                const checkedBoxes = document.querySelectorAll('.exam-checkboxes input[type="checkbox"]:checked');
                if (checkedBoxes.length === 0) {
                    showToast("الرجاء اختيار امتحان واحد على الأقل", "#dc3545");
                    return;
                }
                selectedExams = Array.from(checkedBoxes).map(cb => cb.value);
            } else if (selectedOption === 'all') {
                selectedExams = ['1', '2', '3', '4', '5', '6', '7', '8'];
            } else if (selectedOption === 'auto') {
                const totals = JSON.parse(localStorage.getItem(`exam-totals-${grade}`)) || {};
                selectedExams = Object.keys(totals).filter(examNum => totals[examNum]);
                if (selectedExams.length === 0) {
                    showToast("لا توجد امتحانات بدرجات كلية محددة", "#dc3545");
                    return;
                }
            }

            displayStudentGrades(selectedExams);
            
            // Close the modal
            if (studentGradesModal) studentGradesModal.style.display = 'none';
        });
    }

    function displayStudentGrades(selectedExams) {
        const students = JSON.parse(localStorage.getItem(`students-${grade}`)) || [];
        const exams = JSON.parse(localStorage.getItem(`exams-${grade}`)) || {};
        const totals = JSON.parse(localStorage.getItem(`exam-totals-${grade}`)) || {};

        // Hide the original table, action-buttons, search...
        const originalTable = document.querySelector('.table-container');
        originalTable.style.display = 'none';
        document.querySelector('.action-buttons').style.display = 'none';
        document.querySelector('.search-container').style.display = 'none';

        // Prepare / create grades-view-container
        let gradesViewContainer = document.getElementById('gradesViewContainer');
        if (!gradesViewContainer) {
            gradesViewContainer = document.createElement('div');
            gradesViewContainer.id = 'gradesViewContainer';
            gradesViewContainer.className = 'grades-view-container';
            originalTable.parentNode.insertBefore(gradesViewContainer, originalTable);
        }

        // Rebuild header with Download PDF and Back buttons
        gradesViewContainer.innerHTML = `
            <div class="grades-header">
                <h2>درجات الطلاب</h2>
                <div class="grades-header-buttons">
                    <button id="downloadPdfBtn" class="download-pdf-btn">
                        <i class="fas fa-file-pdf"></i>
                        تنزيل PDF
                    </button>
                    <button class="close-grades-btn" onclick="closeGradesView()">
                        <i class="fas fa-times"></i>
                        العودة للجدول الرئيسي
                    </button>
                </div>
            </div>
            <div class="search-container">
                <div class="input-with-keyboard">
                    <input type="text" id="gradesStudentSearch" class="search-input" placeholder="ابحث عن طالب...">
                    <button type="button" class="keyboard-btn" data-target="gradesStudentSearch">
                        <i class="fas fa-keyboard"></i>
                    </button>
                </div>
            </div>
            <div class="grades-table-container">
                <table class="grades-table" id="gradesTable">
                    <thead>
                        ${'<tr><th>م</th><th>اسم الطالب</th>' +
                          selectedExams.map(examNum => `<th>الامتحان ${examNum}${totals[examNum] ? ` (${totals[examNum]})` : ''}</th>`).join('') +
                          '</tr>'}
                    </thead>
                    <tbody id="gradesTableBody">
                        ${students.filter(s => s.name).map((student, idx) => {
                            const studentId = students.indexOf(student) + 1;
                            const stuEx = exams[studentId] || {};
                            return `<tr>
                                <td>${idx+1}</td>
                                <td>${student.name}</td>
                                ${selectedExams.map(examNum => {
                                    const score = stuEx[examNum] || '';
                                    const totalScore = totals[examNum] || '';
                                    let cls = 'grade-cell';
                                    if (score === '0') cls += ' absent';
                                    else if (score && totalScore && +score===+totalScore) cls += ' perfect';
                                    return `<td class="${cls}">${score}</td>`;
                                }).join('')}
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
        gradesViewContainer.style.display = 'block';

        // Attach Download PDF handler
        const pdfSettingsModal = document.getElementById('pdfSettingsModal');
        document.getElementById('downloadPdfBtn').addEventListener('click', () => {
            pdfSettingsModal.style.display = 'block';
        });

        // Close PDF settings modal handlers
        pdfSettingsModal.querySelector('.close-btn').addEventListener('click', () => {
            pdfSettingsModal.style.display = 'none';
        });
        window.addEventListener('click', e => {
            if (e.target === pdfSettingsModal) pdfSettingsModal.style.display = 'none';
        });
        document.addEventListener('keydown', e => {
            if (e.key==='Escape' && pdfSettingsModal.style.display==='block') {
                pdfSettingsModal.style.display='none';
            }
        });

        // Generate PDF on button click
        document.getElementById('generatePdfBtn').addEventListener('click', async () => {
            const fontSize = document.getElementById('pdfFontSize').value;
            await generatePDF(fontSize);
            pdfSettingsModal.style.display = 'none';
        });

        // Initialize search within grades view
        const gradesSearchInput = document.getElementById('gradesStudentSearch');
        const gradesTableBody = document.getElementById('gradesTableBody');
        let gradesMatchedRows = [];
        gradesSearchInput.addEventListener('input', e => {
            const term = e.target.value.trim();
            const rows = Array.from(gradesTableBody.querySelectorAll('tr'));
            gradesMatchedRows.forEach(r=>r.classList.remove('highlight'));
            gradesMatchedRows=[];
            if (!term) {
                rows.sort((a,b)=>+a.cells[0].textContent - +b.cells[0].textContent)
                    .forEach(r=>gradesTableBody.appendChild(r));
                return;
            }
            const matches = rows.filter(r=>{
                const num = r.cells[0].textContent;
                const nm = r.cells[1].textContent;
                if (/^\d+$/.test(term)) return num===term;
                return nm.includes(term);
            });
            if (matches.length) {
                matches.forEach(r=>{
                    gradesTableBody.insertBefore(r, gradesTableBody.firstChild);
                    r.classList.add('highlight');
                    gradesMatchedRows.push(r);
                });
            } else {
                showToast("لم يتم العثور على الطالب", "#dc3545");
                rows.sort((a,b)=>+a.cells[0].textContent - +b.cells[0].textContent)
                    .forEach(r=>gradesTableBody.appendChild(r));
            }
        });

        // Update keyboard target for grades search
        document.querySelectorAll('.keyboard-btn').forEach(btn=>{
            if (btn.dataset.target==='gradesStudentSearch') {
                btn.addEventListener('click', () => {
                    const input = document.getElementById('gradesStudentSearch');
                    const keyModal = document.getElementById('virtualKeyboardModal');
                    if (keyModal && input) {
                        keyModal.style.display='block';
                        // set current input if our keyboard code tracks it
                        input.focus();
                    }
                });
            }
        });
    }

    // PDF generation function
    async function generatePDF(fontSize) {
        const gradesView = document.getElementById('gradesViewContainer');
        const prevFont = gradesView.style.fontSize;
        gradesView.style.fontSize = fontSize + 'px';
        const canvas = await html2canvas(gradesView, {scale:2});
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('l','pt','a4');
        const pdfW = pdf.internal.pageSize.getWidth();
        const imgW = pdfW - 40;
        const imgH = canvas.height * imgW / canvas.width;
        pdf.addImage(imgData,'PNG',20,20,imgW,imgH);
        pdf.save('grades.pdf');
        gradesView.style.fontSize = prevFont;
    }

    // Add global function to close grades view
    window.closeGradesView = function() {
        const gradesViewContainer = document.getElementById('gradesViewContainer');
        const originalTable = document.querySelector('.table-container');
        const actionButtons = document.querySelector('.action-buttons');
        const searchContainer = document.querySelector('.search-container');
        
        if (gradesViewContainer) {
            gradesViewContainer.style.display = 'none';
        }
        
        if (originalTable) {
            originalTable.style.display = 'block';
        }
        
        if (actionButtons) {
            actionButtons.style.display = 'flex';
        }
        
        if (searchContainer) {
            searchContainer.style.display = 'block';
        }
    };

    function resetGradesModal() {
        // Reset radio buttons
        document.querySelector('input[name="examSelection"][value="specific"]').checked = true;
        specificExamsContainer.style.display = 'block';
        
        // Reset checkboxes
        document.querySelectorAll('.exam-checkboxes input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
        });
    }

    // Add student grades modal to close handlers
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (studentGradesModal) studentGradesModal.style.display = 'none';
        });
    });

    window.addEventListener('click', (event) => {
        if (event.target === studentGradesModal) {
            studentGradesModal.style.display = 'none';
        }
    });

    // Initialize virtual keyboard
    function createVirtualKeyboard() {
        const keyboard = document.querySelector('.virtual-keyboard');
        if (!keyboard) return;

        const keyboardLayout = [
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
            ['ق', 'و', 'ع', 'ر', 'ت', 'ي', 'و', 'ي', 'ه', 'خ'],
            ['ض', 'ص', 'ث', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
            ['ط', 'ك', 'م', 'ن', 'ت', 'ا', 'ل', 'ب', 'ي', 'س', 'ش'],
            ['ظ', 'ز', 'و', 'ة', 'ى', 'لا', 'ر', 'ؤ', 'ء', 'ئ']
        ];

        let currentInput = null;
        keyboard.innerHTML = '';

        keyboardLayout.forEach(row => {
            const keyboardRow = document.createElement('div');
            keyboardRow.className = 'keyboard-row';
            
            row.forEach(key => {
                const keyButton = document.createElement('button');
                keyButton.className = 'keyboard-key';
                keyButton.textContent = key;
                keyButton.type = 'button';
                keyButton.addEventListener('click', () => {
                    if (currentInput) {
                        const start = currentInput.selectionStart;
                        const end = currentInput.selectionEnd;
                        const value = currentInput.value;
                        currentInput.value = value.slice(0, start) + key + value.slice(end);
                        currentInput.focus();
                        currentInput.setSelectionRange(start + 1, start + 1);

                        // Trigger input event for search functionality
                        if (currentInput.id === 'examStudentSearch' || currentInput.id === 'gradesStudentSearch') {
                            const event = new Event('input', {
                                bubbles: true,
                                cancelable: true,
                            });
                            currentInput.dispatchEvent(event);
                        }
                    }
                });
                keyboardRow.appendChild(keyButton);
            });
            keyboard.appendChild(keyboardRow);
        });

        const controlRow = document.createElement('div');
        controlRow.className = 'keyboard-row';

        const backspace = document.createElement('button');
        backspace.className = 'keyboard-key backspace';
        backspace.innerHTML = '<i class="fas fa-backspace"></i>';
        backspace.type = 'button';
        backspace.addEventListener('click', () => {
            if (currentInput) {
                const start = currentInput.selectionStart;
                const end = currentInput.selectionEnd;
                const value = currentInput.value;
                if (start === end && start > 0) {
                    currentInput.value = value.slice(0, start - 1) + value.slice(end);
                    currentInput.setSelectionRange(start - 1, start - 1);
                } else {
                    currentInput.value = value.slice(0, start) + value.slice(end);
                    currentInput.setSelectionRange(start, start);
                }
                currentInput.focus();

                // Trigger input event for search functionality
                if (currentInput.id === 'examStudentSearch' || currentInput.id === 'gradesStudentSearch') {
                    const event = new Event('input', {
                        bubbles: true,
                        cancelable: true,
                    });
                    currentInput.dispatchEvent(event);
                }
            }
        });

        const space = document.createElement('button');
        space.className = 'keyboard-key space';
        space.textContent = 'مسافة';
        space.type = 'button';
        space.addEventListener('click', () => {
            if (currentInput) {
                const start = currentInput.selectionStart;
                const end = currentInput.selectionEnd;
                const value = currentInput.value;
                currentInput.value = value.slice(0, start) + ' ' + value.slice(end);
                currentInput.focus();
                currentInput.setSelectionRange(start + 1, start + 1);

                // Trigger input event for search functionality
                if (currentInput.id === 'examStudentSearch' || currentInput.id === 'gradesStudentSearch') {
                    const event = new Event('input', {
                        bubbles: true,
                        cancelable: true,
                    });
                    currentInput.dispatchEvent(event);
                }
            }
        });

        controlRow.appendChild(backspace);
        controlRow.appendChild(space);
        keyboard.appendChild(controlRow);

        // Handle keyboard button clicks
        document.querySelectorAll('.keyboard-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.target;
                currentInput = document.getElementById(targetId);
                const keyboardModal = document.getElementById('virtualKeyboardModal');
                if (keyboardModal) {
                    keyboardModal.style.display = 'block';
                    if (currentInput) {
                        currentInput.focus();
                    }
                }
            });
        });

        // Make keyboard draggable
        const keyboardContent = document.querySelector('.keyboard-modal .modal-content');
        let isDragging = false;
        let currentX;
        let currentY;
        let initialX;
        let initialY;
        let xOffset = 0;
        let yOffset = 0;

        if (keyboardContent) {
            keyboardContent.addEventListener('mousedown', dragStart);
            document.addEventListener('mousemove', drag);
            document.addEventListener('mouseup', dragEnd);
        }

        function dragStart(e) {
            if (e.target.classList.contains('keyboard-key')) return;
            
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;

            if (e.target === keyboardContent || e.target.closest('.keyboard-header')) {
                isDragging = true;
            }
        }

        function drag(e) {
            if (isDragging) {
                e.preventDefault();
                
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;

                xOffset = currentX;
                yOffset = currentY;

                setTranslate(currentX, currentY, keyboardContent);
            }
        }

        function setTranslate(xPos, yPos, el) {
            el.style.transform = `translate(${xPos}px, ${yPos}px)`;
        }

        function dragEnd() {
            initialX = currentX;
            initialY = currentY;
            isDragging = false;
        }

        // Close keyboard when clicking outside
        document.addEventListener('click', (e) => {
            const keyboardModal = document.getElementById('virtualKeyboardModal');
            if (keyboardModal && !e.target.closest('.modal-content') && !e.target.closest('.keyboard-btn')) {
                keyboardModal.style.display = 'none';
            }
        });

        // Close keyboard with close button
        const closeBtn = document.querySelector('.keyboard-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                const keyboardModal = document.getElementById('virtualKeyboardModal');
                if (keyboardModal) {
                    keyboardModal.style.display = 'none';
                }
            });
        }
    }

    // Initialize keyboard if needed
    const needsKeyboard = document.querySelector('.virtual-keyboard');
    if (needsKeyboard) {
        createVirtualKeyboard();
    }

    // Initialize table
    updateExamsTable();
});