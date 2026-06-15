import * as fs from 'fs';
import * as path from 'path';
import { RecordedStep } from './models';

export class FeatureGenerator {
    constructor(
        private featuresPath: string,
        private locatorsPath: string
    ) {}

    generate(featureName: string, scenarioName: string, steps: RecordedStep[], customFileName?: string): string {
        fs.mkdirSync(this.featuresPath, { recursive: true });
        const fileName = customFileName
            ? customFileName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
            : featureName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        const filePath = path.join(this.featuresPath, `${fileName}.feature`);
        const content  = this.buildContent(featureName, scenarioName, steps);
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log('[FeatureGenerator] Generado:', filePath);
        return filePath;
    }

    preview(featureName: string, scenarioName: string, steps: RecordedStep[]): string {
        return this.buildContent(featureName, scenarioName, steps);
    }

    private buildContent(featureName: string, scenarioName: string, steps: RecordedStep[]): string {
        const date = new Date().toLocaleString('es-PE');

        // Extract parameterized data from steps
        const params: { name: string; value: string }[] = [];
        let paramCounter = 0;

        const outlineSteps = steps.map((s, i) => {
            const keyword = i === 0 ? 'Given' : (i === 1 ? 'When' : 'And');
            const locator = s.variableName ? `{${s.variableName}}` : (s.selector || '');

            switch (s.action) {
                case 'NAVEGAR': {
                    const paramName = `url_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || '' });
                    return `    ${keyword} el usuario navega a "<${paramName}>"`;
                }
                case 'CLICK':
                    return `    ${keyword} el usuario hace click en "${locator}"`;
                case 'ESCRIBIR': {
                    const paramName = s.variableName ? `valor_${s.variableName}` : `texto_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || '' });
                    return `    ${keyword} el usuario escribe "<${paramName}>" en "${locator}"`;
                }
                case 'LIMPIAR':
                    return `    ${keyword} el usuario limpia el campo "${locator}"`;
                case 'SELECCIONAR': {
                    const paramName = s.variableName ? `opcion_${s.variableName}` : `opcion_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || '' });
                    return `    ${keyword} el usuario selecciona "<${paramName}>" en "${locator}"`;
                }
                case 'VERIFICAR_TEXTO': {
                    const paramName = s.variableName ? `texto_esperado_${s.variableName}` : `texto_esperado_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || '' });
                    return `    Then el usuario verifica el texto "<${paramName}>" en "${locator}"`;
                }
                case 'VERIFICAR_EXISTE':
                    return `    Then el elemento "${locator}" es visible`;
                case 'VERIFICAR_NO_EXISTE':
                    return `    Then el elemento "${locator}" no es visible`;
                case 'ESPERAR': {
                    const paramName = `espera_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || '2' });
                    return `    ${keyword} el usuario espera "<${paramName}>" segundos`;
                }
                case 'SCREENSHOT': {
                    const paramName = `captura_${++paramCounter}`;
                    params.push({ name: paramName, value: s.value || 'screenshot' });
                    return `    ${keyword} el usuario toma una captura "<${paramName}>"`;
                }
                default:
                    return `    ${keyword} ${s.description || ''}`;
            }
        });

        // Build Examples table
        const headers = params.map(p => p.name);
        const values  = params.map(p => p.value);

        // Calculate column widths for alignment
        const colWidths = headers.map((h, idx) => Math.max(h.length, values[idx].length));
        const headerRow = '      | ' + headers.map((h, idx) => h.padEnd(colWidths[idx])).join(' | ') + ' |';
        const valueRow  = '      | ' + values.map((v, idx) => v.padEnd(colWidths[idx])).join(' | ') + ' |';

        const lines = [
            `# Generado por Electron Visual Recorder`,
            `# Fecha: ${date}`,
            `# Locators: ${this.locatorsPath}`,
            '',
            `Feature: ${featureName}`,
            '',
            `  Scenario Outline: ${scenarioName}`,
            ...outlineSteps,
            '',
        ];

        if (params.length > 0) {
            lines.push('    Examples:');
            lines.push(headerRow);
            lines.push(valueRow);
            lines.push('');
        }

        return lines.join('\n');
    }
}
