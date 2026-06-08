import * as fs from 'fs';
import * as path from 'path';
import { RecordedStep, toGherkinLine } from './models';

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
