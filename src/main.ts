import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { DriverManager } from './driverManager';
import { XPathInspector } from './xpathInspector';
import { SelectorVerifier } from './selectorVerifier';
import { LocatorManager } from './locatorManager';
import { FeatureGenerator } from './featureGenerator';
import { StepExecutor } from './stepExecutor';
import { RecordedStep } from './models';

let mainWindow: BrowserWindow | null = null;

const driverManager    = new DriverManager();
const locatorManager   = new LocatorManager('in-memory');
const featureGenerator = new FeatureGenerator('./recorded/features', 'in-memory');

let xpathInspector:   XPathInspector   | null = null;
let selectorVerifier: SelectorVerifier | null = null;
let stepExecutor:     StepExecutor     | null = null;
let recordedSteps:    RecordedStep[]   = [];
let isRecording = false;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 980,
        height: 820,
        minWidth: 900,
        minHeight: 700,
        title: 'Visual Recorder',
        backgroundColor: '#1E1E2E',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // DevTools para debug - quitar en produccion
    mainWindow.webContents.openDevTools({ mode: 'detach' });

    mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
    console.log('[Main] Iniciando Electron Visual Recorder...');
    await driverManager.init();
    xpathInspector   = new XPathInspector(driverManager);
    selectorVerifier = new SelectorVerifier(driverManager);
    stepExecutor     = new StepExecutor(driverManager, locatorManager);
    createWindow();
    console.log('[Main] Listo');
});

app.on('window-all-closed', async () => {
    await driverManager.quit();
    app.quit();
});

// ─── IPC HANDLERS ────────────────────────────────────────────────────────────

ipcMain.handle('navigate', async (_, url: string) => {
    await driverManager.navigateTo(url);
    const actualUrl = await driverManager.getCurrentUrl();
    if (isRecording) {
        recordedSteps.push({ action: 'NAVEGAR', value: actualUrl });
        mainWindow?.webContents.send('steps-updated', recordedSteps);
    }
    return { success: true, url: actualUrl };
});

ipcMain.handle('activate-inspector', async () => {
    if (!xpathInspector) return { success: false, error: 'Inspector no iniciado' };
    await xpathInspector.activate();
    const result = await xpathInspector.waitForSelection(30);
    if (result) {
        const tag      = xpathInspector.getLastTag();
        const suggested = xpathInspector.suggestVariableName(result, tag);
        await xpathInspector.bringPanelToFront(mainWindow);
        return { success: true, xpath: result, tag, suggested };
    }
    await xpathInspector.bringPanelToFront(mainWindow);
    return { success: false, error: 'Cancelado o timeout' };
});

ipcMain.handle('verify-selector', async (_, selector: string) => {
    if (!selectorVerifier) return { success: false, error: 'Verifier no iniciado' };
    return await selectorVerifier.verify(selector);
});

ipcMain.handle('execute-step', async (_, stepData: RecordedStep) => {
    if (!stepExecutor) return { success: false, message: 'Executor no iniciado' };
    if (stepData.variableName && stepData.selector) {
        if (!locatorManager.exists(stepData.variableName)) {
            locatorManager.add(stepData.variableName, stepData.selector);
        }
    }
    const result = await stepExecutor.execute(stepData);
    if (result.success) {
        recordedSteps.push(stepData);
        if (isRecording) {
            mainWindow?.webContents.send('steps-updated', recordedSteps);
        }
    }
    return { ...result, totalSteps: recordedSteps.length };
});

ipcMain.handle('delete-step', async (_, index: number) => {
    if (index >= 0 && index < recordedSteps.length) {
        recordedSteps.splice(index, 1);
    }
    mainWindow?.webContents.send('steps-updated', recordedSteps);
    return { success: true, totalSteps: recordedSteps.length };
});

ipcMain.handle('clear-steps', async () => {
    recordedSteps = [];
    locatorManager.clear();
    mainWindow?.webContents.send('steps-updated', recordedSteps);
    return { success: true };
});

ipcMain.handle('preview-gherkin', async (_, featureName: string, scenarioName: string) => {
    const safeSaveName = featureName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    const predictedLocatorsPath = `./recorded/locators/${safeSaveName}.locators`;
    const tempFeatureGenerator = new FeatureGenerator('./recorded/features', predictedLocatorsPath);
    const preview = tempFeatureGenerator.preview(featureName, scenarioName, recordedSteps);
    return { success: true, preview };
});

ipcMain.handle('generate-files', async (_, featureName: string, scenarioName: string, saveName: string) => {
    if (recordedSteps.length === 0) {
        return { success: false, error: 'No hay steps grabados' };
    }
    const safeSaveName = saveName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    const customLocatorsPath = `./recorded/locators/${safeSaveName}.locators`;

    const customFeatureGenerator = new FeatureGenerator('./recorded/features', customLocatorsPath);
    const featurePath = customFeatureGenerator.generate(featureName, scenarioName, recordedSteps, safeSaveName);

    const customLM = new LocatorManager(customLocatorsPath);
    for (const step of recordedSteps) {
        if (step.variableName) {
            const selector = locatorManager.resolve(`{${step.variableName}}`);
            if (selector && selector !== `{${step.variableName}}`) {
                customLM.add(step.variableName, selector);
            }
        }
    }

    return { success: true, featurePath, locatorsPath: customLocatorsPath };
});

ipcMain.handle('get-current-url', async () => {
    return { url: await driverManager.getCurrentUrl() };
});

ipcMain.handle('get-locators', async () => {
    return { locators: locatorManager.getAll() };
});

ipcMain.handle('get-steps', async () => {
    return { steps: recordedSteps };
});

ipcMain.handle('start-recording', async () => {
    if (!xpathInspector) return { success: false, error: 'Inspector no iniciado' };
    isRecording = true;
    console.log('[Main] Grabación automática iniciada');
    
    if (recordedSteps.length === 0) {
        const actualUrl = await driverManager.getCurrentUrl();
        if (actualUrl && actualUrl !== 'chrome activo') {
            recordedSteps.push({ action: 'NAVEGAR', value: actualUrl });
            mainWindow?.webContents.send('steps-updated', recordedSteps);
        }
    }
    
    xpathInspector.startRecording((event: any) => {
        if (!isRecording) return;
        
        let varName = '';
        if (event.selector) {
            varName = xpathInspector!.suggestVariableName(event.selector, event.tag || 'elemento');
            let count = 1;
            let originalVarName = varName;
            while (locatorManager.exists(varName)) {
                varName = `${originalVarName}_${count}`;
                count++;
            }
            locatorManager.add(varName, event.selector);
        }
        
        const step: RecordedStep = {
            action: event.action,
            variableName: varName || undefined,
            selector: varName ? `{${varName}}` : event.selector || undefined,
            value: event.value || undefined,
            description: `Grabado automáticamente: ${event.action} en ${varName || event.selector}`
        };
        
        recordedSteps.push(step);
        console.log('[Main] Evento grabado automáticamente:', step.action, varName || '');
        mainWindow?.webContents.send('steps-updated', recordedSteps);
    });
    
    return { success: true };
});

ipcMain.handle('stop-recording', async () => {
    isRecording = false;
    if (xpathInspector) {
        await xpathInspector.stopRecording();
    }
    console.log('[Main] Grabación automática detenida');
    return { success: true };
});

ipcMain.handle('get-recording-status', async () => {
    return { isRecording };
});
