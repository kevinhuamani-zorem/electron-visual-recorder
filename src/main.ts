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
const locatorManager   = new LocatorManager('./recorded/locators/recorded.locators');
const featureGenerator = new FeatureGenerator('./recorded/features', './recorded/locators/recorded.locators');

let xpathInspector:   XPathInspector   | null = null;
let selectorVerifier: SelectorVerifier | null = null;
let stepExecutor:     StepExecutor     | null = null;
let recordedSteps:    RecordedStep[]   = [];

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
    return { success: true, url: driverManager.getCurrentUrl() };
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
    }
    return { ...result, totalSteps: recordedSteps.length };
});

ipcMain.handle('delete-step', async (_, index: number) => {
    if (index >= 0 && index < recordedSteps.length) {
        recordedSteps.splice(index, 1);
    }
    return { success: true, totalSteps: recordedSteps.length };
});

ipcMain.handle('clear-steps', async () => {
    recordedSteps = [];
    return { success: true };
});

ipcMain.handle('preview-gherkin', async (_, featureName: string, scenarioName: string) => {
    const preview = featureGenerator.preview(featureName, scenarioName, recordedSteps);
    return { success: true, preview };
});

ipcMain.handle('generate-files', async (_, featureName: string, scenarioName: string) => {
    if (recordedSteps.length === 0) {
        return { success: false, error: 'No hay steps grabados' };
    }
    const filePath     = featureGenerator.generate(featureName, scenarioName, recordedSteps);
    const locatorsPath = locatorManager.getFilePath();
    return { success: true, featurePath: filePath, locatorsPath };
});

ipcMain.handle('get-current-url', async () => {
    return { url: driverManager.getCurrentUrl() };
});

ipcMain.handle('get-locators', async () => {
    return { locators: locatorManager.getAll() };
});

ipcMain.handle('get-steps', async () => {
    return { steps: recordedSteps };
});
