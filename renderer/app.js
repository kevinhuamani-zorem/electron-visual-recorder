// api viene del preload via contextBridge - no redeclarar
const { navigate, activateInspector, verifySelector, executeStep,
        deleteStep, clearSteps, previewGherkin, generateFiles,
        getCurrentUrl, getLocators, getSteps,
        startRecording, stopRecording, getRecordingStatus, onStepsUpdated } = window.api;

// ─── ESTADO ──────────────────────────────────────────────────────────────────
let selectedStepIndex = -1;

// ─── ELEMENTOS UI ────────────────────────────────────────────────────────────
const txtUrl       = document.getElementById('txtUrl');
const btnGo        = document.getElementById('btnGo');
const txtSelector  = document.getElementById('txtSelector');
const txtVarName   = document.getElementById('txtVarName');
const btnInspect   = document.getElementById('btnInspect');
const btnCopy      = document.getElementById('btnCopy');
const btnVerify    = document.getElementById('btnVerify');
const lblVerify    = document.getElementById('lblVerifyResult');
const cmbAction    = document.getElementById('cmbAction');
const txtValue     = document.getElementById('txtValue');
const txtDesc      = document.getElementById('txtDesc');
const btnExecute   = document.getElementById('btnExecute');
const lstSteps     = document.getElementById('lstSteps');
const txtGherkin   = document.getElementById('txtGherkin');
const txtFeature   = document.getElementById('txtFeature');
const txtScenario  = document.getElementById('txtScenario');
const btnPreview   = document.getElementById('btnPreview');
const btnGenerate  = document.getElementById('btnGenerate');
const btnDelete    = document.getElementById('btnDeleteStep');
const btnClear     = document.getElementById('btnClearSteps');
const lblStatus    = document.getElementById('lblStatus');
const lblGenerate  = document.getElementById('lblGenerateResult');
const btnToggleRecord = document.getElementById('btnToggleRecord');
const saveModal    = document.getElementById('saveModal');
const txtSaveName  = document.getElementById('txtSaveName');
const btnConfirmSave = document.getElementById('btnConfirmSave');
const btnCancelSave = document.getElementById('btnCancelSave');
const btnCancelSaveBtn = document.getElementById('btnCancelSaveBtn');

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function setStatus(msg, color = '#888AAA') {
    lblStatus.textContent = msg;
    lblStatus.style.color = color;
}

function setVerify(msg, type = '') {
    lblVerify.textContent = msg;
    lblVerify.className = 'verify-result' + (type ? ` ${type}` : '');
}

function setGenerate(msg, type = '') {
    lblGenerate.textContent = msg;
    lblGenerate.className = 'generate-result' + (type ? ` ${type}` : '');
}

function disableBtn(btn, text) {
    btn.disabled = true;
    btn.dataset.original = btn.textContent;
    btn.textContent = text;
    btn.style.opacity = '0.6';
}

function enableBtn(btn) {
    btn.disabled = false;
    btn.textContent = btn.dataset.original || btn.textContent;
    btn.style.opacity = '1';
}

function renderSteps(steps) {
    lstSteps.innerHTML = '';
    if (!steps || steps.length === 0) {
        lstSteps.innerHTML = '<li class="step-empty">Sin steps grabados aun...</li>';
        return;
    }
    steps.forEach((s, i) => {
        const li = document.createElement('li');
        li.textContent = `${i + 1}. ${stepSummary(s)}`;
        li.dataset.index = i;
        if (i === selectedStepIndex) li.classList.add('selected');
        li.addEventListener('click', () => {
            selectedStepIndex = i;
            document.querySelectorAll('#lstSteps li').forEach(el => el.classList.remove('selected'));
            li.classList.add('selected');
        });
        lstSteps.appendChild(li);
    });
}

function stepSummary(step) {
    const loc = step.variableName ? `{${step.variableName}}` : (step.selector || '');
    switch (step.action) {
        case 'NAVEGAR':             return `🌐 NAVEGAR → ${step.value}`;
        case 'CLICK':               return `👆 CLICK → ${loc}`;
        case 'ESCRIBIR':            return `✏️ ESCRIBIR "${step.value}" → ${loc}`;
        case 'LIMPIAR':             return `🧹 LIMPIAR → ${loc}`;
        case 'SELECCIONAR':         return `📋 SELECCIONAR "${step.value}" → ${loc}`;
        case 'VERIFICAR_TEXTO':     return `✅ VERIFICAR TEXTO "${step.value}" → ${loc}`;
        case 'VERIFICAR_EXISTE':    return `👁️ VERIFICAR EXISTE → ${loc}`;
        case 'VERIFICAR_NO_EXISTE': return `🚫 VERIFICAR NO EXISTE → ${loc}`;
        case 'ESPERAR':             return `⏳ ESPERAR ${step.value}s`;
        case 'SCREENSHOT':          return `📸 SCREENSHOT`;
        default:                    return step.description || step.action;
    }
}

