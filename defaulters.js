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

    function updateDefaultersTable() {
        const defaultersTableBody = document.getElementById('defaultersTableBody');
        const defaulters = getDefaulters();
        
        defaultersTableBody.innerHTML = defaulters.map((defaulter, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${defaulter.studentNumber}</td>
                <td>${defaulter.name}</td>
                <td>
                    <div class="months-list">
                        ${defaulter.months.map(month => `
                            <span class="month-tag">${getMonthName(month)}</span>
                        `).join('')}
                    </div>
                </td>
                <td>
                    <button class="remove-defaulter" data-id="${defaulter.id}">
                        <i class="fas fa-trash"></i>
                        حذف
                    </button>
                </td>
            </tr>
        `).join('');

        // Add event listeners for remove buttons
        document.querySelectorAll('.remove-defaulter').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const defaulterId = e.target.closest('.remove-defaulter').dataset.id;
                removeDefaulter(defaulterId);
                updateDefaultersTable();
            });
        });
    }

    function getDefaulters() {
        const defaulters = JSON.parse(localStorage.getItem(`defaulters-${grade}`)) || [];
        defaulters.sort((a, b) => a.studentNumber - b.studentNumber);
        
        // Sort months for each defaulter
        const monthNames = ['august', 'september', 'october', 'november', 'december', 
                           'january', 'february', 'march', 'april', 'may', 'june'];
        
        defaulters.forEach(defaulter => {
            defaulter.months.sort((a, b) => {
                let aIndex = monthNames.indexOf(a);
                let bIndex = monthNames.indexOf(b);
                // Adjust indices for academic year starting in August
                aIndex = aIndex < 7 ? aIndex + 12 : aIndex;
                bIndex = bIndex < 7 ? bIndex + 12 : bIndex;
                return aIndex - bIndex;
            });
        });
        
        return defaulters;
    }

    function removeDefaulter(defaulterId) {
        let defaulters = getDefaulters();
        defaulters = defaulters.filter(d => d.id !== defaulterId);
        localStorage.setItem(`defaulters-${grade}`, JSON.stringify(defaulters));

        Toastify({
            text: "تم حذف الطالب من قائمة الممتنعين",
            duration: 3000,
            gravity: "top",
            position: 'right',
            backgroundColor: "#dc3545"
        }).showToast();
    }

    function getMonthName(month) {
        const months = {
            'august': 'أغسطس',
            'september': 'سبتمبر',
            'october': 'أكتوبر',
            'november': 'نوفمبر',
            'december': 'ديسمبر',
            'january': 'يناير',
            'february': 'فبراير',
            'march': 'مارس',
            'april': 'أبريل',
            'may': 'مايو',
            'june': 'يونيو'
        };
        return months[month] || month;
    }

    // Initialize table
    updateDefaultersTable();

    // Check for updates every minute
    setInterval(() => {
        updateDefaultersTable();
    }, 60000);

    // Also check when the page gets focus
    window.addEventListener('focus', () => {
        updateDefaultersTable();
    });

    // Check when visibility changes
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            updateDefaultersTable();
        }
    });

    // Add delete all defaulters functionality
    const deleteAllDefaultersBtn = document.querySelector('.delete-all-defaulters');
    if (deleteAllDefaultersBtn) {
        deleteAllDefaultersBtn.addEventListener('click', () => {
            if (confirm('هل أنت متأكد من حذف جميع الممتنعين؟')) {
                // Clear defaulters list for current grade
                localStorage.setItem(`defaulters-${grade}`, JSON.stringify([]));
                updateDefaultersTable();
                
                Toastify({
                    text: "تم حذف جميع الممتنعين بنجاح",
                    duration: 3000,
                    gravity: "top",
                    position: 'right',
                    backgroundColor: "#dc3545"
                }).showToast();
            }
        });
    }
});