// ui.js

import { t } from './i18n.js';
import { showLoader, hideLoader } from './utils.js';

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
            const dynamicSubtitle = document.getElementById('dynamicBugSubtitle');
            if (e.target.value === 'bug') {
                bugForm.style.display = 'flex';
                pointForm.style.display = 'none';
                if (dynamicSubtitle) {
                    dynamicSubtitle.setAttribute('data-i18n', 'bug_subtitle');
                    dynamicSubtitle.innerText = t('bug_subtitle');
                }
            } else {
                bugForm.style.display = 'none';
                pointForm.style.display = 'flex';
                if (dynamicSubtitle) {
                    dynamicSubtitle.setAttribute('data-i18n', 'point_subtitle');
                    dynamicSubtitle.innerText = t('point_subtitle');
                }
            }
        });
    });

    function formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function setupWeb3Form(formElement) {
        if (!formElement) return;

        formElement.addEventListener('submit', async function(e) {
            e.preventDefault(); 

            const bugModal = document.getElementById('bugModal');
            const loader = document.getElementById('globalLoader');
            
            if (bugModal) bugModal.style.display = 'none';
            if (loader) loader.style.zIndex = '999999';

            const formData = new FormData(this);
            const hCaptchaResponse = formData.get('h-captcha-response') || formData.get('g-recaptcha-response');

            if (!hCaptchaResponse) {
                alert(t('captcha_req') || 'Proszę potwierdzić, że nie jesteś robotem (Captcha).');
                if (bugModal) bugModal.style.display = 'flex';
                return;
            }

            showLoader(t('loading') || 'Przetwarzanie...');

            if (formElement.id === 'pointFormElement') {
                const fileInput = document.getElementById('pointPhotoInput');
                if (fileInput && fileInput.files.length > 0) {
                    document.getElementById('loaderText').innerText = t('uploading_img') || 'Przesyłanie zdjęcia (ImgBB)...';
                    try {
                        const imgbbData = new FormData();
                        imgbbData.append('image', fileInput.files[0]);
                        const imgbbKey = 'd96258cb5d5ab80e12008697a0ebf5d6'; 
                        
                        const imgRes = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
                            method: 'POST',
                            body: imgbbData
                        });
                        
                        if (!imgRes.ok) throw new Error('Serwer obrazów odrzucił plik.');
                        
                        const imgJson = await imgRes.json();
                        if (imgJson.success) {
                            formData.append('Link_do_Zdjecia', imgJson.data.url);
                        } else {
                            throw new Error('Błąd zewnętrznego API ImgBB.');
                        }
                    } catch (imgError) {
                        console.warn('ImgBB zablokowane:', imgError);
                        alert(t('img_blocked_alert') || 'Nie udało się wgrać zdjęcia. Prawdopodobnie zostało zablokowane przez AdBlocka w Twojej przeglądarce.\n\nZgłoszenie zostanie wysłane bez załącznika.');
                        formData.append('Link_do_Zdjecia', t('img_blocked_msg') || 'Brak zdjęcia - przesłanie zablokowane przez filtry przeglądarki.');
                    }
                }
            }

            for (let [key, value] of Array.from(formData.entries())) {
                if (value instanceof File || value.name) {
                    formData.delete(key);
                }
            }
            formData.delete('g-recaptcha-response');

            try {
                document.getElementById('loaderText').innerText = t('sending') || 'Wysyłanie zgłoszenia...';

                const response = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: { 
                        'Accept': 'application/json' 
                    },
                    body: formData
                });

                const data = await response.json();
                
                if (data.success) {
                    hideLoader();
                    formElement.reset();
                    if (formElement.id === 'pointFormElement') {
                        if (typeof resetDropzone === 'function') resetDropzone();
                    }
                    setTimeout(() => {
                        alert(t('send_success') || 'Zgłoszenie zostało wysłane pomyślnie!');
                    }, 50);
                } else {
                    throw new Error(data.message || 'Web3Forms odrzucił zgłoszenie.');
                }
            } catch (error) {
                hideLoader();
                console.error('Błąd Web3Forms:', error);
                
                setTimeout(() => {
                    alert((t('send_fail_reason') || 'Nie udało się wysłać zgłoszenia.\n\nPowód: ') + error.message);
                    if (bugModal) bugModal.style.display = 'flex'; 
                }, 50);
            } finally {
                hideLoader(); 
                
                try {
                    if (typeof hcaptcha !== 'undefined') {
                        const textareas = document.querySelectorAll('textarea[name="h-captcha-response"]');
                        let resetDone = false;
                        
                        textareas.forEach(ta => {
                            if (ta.id && ta.id.startsWith('h-captcha-response-')) {
                                const widgetId = ta.id.replace('h-captcha-response-', '');
                                try { 
                                    hcaptcha.reset(widgetId); 
                                    resetDone = true;
                                } catch(e) {}
                            }
                        });

                        if (!resetDone) {
                            try { hcaptcha.reset(0); } catch(e) {}
                            try { hcaptcha.reset(1); } catch(e) {}
                            try { hcaptcha.reset(); } catch(e) {}
                        }
                    }
                } catch (e) {
                    console.warn('Nie udało się zresetować captchy', e);
                }
            }
        });
    }

    setupWeb3Form(bugForm);
    setupWeb3Form(pointForm);

    function resetDropzone() {
        const pointPhotoInput = document.getElementById('pointPhotoInput');
        const defaultState = document.getElementById('dropzoneDefaultState');
        const selectedState = document.getElementById('dropzoneSelectedState');
        const filePreviewImage = document.getElementById('filePreviewImage');
        const fileUploadDisplay = document.getElementById('fileUploadDisplay');
        
        if (pointPhotoInput) pointPhotoInput.value = '';
        if (filePreviewImage) filePreviewImage.src = '';
        
        if (defaultState) defaultState.style.display = 'flex';
        if (selectedState) selectedState.style.display = 'none';
        if (fileUploadDisplay) fileUploadDisplay.classList.remove('has-file');
    }

    const pointPhotoInput = document.getElementById('pointPhotoInput');
    if (pointPhotoInput) {
        pointPhotoInput.addEventListener('change', function() {
            const defaultState = document.getElementById('dropzoneDefaultState');
            const selectedState = document.getElementById('dropzoneSelectedState');
            const filePreviewImage = document.getElementById('filePreviewImage');
            const fileNameDisplay = document.getElementById('fileNameDisplay');
            const fileSizeDisplay = document.getElementById('fileSizeDisplay');
            const fileUploadDisplay = document.getElementById('fileUploadDisplay');

            if (this.files && this.files.length > 0) {
                const file = this.files[0];
                const validExtensions = ['image/jpeg', 'image/jpg', 'image/png'];
                
                if (!validExtensions.includes(file.type)) {
                    alert(t('point_file_error_ext'));
                    this.value = '';
                    return;
                }

                if (file.size > 5 * 1024 * 1024) {
                    alert(t('point_file_error_size'));
                    this.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(e) {
                    filePreviewImage.src = e.target.result;
                }
                reader.readAsDataURL(file);

                fileNameDisplay.textContent = file.name;
                fileSizeDisplay.textContent = formatBytes(file.size);
                
                defaultState.style.display = 'none';
                selectedState.style.display = 'flex';
                fileUploadDisplay.classList.add('has-file');
            }
        });

        const removeBtn = document.getElementById('removeFileBtn');
        if (removeBtn) {
            removeBtn.addEventListener('click', function(e) {
                e.preventDefault(); 
                e.stopPropagation();
                resetDropzone();
            });
        }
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