function clearStepFields() {
    txtSelector.value = '';
    txtVarName.value  = '';
    txtValue.value    = '';
    txtDesc.value     = '';
    setVerify('— Ingresa un selector y presiona Verificar');
}

// ─── EVENTOS ─────────────────────────────────────────────────────────────────

btnGo.addEventListener('click', async () => {
    const url = txtUrl.value.trim();
    if (!url) return;
    setStatus('Navegando a: ' + url, '#2E75B6');
    await navigate(url);
    setStatus('✓ En: ' + url, '#00CC00');
});

txtUrl.addEventListener('keydown', e => {
    if (e.key === 'Enter') btnGo.click();
});

btnInspect.addEventListener('click', async () => {
    disableBtn(btnInspect, '⏳ Esperando seleccion en Chrome...');
    setStatus('🖱️ Haz click en un elemento en Chrome... (ESC para cancelar)', '#FF6600');
    setVerify('Esperando seleccion en Chrome...');

    const result = await activateInspector();
    enableBtn(btnInspect);

    if (result.success) {
        txtSelector.value = result.xpath;
        txtVarName.value  = result.suggested;
        setVerify(`XPath capturado: ${result.xpath}`, '');
        setStatus('✓ Elemento capturado — verifica el selector', '#00CC00');
    } else {
        setVerify('Cancelado o timeout', 'err');
        setStatus('⚠ Inspector cancelado', '#FF6600');
    }
});

btnCopy.addEventListener('click', () => {
    navigator.clipboard.writeText(txtSelector.value);
    setStatus('📋 Copiado al portapapeles', '#2E75B6');
});

btnVerify.addEventListener('click', async () => {
    const selector = txtSelector.value.trim();
    if (!selector) {
        setVerify('⚠ Ingresa un selector primero', 'err');
        return;
    }
    disableBtn(btnVerify, '⏳ Verificando...');
    const result = await verifySelector(selector);
    enableBtn(btnVerify);

    if (result.success) {
        setVerify(result.summary, 'ok');
        setStatus('✓ Selector verificado', '#00CC00');
    } else {
        setVerify(result.summary, 'err');
        setStatus('✗ Selector no encontrado', '#CC0000');
    }
});

cmbAction.addEventListener('change', () => {
    const action = cmbAction.value;
    const needsSelector = !['NAVEGAR', 'ESPERAR', 'SCREENSHOT'].includes(action);
    txtSelector.disabled = !needsSelector;
    txtVarName.disabled  = !needsSelector;

    const placeholders = {
        NAVEGAR:         'https://...',
        ESCRIBIR:        'texto a ingresar...',
        SELECCIONAR:     'opcion a seleccionar...',
        VERIFICAR_TEXTO: 'texto esperado...',
        ESPERAR:         'segundos ej: 2',
        SCREENSHOT:      'nombre de la captura',
    };
    txtValue.placeholder = placeholders[action] || '';
});

btnExecute.addEventListener('click', async () => {
    const action   = cmbAction.value;
    const selector = txtSelector.value.trim();
    const varName  = txtVarName.value.trim();
    const value    = txtValue.value.trim();
    const desc     = txtDesc.value.trim();

    if (action === 'NAVEGAR' && !value) {
        setStatus('⚠ Ingresa la URL para NAVEGAR', '#FF6600'); return;
    }
    if (!['NAVEGAR', 'ESPERAR', 'SCREENSHOT'].includes(action) && !selector) {
        setStatus('⚠ Ingresa o selecciona un selector', '#FF6600'); return;
    }

    const step = { action, variableName: varName, selector, value, description: desc };
    disableBtn(btnExecute, '⏳ Ejecutando...');
    setStatus('⚡ Ejecutando step...', '#FF6600');

    const result = await executeStep(step);
    enableBtn(btnExecute);

    if (result.success) {
        setStatus(`✓ Step guardado (${result.totalSteps} en total)`, '#00CC00');
        clearStepFields();
        const stepsRes = await getSteps();
        renderSteps(stepsRes.steps);
        await updatePreview();
    } else {
        setStatus('✗ Fallo: ' + result.message, '#CC0000');
    }
});

