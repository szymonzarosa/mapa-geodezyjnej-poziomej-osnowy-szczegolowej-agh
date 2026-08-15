// ui.js

import { t } from './i18n.js';

export function initUI() {
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const moonIcon = document.getElementById('moonIcon');
    const sunIcon = document.getElementById('sunIcon');

    const currentTheme = localStorage.getItem('theme') || 
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

    if (currentTheme === 'dark') {
        document.body.classList.add('dark-mode');
        if(moonIcon) moonIcon.style.display = 'none';
        if(sunIcon) sunIcon.style.display = 'block';
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            document.body.classList.toggle('dark-mode');
            let theme = 'light';
            
            if (document.body.classList.contains('dark-mode')) {
                theme = 'dark';
                moonIcon.style.display = 'none';
                sunIcon.style.display = 'block';
            } else {
                moonIcon.style.display = 'block';
                sunIcon.style.display = 'none';
            }
            localStorage.setItem('theme', theme);
        });
    }

    const faqModal = document.getElementById('faqModal');
    const faqBtn = document.getElementById('faqBtn');
    const closeFaqBtn = document.getElementById('closeFaqBtn');
    const closeFaqIcon = document.getElementById('closeFaqIcon');

    if (faqBtn) {
        faqBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            faqModal.style.display = 'flex';
        });
    }

    if (closeFaqBtn) closeFaqBtn.addEventListener('click', () => faqModal.style.display = 'none');
    if (closeFaqIcon) closeFaqIcon.addEventListener('click', () => faqModal.style.display = 'none');

    faqModal?.addEventListener('click', (e) => {
        if (e.target === faqModal) faqModal.style.display = 'none';
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && faqModal?.style.display === 'flex') faqModal.style.display = 'none';
    });

    const bugModal = document.getElementById('bugModal');
    const bugBtn = document.getElementById('bugBtn');
    const closeBugIcon = document.getElementById('closeBugIcon');
    const bugForm = document.getElementById('bugFormElement');
    const pointForm = document.getElementById('pointFormElement');
    const reportTypeRadios = document.querySelectorAll('input[name="reportType"]');

    if (bugBtn) {
        bugBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            bugModal.style.display = 'flex';
        });
    }

    if (closeBugIcon) closeBugIcon.addEventListener('click', () => bugModal.style.display = 'none');

    bugModal?.addEventListener('click', (e) => {
        if (e.target === bugModal) bugModal.style.display = 'none';
    });

    reportTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'bug') {
                bugForm.style.display = 'block';
                pointForm.style.display = 'none';
            } else {
                bugForm.style.display = 'none';
                pointForm.style.display = 'block';
            }
        });
    });

    function setupWeb3Form(formElement, submitBtnId) {
        if (!formElement) return;
        formElement.addEventListener('submit', function(e) {
            e.preventDefault(); 
            const hCaptchaResponse = formElement.querySelector('textarea[name=h-captcha-response]');
            if (!hCaptchaResponse || !hCaptchaResponse.value) {
                alert(t('captcha_req'));
                return;
            }

            const submitBtn = document.getElementById(submitBtnId);
            const originalText = submitBtn.innerText;
            
            submitBtn.innerText = t('sending');
            submitBtn.disabled = true;

            const formData = new FormData(this);

            fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: { 'Accept': 'application/json' },
                body: formData
            })
            .then(response => {
                if (!response.ok) throw new Error('Błąd serwera formularzy');
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    bugModal.style.display = 'none';
                    formElement.reset();
                    alert(t('send_success'));
                } else {
                    alert(t('send_err'));
                }
            })
            .catch(error => {
                console.error('Błąd wysyłania:', error);
                alert(t('conn_err'));
            })
            .finally(() => {
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            });
        });
    }

    setupWeb3Form(bugForm, 'sendBugBtn');
    setupWeb3Form(pointForm, 'sendPointBtn');
	
	const pointPhotoInput = document.getElementById('pointPhotoInput');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const fileUploadDisplay = document.getElementById('fileUploadDisplay');
    const removeFileBtn = document.getElementById('removeFileBtn');

    if (pointPhotoInput && fileNameDisplay && removeFileBtn) {
        pointPhotoInput.addEventListener('change', function() {
            if (this.files && this.files.length > 0) {
                const file = this.files[0];
                const validExtensions = ['image/jpeg', 'image/jpg', 'image/png'];
                
                if (!validExtensions.includes(file.type)) {
                    alert(t('point_file_error_ext') || 'Dozwolone są wyłącznie pliki graficzne w formacie JPG lub PNG.');
                    this.value = '';
                    return;
                }

                if (file.size > 5 * 1024 * 1024) {
                    alert(t('point_file_error_size') || 'Plik jest zbyt duży. Maksymalny dozwolony rozmiar to 5MB.');
                    this.value = '';
                    return;
                }

                fileNameDisplay.textContent = file.name;
                fileNameDisplay.style.color = 'var(--text-strong)';
                removeFileBtn.style.display = 'flex';
                fileUploadDisplay.style.background = 'rgba(16, 185, 129, 0.1)';
                fileUploadDisplay.style.borderColor = 'var(--success-color)';
                fileUploadDisplay.style.color = 'var(--success-color)';
            }
        });

        removeFileBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            pointPhotoInput.value = '';
            fileNameDisplay.textContent = t('point_no_file');
            fileNameDisplay.style.color = 'var(--text-muted)';
            removeFileBtn.style.display = 'none';
            fileUploadDisplay.style.background = 'rgba(0, 86, 179, 0.05)';
            fileUploadDisplay.style.borderColor = 'var(--accent-color)';
            fileUploadDisplay.style.color = 'var(--accent-color)';
        });
    }
	
	document.querySelectorAll('.accordion-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            this.classList.toggle('active');
            const content = this.nextElementSibling;
            if (content.style.display === "block") {
                content.style.display = "none";
            } else {
                content.style.display = "block";
            }
        });
    });
}

export function initMobileMenu() {
    const mobileBtn = document.getElementById('mobileLayersBtn');
    const closeBtn = document.getElementById('closeLayersBtn');
    const layersPanel = document.getElementById('layersPanel');
    if (mobileBtn && closeBtn && layersPanel) {
        L.DomEvent.disableClickPropagation(mobileBtn);
        mobileBtn.addEventListener('click', e => { e.preventDefault(); layersPanel.classList.add('mobile-active'); });
        closeBtn.addEventListener('click', e => { e.preventDefault(); layersPanel.classList.remove('mobile-active'); });
    }
}