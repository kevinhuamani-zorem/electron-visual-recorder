import * as fs from 'fs';
import * as path from 'path';
import { RecordedStep, toGherkinLine } from './models';

export type LinkedStepsMap = Record<string, RecordedStep[]>;

export interface ScenarioLine {
    keyword: string;
    text: string;
}

export class FeatureGenerator {
    constructor(
        private featuresPath: string,
        private locatorsPath: string
    ) {}

    generate(featureName: string, scenarioName: string, steps: RecordedStep[]): string {
        fs.mkdirSync(this.featuresPath, { recursive: true });
        const fileName = featureName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        const filePath = path.join(this.featuresPath, `${fileName}.feature`);
        const content  = this.buildContent(featureName, scenarioName, steps);
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log('[FeatureGenerator] Generado:', filePath);
        return filePath;
    }

    preview(featureName: string, scenarioName: string, steps: RecordedStep[]): string {
        return this.buildContent(featureName, scenarioName, steps);
    }

    generateFromLines(featureName: string, scenarioName: string, lines: ScenarioLine[]): string {
        fs.mkdirSync(this.featuresPath, { recursive: true });
        const fileName = featureName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        const filePath = path.join(this.featuresPath, `${fileName}.feature`);
        const content  = this.buildContentFromLines(featureName, scenarioName, lines);
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log('[FeatureGenerator] Generado (enlazado):', filePath);
        return filePath;
    }

    private buildContentFromLines(featureName: string, scenarioName: string, lines: ScenarioLine[]): string {
        const date = new Date().toLocaleString('es-PE');
        const content = [
            `# Generado por Electron Visual Recorder (Enlazar)`,
            `# Fecha: ${date}`,
            `# Locators: ${this.locatorsPath}`,
            '',
            `Feature: ${featureName}`,
            '',
            `  Scenario: ${scenarioName}`,
            ...lines.map(l => `    ${l.keyword} ${l.text}`),
            ''
        ];
        return content.join('\n');
    }

    // ─── LINKED STEPS: genera linked-steps.ts en lugar de JSON ──────────────────
    generateLinkedStepsFile(linkedMap: LinkedStepsMap): string {
        const outPath = path.join(process.cwd(), 'features/step_definitions/linked-steps.ts');

        if (!fs.existsSync(outPath)) {
            // Primera vez: crear archivo completo con header e imports
            fs.writeFileSync(outPath, this.buildLinkedStepsContent(linkedMap), 'utf-8');
            console.log('[FeatureGenerator] linked-steps.ts creado con', Object.keys(linkedMap).length, 'steps');
            return outPath;
        }

        // Archivo existe: solo appendear steps que aún no estén definidos
        const current = fs.readFileSync(outPath, 'utf-8');
        const toAppend: string[] = [];

        for (const [stepText, steps] of Object.entries(linkedMap)) {
            const escaped = stepText.replace(/'/g, "\\'");
            if (current.includes(`Given('${escaped}'`)) continue; // ya existe, saltar

            const filtered = steps.filter(s => s.action !== 'NAVEGAR');
            if (filtered.length === 0) continue;

            toAppend.push(`Given('${escaped}', async () => {`);
            for (const step of filtered) {
                const call = this.buildPageCall(step);
                if (call) toAppend.push(`    ${call}`);
            }
            toAppend.push(`});`);
            toAppend.push(``);
        }

        if (toAppend.length > 0) {
            fs.appendFileSync(outPath, '\n' + toAppend.join('\n'), 'utf-8');
            console.log('[FeatureGenerator] linked-steps.ts: +', toAppend.filter(l => l.startsWith("Given(")).length, 'steps nuevos');
        } else {
            console.log('[FeatureGenerator] linked-steps.ts: sin steps nuevos');
        }

        return outPath;
    }

    private buildLinkedStepsContent(linkedMap: LinkedStepsMap): string {
        const date = new Date().toLocaleString('es-PE');
        const lines: string[] = [
            `// AUTO-GENERADO por Electron Visual Recorder`,
            `// Fecha: ${date}`,
            `// No editar manualmente — usar el panel Enlazar para regenerar`,
            ``,
            `import { Given } from '@cucumber/cucumber';`,
            `import { pages } from '../support/setup';`,
            ``
        ];

        for (const [stepText, steps] of Object.entries(linkedMap)) {
            const filtered = steps.filter(s => s.action !== 'NAVEGAR');
            if (filtered.length === 0) continue;
            const escaped = stepText.replace(/'/g, "\\'");
            lines.push(`Given('${escaped}', async () => {`);
            for (const step of filtered) {
                const call = this.buildPageCall(step);
                if (call) lines.push(`    ${call}`);
            }
            lines.push(`});`);
            lines.push(``);
        }

        return lines.join('\n');
    }

    private buildPageCall(step: RecordedStep): string {
        const name = step.variableName || '';
        const val  = (v: string) => `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

        switch (step.action) {
            case 'CLICK':
                return `await pages.basePage.click(${val(name)});`;
            case 'ESCRIBIR':
                return `await pages.basePage.type(${val(name)}, ${val(step.value || '')});`;
            case 'LIMPIAR':
                return `await pages.basePage.clear(${val(name)});`;
            case 'SELECCIONAR':
                return `await pages.basePage.select(${val(name)}, ${val(step.value || '')});`;
            case 'VERIFICAR_TEXTO':
                return `await pages.basePage.verifyText(${val(name)}, ${val(step.value || '')});`;
            case 'VERIFICAR_EXISTE':
                return `await pages.basePage.verifyVisible(${val(name)});`;
            case 'VERIFICAR_NO_EXISTE':
                return `await pages.basePage.verifyNotVisible(${val(name)});`;
            case 'ESPERAR':
                return `await pages.basePage.wait(${parseFloat(step.value || '1')});`;
            case 'SCREENSHOT':
                return `await pages.basePage.screenshot(${val(step.value || 'screenshot')});`;
            default:
                return '';
        }
    }

    private buildContent(featureName: string, scenarioName: string, steps: RecordedStep[]): string {
        const date = new Date().toLocaleString('es-PE');
        const lines = [
            `# Generado por Electron Visual Recorder`,
            `# Fecha: ${date}`,
            `# Locators: ${this.locatorsPath}`,
            '',
            `Feature: ${featureName}`,
            '',
            `  Scenario: ${scenarioName}`,
            ...steps.map((s, i) => `    ${toGherkinLine(s, i)}`),
            ''
        ];
        return lines.join('\n');
    }
}