btnDelete.addEventListener('click', async () => {
    if (selectedStepIndex < 0) {
        setStatus('⚠ Selecciona un step de la lista', '#FF6600'); return;
    }
    await deleteStep(selectedStepIndex);
    selectedStepIndex = -1;
    const stepsRes = await getSteps();
    renderSteps(stepsRes.steps);
    await updatePreview();
    setStatus('🗑️ Step eliminado', '#FF6600');
});

btnClear.addEventListener('click', async () => {
    await clearSteps();
    selectedStepIndex = -1;
    renderSteps([]);
    txtGherkin.value = '';
    setStatus('🧹 Steps limpiados', '#666888');
});

btnPreview.addEventListener('click', updatePreview);

async function updatePreview() {
    const result = await previewGherkin(
        txtFeature.value.trim() || 'Flujo grabado',
        txtScenario.value.trim() || 'Escenario grabado'
    );
    if (result.success) txtGherkin.value = result.preview;
}

// MODAL EVENTS
function openSaveModal() {
    saveModal.classList.add('show');
    const defaultName = (txtFeature.value.trim() || 'flujo_grabado')
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
    txtSaveName.value = defaultName;
    txtSaveName.focus();
    txtSaveName.select();
}

function closeSaveModal() {
    saveModal.classList.remove('show');
}

btnCancelSave.addEventListener('click', closeSaveModal);
btnCancelSaveBtn.addEventListener('click', closeSaveModal);

btnConfirmSave.addEventListener('click', async () => {
    const saveName = txtSaveName.value.trim();
    if (!saveName) {
        setStatus('⚠ Debes ingresar un nombre de archivo', '#FF6600');
        return;
    }
    closeSaveModal();
    disableBtn(btnGenerate, '⏳ Generando...');
    setStatus('⏳ Generando archivos personalizados...', '#FF6600');

    const result = await generateFiles(
        txtFeature.value.trim() || 'Flujo grabado',
        txtScenario.value.trim() || 'Escenario grabado',
        saveName
    );
    enableBtn(btnGenerate);

    if (result.success) {
        setGenerate(`✓ Feature: ${result.featurePath} | Locators: ${result.locatorsPath}`, 'ok');
        setStatus(`✓ Archivos guardados como "${saveName}" con éxito`, '#00CC00');
    } else {
        setGenerate('✗ ' + result.error, 'err');
        setStatus('✗ Error generando archivos', '#CC0000');
    }
});

btnGenerate.addEventListener('click', openSaveModal);

btnToggleRecord.addEventListener('click', async () => {
    const { isRecording } = await getRecordingStatus();
    if (isRecording) {
        await stopRecording();
        btnToggleRecord.textContent = '🔴 Iniciar grabación automática';
        btnToggleRecord.classList.remove('recording');
        setStatus('✓ Grabación automática detenida', '#00CC00');
        
        // Abrir el modal de guardado automáticamente al detener
        setTimeout(openSaveModal, 300);
    } else {
        setStatus('⏳ Iniciando grabación automática...', '#FF6600');
        await startRecording();
        btnToggleRecord.textContent = '⏹️ Detener grabación automática';
        btnToggleRecord.classList.add('recording');
        setStatus('🔴 Grabando automáticamente en Chrome...', '#FF0000');
    }
});

onStepsUpdated(async (steps) => {
    renderSteps(steps);
    await updatePreview();
    setStatus(`✓ Step grabado automáticamente (${steps.length} en total)`, '#00CC00');
});

window.addEventListener('DOMContentLoaded', async () => {
    setStatus('✓ Panel listo', '#00CC00');
    
    try {
        const { isRecording } = await getRecordingStatus();
        if (isRecording) {
            btnToggleRecord.textContent = '⏹️ Detener grabación automática';
            btnToggleRecord.classList.add('recording');
            setStatus('🔴 Grabando automáticamente en Chrome...', '#FF0000');
        }
    } catch (_) {}

    const urlRes = await getCurrentUrl();
    if (urlRes.url && urlRes.url !== 'chrome activo') {
        txtUrl.value = urlRes.url;
    }
});
